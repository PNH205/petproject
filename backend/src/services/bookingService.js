const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const BookingLog = require('../models/BookingLog');
const Notification = require('../models/Notification');
const Package = require('../models/Package');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const bookingCode = require('../utils/bookingCode');
const escapeRegex = require('../utils/escapeRegex');
const { paginate } = require('../utils/pagination');
const { toVnDate, startOfVnDay, endOfVnDay } = require('../utils/time');

const MAX_CODE_ATTEMPTS = 5;
const SNAPSHOT_FIELDS = ['name', 'price', 'durationMinutes', 'includedPhotos', 'extraPhotoPrice', 'maxRevisions'];
const CUSTOMER = { path: 'customer', select: 'fullName phone email' };

const invalidField = (field, message) =>
  new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', [{ field, message }]);
const invalidStatus = () =>
  new ApiError(409, 'INVALID_STATUS', 'Đơn đã thay đổi trạng thái, vui lòng tải lại');

// Dùng transaction của người gọi nếu có, để gộp nhiều thao tác thành một.
const inTransaction = (session, fn) => (session ? fn(session) : mongoose.connection.transaction(fn));

// Điều kiện giới hạn các đơn người gọi được xem.
function accessFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'customer') return { customerId: user._id };
  return { _id: { $in: [] } }; // Nhân viên: task 1.2 bổ sung theo phân công.
}

async function getAccessibleBooking(user, id) {
  const booking = await Booking.findOne({ $and: [{ _id: id }, accessFilter(user)] });
  if (!booking) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn');
  return booking;
}

// Ghi nhật ký và thông báo cùng transaction với thay đổi của đơn.
async function record({ booking, actor, action, from, to, note, notify = [] }, session) {
  await BookingLog.create(
    [{ bookingId: booking._id, actorId: actor._id, action, fromStatus: from, toStatus: to, note }],
    { session }
  );
  if (notify.length) {
    await Notification.insertMany(notify.map((n) => ({ ...n, bookingId: booking._id })), { session });
  }
}

/**
 * Chuyển trạng thái đơn, chỉ thành công khi đơn vẫn đang ở `from`.
 * `set`: các trường cập nhật kèm; `notify`: mảng `{ userId, title, body }`.
 * Truyền `session` để gộp vào transaction đang mở.
 */
function transition({ booking, from, to, actor, action, note, set = {}, notify, session }) {
  return inTransaction(session, async (tx) => {
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: from },
      { $set: { ...set, status: to } },
      { returnDocument: 'after', runValidators: true, session: tx }
    );
    if (!updated) throw invalidStatus();
    await record({ booking: updated, actor, action, from, to, note, notify }, tx);
    return updated;
  });
}

function assertNotPast(preferredDate) {
  if (preferredDate < toVnDate(new Date())) {
    throw invalidField('preferredDate', 'Ngày chụp không được ở trong quá khứ');
  }
}

// Địa chỉ bắt buộc khi chụp bên ngoài và không có ý nghĩa khi chụp tại studio.
function resolveAddress({ locationType, address }) {
  if (locationType === 'studio') return '';
  if (!address) throw invalidField('address', 'Địa chỉ là bắt buộc khi chụp bên ngoài');
  return address;
}

async function insertBooking(customer, fields) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await mongoose.connection.transaction(async (session) => {
        const [booking] = await Booking.create([{ ...fields, code: bookingCode.generate() }], { session });
        const admins = await User.find({ role: 'admin', isActive: true }).select('_id').session(session);
        const notify = admins.map((admin) => ({
          userId: admin._id,
          title: 'Yêu cầu chụp mới',
          body: `${customer.fullName} đặt gói ${booking.packageSnapshot.name}, đơn ${booking.code}`,
        }));
        await record({ booking, actor: customer, action: 'create', to: 'pending', notify }, session);
        return booking;
      });
    } catch (err) {
      const codeTaken = err.code === 11000 && err.keyPattern?.code;
      if (!codeTaken || attempt === MAX_CODE_ATTEMPTS) throw err;
    }
  }
}

async function create(customer, { packageId, ...input }) {
  assertNotPast(input.preferredDate);
  const address = resolveAddress(input);
  const pkg = await Package.findOne({ _id: packageId, isActive: true });
  if (!pkg) throw new ApiError(409, 'PACKAGE_UNAVAILABLE', 'Gói chụp không còn được bán');

  return insertBooking(customer, {
    ...input,
    address,
    customerId: customer._id,
    packageId: pkg._id,
    packageSnapshot: Object.fromEntries(SNAPSHOT_FIELDS.map((f) => [f, pkg[f]])),
    totalAmount: pkg.price,
  });
}

async function list(user, { status, q, from, to, page, limit }) {
  const conditions = [accessFilter(user)];
  if (status) conditions.push({ status });
  if (from) conditions.push({ startAt: { $gte: startOfVnDay(from) } });
  if (to) conditions.push({ startAt: { $lt: endOfVnDay(to) } });
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    const customerIds = await User.distinct('_id', {
      role: 'customer', $or: [{ fullName: pattern }, { phone: pattern }],
    });
    conditions.push({ $or: [{ code: pattern }, { customerId: { $in: customerIds } }] });
  }
  return paginate(Booking, { $and: conditions }, { page, limit }, { populate: CUSTOMER });
}

async function get(user, id) {
  const booking = await getAccessibleBooking(user, id);
  return booking.populate(CUSTOMER);
}

async function update(customer, id, input) {
  await getAccessibleBooking(customer, id);
  if (input.preferredDate) assertNotPast(input.preferredDate);

  // Đọc và ghi trong cùng transaction để hai lần sửa đồng thời không làm mất địa chỉ bắt buộc.
  return mongoose.connection.transaction(async (session) => {
    const current = await Booking.findOne({ _id: id, status: 'pending' }).session(session);
    if (!current) throw invalidStatus();
    const address = resolveAddress({
      locationType: input.locationType ?? current.locationType,
      address: input.address ?? current.address,
    });
    const updated = await Booking.findOneAndUpdate(
      { _id: id, status: 'pending' },
      { $set: { ...input, address } },
      { returnDocument: 'after', runValidators: true, session }
    );
    if (!updated) throw invalidStatus();
    return updated;
  });
}

async function logs(user, id) {
  const booking = await getAccessibleBooking(user, id);
  return BookingLog.find({ bookingId: booking._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate({ path: 'actor', select: 'fullName role' });
}

module.exports = { create, list, get, update, logs, getAccessibleBooking, transition };
