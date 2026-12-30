const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const CrewSchedule = require('../models/CrewSchedule');
const BookingLog = require('../models/BookingLog');
const Notification = require('../models/Notification');
const Package = require('../models/Package');
const Payment = require('../models/Payment');
const Photo = require('../models/Photo');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const bookingCode = require('../utils/bookingCode');
const escapeRegex = require('../utils/escapeRegex');
const { paginate } = require('../utils/pagination');
const { formatVn, toVnDate, startOfVnDay, endOfVnDay } = require('../utils/time');
const { formatVnd } = require('../utils/money');
const { summarizePayments, summarizeManyPayments } = require('./paymentSummary');
const { assertFutureRange, assertStaff, reserve } = require('./scheduleService');

const MAX_CODE_ATTEMPTS = 5;
const SNAPSHOT_FIELDS = ['name', 'price', 'durationMinutes', 'includedPhotos', 'extraPhotoPrice', 'maxRevisions'];
const RELATED = [
  { path: 'customer', select: 'fullName phone email' },
  { path: 'editor', select: 'fullName' },
  { path: 'crew', select: 'bookingId staffId position', populate: { path: 'staff', select: 'fullName' } },
];
const SELF_CANCEL_MS = 48 * 60 * 60 * 1000; // BR-04
const EDITOR_STATUSES = ['confirmed', 'shot', 'selecting', 'editing', 'reviewing'];

const invalidStatus = () =>
  new ApiError(409, 'INVALID_STATUS', 'Đơn đã thay đổi trạng thái, vui lòng tải lại');

// Dùng transaction của người gọi nếu có, để gộp nhiều thao tác thành một.
const inTransaction = (session, fn) => (session ? fn(session) : mongoose.connection.transaction(fn));

// Điều kiện giới hạn các đơn người gọi được xem.
async function accessFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'customer') return { customerId: user._id };
  const bookingIds = await CrewSchedule.distinct('bookingId', { staffId: user._id, type: 'shoot' });
  return { $or: [{ _id: { $in: bookingIds } }, { editorId: user._id }] };
}

async function getAccessibleBooking(user, id) {
  const booking = await Booking.findOne({ $and: [{ _id: id }, await accessFilter(user)] });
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
 * `where`: điều kiện thêm cho đơn; `set`, `inc`: các trường cập nhật kèm; `notify`: mảng `{ userId, title, body }`.
 * Truyền `session` để gộp vào transaction đang mở.
 */
function transition({ booking, from, to, actor, action, note, where = {}, set = {}, inc = {}, notify, session }) {
  return inTransaction(session, async (tx) => {
    const updated = await Booking.findOneAndUpdate(
      { ...where, _id: booking._id, status: from },
      { $set: { ...set, status: to }, $inc: inc },
      { returnDocument: 'after', runValidators: true, session: tx }
    );
    if (!updated) throw invalidStatus();
    await record({ booking: updated, actor, action, from, to, note, notify }, tx);
    return updated;
  });
}

// Mỗi người nhận một thông báo, kể cả khi có nhiều vai trò trong đơn.
const notices = (userIds, title, body) =>
  [...new Set(userIds.map(String))].map((userId) => ({ userId, title, body }));

const activeAdminIds = (session) => User.find({ role: 'admin', isActive: true }).distinct('_id').session(session);

const crewIds = (bookingId, session) =>
  CrewSchedule.find({ bookingId }).distinct('staffId').session(session);

function assertNotPast(preferredDate) {
  if (preferredDate < toVnDate(new Date())) {
    throw ApiError.invalidField('preferredDate', 'Ngày chụp không được ở trong quá khứ');
  }
}

// Địa chỉ bắt buộc khi chụp bên ngoài và không có ý nghĩa khi chụp tại studio.
function resolveAddress({ locationType, address }) {
  if (locationType === 'studio') return '';
  if (!address) throw ApiError.invalidField('address', 'Địa chỉ là bắt buộc khi chụp bên ngoài');
  return address;
}

async function insertBooking(customer, fields) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await mongoose.connection.transaction(async (session) => {
        const [booking] = await Booking.create([{ ...fields, code: bookingCode.generate() }], { session });
        const notify = notices(
          await activeAdminIds(session),
          'Yêu cầu chụp mới',
          `${customer.fullName} đặt gói ${booking.packageSnapshot.name}, đơn ${booking.code}`
        );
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

async function list(user, { status, q, from, to, pendingPayment, page, limit }) {
  const conditions = [await accessFilter(user)];
  if (status) conditions.push({ status });
  if (from) conditions.push({ startAt: { $gte: startOfVnDay(from) } });
  if (to) conditions.push({ startAt: { $lt: endOfVnDay(to) } });
  // Nhân viên không xem việc thu tiền nên bộ lọc này không có tác dụng với họ.
  if (pendingPayment && user.role !== 'staff') {
    conditions.push({ _id: { $in: await Payment.distinct('bookingId', { status: 'pending' }) } });
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    const customerIds = await User.distinct('_id', {
      role: 'customer', $or: [{ fullName: pattern }, { phone: pattern }],
    });
    conditions.push({ $or: [{ code: pattern }, { customerId: { $in: customerIds } }] });
  }
  const { data, meta } = await paginate(Booking, { $and: conditions }, { page, limit }, { populate: RELATED });
  if (user.role === 'staff') return { data, meta }; // Nhân viên không xem việc thu tiền.
  const payments = await summarizeManyPayments(data);
  return { data: data.map((booking, i) => ({ ...booking.toJSON(), payment: payments[i] })), meta };
}

const countSelected = (bookingId, session = null) =>
  Photo.countDocuments({ bookingId, selected: true }).session(session);

// Phí vượt gói theo BR-05, tính từ giá đã sao chép vào đơn.
function summarizeSelection({ packageSnapshot: { includedPhotos, extraPhotoPrice } }, selectedCount) {
  const extraPhotoCount = Math.max(0, selectedCount - includedPhotos);
  return { selectedCount, includedPhotos, extraPhotoCount, extraAmount: extraPhotoCount * extraPhotoPrice };
}

// Ảnh được chọn nhưng chưa có bản chỉnh, hoặc khách yêu cầu sửa mà chưa nộp bản mới.
const unfinishedPhotos = (bookingId) =>
  ({ bookingId, selected: true, $or: [{ final: null }, { 'revision.requested': true }] });

const flaggedPhotos = (bookingId) => ({ bookingId, selected: true, 'revision.requested': true });

const revisionsLeft = ({ packageSnapshot, revisionCount }) =>
  Math.max(0, packageSnapshot.maxRevisions - revisionCount);

const noRevisionsLeft = () =>
  new ApiError(409, 'NO_REVISIONS_LEFT', 'Đã dùng hết lượt yêu cầu sửa, vui lòng liên hệ studio');

// Thợ chụp trong ekip xem được đơn nhưng không làm việc của người chỉnh ảnh.
function assertCanEdit(user, booking) {
  if (user.role === 'admin' || (user.role === 'staff' && user._id.equals(booking.editorId))) return;
  throw new ApiError(403, 'FORBIDDEN', 'Chỉ người chỉnh ảnh của đơn được thực hiện thao tác này');
}

async function get(user, id) {
  const booking = await getAccessibleBooking(user, id);
  await booking.populate(RELATED);
  const [selectedCount, unfinishedCount, payment] = await Promise.all([
    countSelected(id),
    Photo.countDocuments(unfinishedPhotos(id)),
    user.role === 'staff' ? undefined : summarizePayments(booking), // Nhân viên không xem việc thu tiền.
  ]);
  return {
    ...booking.toJSON(),
    selection: summarizeSelection(booking, selectedCount),
    review: {
      editedCount: Math.max(0, selectedCount - unfinishedCount),
      remainingRevisions: revisionsLeft(booking),
    },
    ...(payment && { payment }),
  };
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
  const filter = { bookingId: booking._id };
  if (user.role === 'staff') filter.action = { $not: /^payment_/ }; // Ghi chú có số tiền.
  return BookingLog.find(filter)
    .sort({ createdAt: 1, _id: 1 })
    .populate({ path: 'actor', select: 'fullName role' });
}

function assertCrew(crew) {
  if (!crew.some((m) => m.position === 'photographer')) {
    throw ApiError.invalidField('crew', 'Ekip cần ít nhất một thợ chụp');
  }
  if (new Set(crew.map((m) => m.staffId)).size !== crew.length) {
    throw ApiError.invalidField('crew', 'Một nhân viên chỉ được giao một vị trí trong ekip');
  }
}

async function assertEditor(editorId, session) {
  const editor = await User.findById(editorId).session(session);
  assertStaff(editor, 'editorId', 'editor');
  return editor;
}

const reserveCrew = (booking, { crew, startAt, endAt }, session) =>
  reserve(
    crew.map((m) => ({ ...m, type: 'shoot', bookingId: booking._id })),
    { startAt, endAt, field: 'crew' },
    session
  );

const timeRange = ({ startAt, endAt }) => `${formatVn(startAt)} đến ${formatVn(endAt)}`;

async function confirm(admin, id, input) {
  const booking = await getAccessibleBooking(admin, id);
  assertFutureRange(input);
  assertCrew(input.crew);
  const { startAt, endAt, crew, editorId } = input;
  const when = timeRange(input);

  await mongoose.connection.transaction(async (session) => {
    // Đổi trạng thái trước để đơn vừa bị hủy báo sai trạng thái thay vì trùng lịch.
    await transition({
      booking, from: 'pending', to: 'confirmed', actor: admin, action: 'confirm', note: when, session,
      set: { startAt, endAt, editorId },
      notify: [
        ...notices([booking.customerId], 'Đơn đã được duyệt', `Đơn ${booking.code} chụp từ ${when}`),
        ...notices(
          [...crew.map((m) => m.staffId), editorId], 'Bạn được phân công', `Đơn ${booking.code} chụp từ ${when}`
        ),
      ],
    });
    await assertEditor(editorId, session);
    await reserveCrew(booking, input, session);
  });
  return get(admin, id);
}

async function reject(admin, id, reason) {
  const booking = await getAccessibleBooking(admin, id);
  await transition({
    booking, from: 'pending', to: 'rejected', actor: admin, action: 'reject', note: reason,
    set: { closeReason: reason },
    notify: notices([booking.customerId], 'Đơn bị từ chối', `Đơn ${booking.code}: ${reason}`),
  });
  return get(admin, id);
}

async function cancel(actor, id, reason) {
  await getAccessibleBooking(actor, id);
  await mongoose.connection.transaction(async (session) => {
    // Đọc lại trong transaction vì trạng thái và giờ chụp có thể vừa thay đổi.
    const booking = await Booking.findById(id).session(session);
    if (!['pending', 'confirmed'].includes(booking.status)) throw invalidStatus();
    const tooLate = booking.status === 'confirmed' && booking.startAt - Date.now() < SELF_CANCEL_MS;
    if (actor.role === 'customer' && tooLate) {
      throw new ApiError(409, 'CANCEL_TOO_LATE', 'Còn dưới 48 giờ trước giờ chụp, vui lòng liên hệ studio để hủy');
    }

    const recipients = await crewIds(id, session);
    if (booking.editorId) recipients.push(booking.editorId);
    if (actor.role === 'customer') recipients.push(...(await activeAdminIds(session)));
    else recipients.push(booking.customerId);

    await transition({
      booking, from: booking.status, to: 'cancelled', actor, action: 'cancel', note: reason, session,
      set: { closeReason: reason },
      notify: notices(recipients, 'Đơn đã bị hủy', `Đơn ${booking.code}: ${reason}`),
    });
    await CrewSchedule.deleteMany({ bookingId: booking._id }, { session });
  });
  return get(actor, id);
}

async function reschedule(admin, id, input) {
  await getAccessibleBooking(admin, id);
  assertFutureRange(input);
  assertCrew(input.crew);
  const { startAt, endAt, crew, editorId } = input;
  const when = timeRange(input);

  await mongoose.connection.transaction(async (session) => {
    const before = await Booking.findOneAndUpdate(
      { _id: id, status: 'confirmed' },
      { $set: { startAt, endAt, editorId } },
      { returnDocument: 'before', session }
    );
    if (!before) throw invalidStatus();

    const oldTeam = [...(await crewIds(id, session)), before.editorId].map(String);
    const newTeam = [...crew.map((m) => m.staffId), editorId];
    await assertEditor(editorId, session);
    // Xóa ca cũ trước khi giữ chỗ để đơn không tự trùng với chính nó; lỗi thì cả transaction hoàn tác.
    await CrewSchedule.deleteMany({ bookingId: before._id }, { session });
    await reserveCrew(before, input, session);

    const removed = oldTeam.filter((staffId) => !newTeam.includes(staffId));
    await record({
      booking: before, actor: admin, action: 'reschedule', note: when,
      notify: [
        ...notices([before.customerId, ...newTeam], 'Lịch chụp được cập nhật', `Đơn ${before.code} chụp từ ${when}`),
        ...notices(removed, 'Bạn không còn được phân công', `Đơn ${before.code} đã đổi người phụ trách`),
      ],
    }, session);
  });
  return get(admin, id);
}

async function setEditor(admin, id, editorId) {
  await getAccessibleBooking(admin, id);
  await mongoose.connection.transaction(async (session) => {
    const before = await Booking.findOneAndUpdate(
      { _id: id, status: { $in: EDITOR_STATUSES } },
      { $set: { editorId } },
      { returnDocument: 'before', session }
    );
    if (!before) throw invalidStatus();
    const editor = await assertEditor(editorId, session);
    if (String(before.editorId) === editorId) return;

    const previous = before.editorId ? [before.editorId] : [];
    await record({
      booking: before, actor: admin, action: 'change_editor', note: editor.fullName,
      notify: [
        ...notices([editorId], 'Bạn được phân công', `Bạn là người chỉnh ảnh của đơn ${before.code}`),
        ...notices(previous, 'Đã đổi người chỉnh ảnh', `Bạn không còn chỉnh ảnh cho đơn ${before.code}`),
      ],
    }, session);
  });
  return get(admin, id);
}

async function markShot(actor, id) {
  await getAccessibleBooking(actor, id);
  await mongoose.connection.transaction(async (session) => {
    // Đọc lại trong transaction vì giờ chụp và ekip có thể vừa được đổi.
    const booking = await Booking.findById(id).session(session);
    if (actor.role !== 'admin') {
      const inCrew = await CrewSchedule.exists({ bookingId: id, staffId: actor._id }).session(session);
      if (!inCrew) throw new ApiError(403, 'FORBIDDEN', 'Chỉ ekip của đơn được đánh dấu đã chụp');
    }
    if (booking.status !== 'confirmed') throw invalidStatus();
    if (booking.startAt > new Date()) {
      throw new ApiError(409, 'SHOOT_NOT_STARTED', `Buổi chụp bắt đầu lúc ${formatVn(booking.startAt)}`);
    }
    await transition({ booking, from: 'confirmed', to: 'shot', actor, action: 'mark_shot', session });
  });
  return get(actor, id);
}

async function publishDraft(actor, id) {
  const booking = await getAccessibleBooking(actor, id);
  await mongoose.connection.transaction(async (session) => {
    // Đổi trạng thái trước rồi mới đếm, để ảnh đang thêm hoặc xóa song song không làm sai số lượng.
    await transition({
      booking, from: 'shot', to: 'selecting', actor, action: 'publish_draft', session,
      notify: notices([booking.customerId], 'Album nháp đã sẵn sàng', `Mời bạn chọn ảnh cho đơn ${booking.code}`),
    });
    const required = booking.packageSnapshot.includedPhotos;
    const uploaded = await Photo.countDocuments({ bookingId: booking._id }).session(session);
    if (uploaded < required) {
      const missing = required - uploaded;
      throw new ApiError(
        409, 'NOT_ENOUGH_PHOTOS', `Còn thiếu ${missing} ảnh so với số ảnh đi kèm gói`, { required, uploaded, missing }
      );
    }
  });
  return get(actor, id);
}

async function submitSelection(customer, id) {
  await getAccessibleBooking(customer, id);
  await mongoose.connection.transaction(async (session) => {
    // Đọc lại trong transaction vì người chỉnh ảnh có thể vừa được đổi.
    const booking = await Booking.findById(id).session(session);
    // Đổi trạng thái trước rồi mới đếm, để lựa chọn đang lưu song song không làm sai phí.
    await transition({
      booking, from: 'selecting', to: 'editing', actor: customer, action: 'submit_selection', session,
      set: { selectionSubmittedAt: new Date() },
      notify: notices([booking.editorId], 'Có ảnh cần chỉnh', `Khách đã gửi danh sách ảnh của đơn ${booking.code}`),
    });
    const { selectedCount, extraPhotoCount, extraAmount } = summarizeSelection(booking, await countSelected(id, session));
    if (!selectedCount) throw new ApiError(409, 'NO_PHOTOS_SELECTED', 'Cần chọn ít nhất một ảnh');
    await Booking.updateOne(
      { _id: id },
      { $set: { extraPhotoCount, totalAmount: booking.packageSnapshot.price + extraAmount } },
      { session }
    );
  });
  return get(customer, id);
}

async function reopenSelection(admin, id, reason) {
  await getAccessibleBooking(admin, id);
  await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(id).session(session);
    await transition({
      booking, from: 'editing', to: 'selecting', actor: admin, action: 'reopen_selection', note: reason, session,
      set: { extraPhotoCount: 0, totalAmount: booking.packageSnapshot.price, selectionSubmittedAt: null },
      notify: notices(
        [booking.customerId, booking.editorId], 'Đã mở lại chọn ảnh', `Đơn ${booking.code}: ${reason}`
      ),
    });
    if (await Photo.exists({ bookingId: id, final: { $ne: null } }).session(session)) {
      throw new ApiError(409, 'FINAL_PHOTOS_EXIST', 'Đã có ảnh được chỉnh, không thể mở lại chọn ảnh');
    }
  });
  return get(admin, id);
}

async function publishFinal(actor, id) {
  await getAccessibleBooking(actor, id);
  await mongoose.connection.transaction(async (session) => {
    // Đọc lại trong transaction vì người chỉnh ảnh có thể vừa được đổi.
    const booking = await Booking.findById(id).session(session);
    assertCanEdit(actor, booking);
    await transition({
      booking, from: 'editing', to: 'reviewing', actor, action: 'publish_final', session,
      notify: notices([booking.customerId], 'Album hoàn thiện đã sẵn sàng', `Mời bạn duyệt album của đơn ${booking.code}`),
    });
    const unfinished = await Photo.find(unfinishedPhotos(id)).sort({ _id: 1 }).select('fileName').session(session);
    if (unfinished.length) {
      throw new ApiError(
        409, 'PHOTOS_NOT_READY', `Còn ${unfinished.length} ảnh thiếu bản chỉnh hoặc chưa sửa`,
        unfinished.map((p) => ({ photoId: p._id, fileName: p.fileName }))
      );
    }
  });
  return get(actor, id);
}

async function requestRevision(customer, id) {
  await getAccessibleBooking(customer, id);
  await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(id).session(session);
    if (booking.status !== 'reviewing') throw invalidStatus();
    if (!revisionsLeft(booking)) throw noRevisionsLeft();
    const { maxRevisions } = booking.packageSnapshot;
    await transition({
      booking, from: 'reviewing', to: 'editing', actor: customer, action: 'request_revision', session,
      note: `Lượt sửa ${booking.revisionCount + 1}/${maxRevisions}`,
      where: { revisionCount: { $lt: maxRevisions } },
      inc: { revisionCount: 1 },
      notify: notices([booking.editorId], 'Khách yêu cầu sửa ảnh', `Đơn ${booking.code} có ảnh cần sửa lại`),
    });
    if (!(await Photo.exists(flaggedPhotos(id)).session(session))) {
      throw new ApiError(409, 'NO_PHOTOS_FLAGGED', 'Cần đánh dấu ít nhất một ảnh cần sửa');
    }
  });
  return get(customer, id);
}

async function approve(customer, id) {
  const booking = await getAccessibleBooking(customer, id);
  await mongoose.connection.transaction(async (session) => {
    await transition({
      booking, from: 'reviewing', to: 'approved', actor: customer, action: 'approve', session,
      set: { approvedAt: new Date() },
      notify: notices(
        await activeAdminIds(session), 'Khách đã xác nhận album', `Đơn ${booking.code} chờ thanh toán và bàn giao`
      ),
    });
    if (await Photo.exists(flaggedPhotos(id)).session(session)) {
      throw new ApiError(409, 'PHOTOS_FLAGGED', 'Còn ảnh đánh dấu cần sửa, hãy bỏ đánh dấu hoặc gửi yêu cầu sửa');
    }
  });
  return get(customer, id);
}

async function deliver(admin, id) {
  const booking = await getAccessibleBooking(admin, id);
  await mongoose.connection.transaction(async (session) => {
    // Ghi vào đơn trước rồi mới tính tiền, để không bàn giao đúng lúc một khoản bị hủy.
    const updated = await transition({
      booking, from: 'approved', to: 'delivered', actor: admin, action: 'deliver', session,
      set: { deliveredAt: new Date() },
      notify: notices([booking.customerId], 'Album đã được bàn giao', `Bạn có thể tải ảnh của đơn ${booking.code}`),
    });
    const { remaining } = await summarizePayments(updated, session);
    if (remaining > 0) {
      throw new ApiError(409, 'NOT_FULLY_PAID', `Khách còn thiếu ${formatVnd(remaining)}`, { remaining });
    }
  });
  return get(admin, id);
}

module.exports = {
  create, list, get, update, logs, confirm, reject, cancel, reschedule, setEditor, markShot, publishDraft,
  submitSelection, reopenSelection, publishFinal, requestRevision, approve, deliver,
  getAccessibleBooking, transition, invalidStatus, assertCanEdit, revisionsLeft, noRevisionsLeft,
  record, notices, activeAdminIds,
};
