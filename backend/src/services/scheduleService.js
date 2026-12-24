const mongoose = require('mongoose');
const CrewSchedule = require('../models/CrewSchedule');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { startOfVnDay, endOfVnDay } = require('../utils/time');

const STAFF = { path: 'staff', select: 'fullName' };
const BOOKING = { path: 'booking', select: 'code status locationType address' };

function assertRange({ startAt, endAt }) {
  if (endAt <= startAt) throw ApiError.invalidField('endAt', 'Giờ kết thúc phải sau giờ bắt đầu');
}

function assertFutureRange(range) {
  assertRange(range);
  if (range.startAt <= new Date()) {
    throw ApiError.invalidField('startAt', 'Giờ bắt đầu phải ở tương lai');
  }
}

// Hai ca chỉ chạm nhau ở đầu mút thì không trùng (BR-02).
const overlapping = ({ startAt, endAt }) => ({ startAt: { $lt: endAt }, endAt: { $gt: startAt } });

function assertStaff(user, field, position) {
  if (!user || user.role !== 'staff' || !user.isActive) {
    throw ApiError.invalidField(field, 'Nhân viên không tồn tại hoặc đã bị khóa');
  }
  if (position && !user.positions.includes(position)) {
    throw ApiError.invalidField(field, `${user.fullName} không đảm nhận vị trí này`);
  }
}

/**
 * Giữ chỗ cho một hoặc nhiều nhân viên trong cùng khung giờ; phải chạy trong transaction.
 * `entries`: mảng `{ staffId, type, position, bookingId, note }`, mỗi nhân viên một phần tử.
 * `field`: tên trường đầu vào dùng khi báo nhân viên không hợp lệ.
 */
async function reserve(entries, { startAt, endAt, field }, session) {
  const staffIds = entries.map((e) => e.staffId);
  // Phải ghi vào nhân viên trước khi kiểm tra: hai transaction cùng giữ một người sẽ xung đột,
  // bên thua chạy lại và nhìn thấy ca vừa thêm.
  await User.updateMany({ _id: { $in: staffIds } }, { $inc: { scheduleVersion: 1 } }, { session });

  const users = await User.find({ _id: { $in: staffIds } }).session(session);
  const byId = new Map(users.map((u) => [u.id, u]));
  for (const entry of entries) assertStaff(byId.get(String(entry.staffId)), field, entry.position);

  const conflicts = await CrewSchedule.find({ staffId: { $in: staffIds }, ...overlapping({ startAt, endAt }) })
    .sort({ startAt: 1 })
    .session(session);
  if (conflicts.length) {
    const details = conflicts.map((shift) => ({
      staffId: String(shift.staffId),
      fullName: byId.get(String(shift.staffId)).fullName,
      type: shift.type,
      startAt: shift.startAt,
      endAt: shift.endAt,
    }));
    const names = [...new Map(details.map((d) => [d.staffId, d.fullName])).values()].join(', ');
    throw new ApiError(409, 'SCHEDULE_CONFLICT', `Nhân viên đã có lịch trong khung giờ này: ${names}`, details);
  }
  return CrewSchedule.insertMany(entries.map((e) => ({ ...e, startAt, endAt })), { session });
}

async function list(user, { from, to, staffId }) {
  const filter = overlapping({ startAt: startOfVnDay(from), endAt: endOfVnDay(to) });
  if (user.role !== 'admin') filter.staffId = user._id;
  else if (staffId) filter.staffId = staffId;
  return CrewSchedule.find(filter).sort({ startAt: 1, _id: 1 }).populate([STAFF, BOOKING]);
}

async function availableStaff({ startAt, endAt, position, excludeBookingId }) {
  assertRange({ startAt, endAt });
  const busy = overlapping({ startAt, endAt });
  if (excludeBookingId) busy.bookingId = { $ne: excludeBookingId };
  const filter = { role: 'staff', isActive: true, _id: { $nin: await CrewSchedule.distinct('staffId', busy) } };
  if (position) filter.positions = position;
  return User.find(filter).sort({ fullName: 1, _id: 1 });
}

async function createDayOff(actor, { staffId, startAt, endAt, note }) {
  const target = actor.role === 'admin' ? staffId : actor.id;
  if (!target) throw ApiError.invalidField('staffId', 'Vui lòng chọn nhân viên');
  assertFutureRange({ startAt, endAt });
  const [dayOff] = await mongoose.connection.transaction((session) =>
    reserve([{ staffId: target, type: 'day_off', note }], { startAt, endAt, field: 'staffId' }, session)
  );
  return dayOff;
}

async function deleteDayOff(actor, id) {
  const filter = { _id: id, type: 'day_off' };
  if (actor.role !== 'admin') filter.staffId = actor._id;
  const deleted = await CrewSchedule.findOneAndDelete(filter);
  if (!deleted) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy ca nghỉ');
}

module.exports = {
  assertFutureRange, assertStaff, reserve, list, availableStaff, createDayOff, deleteDayOff,
};
