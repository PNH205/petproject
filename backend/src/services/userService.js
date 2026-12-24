const mongoose = require('mongoose');
const CrewSchedule = require('../models/CrewSchedule');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { paginate } = require('../utils/pagination');
const { hashPassword } = require('./authService');

function list({ role, position, q, page, limit }) {
  const filter = {};
  if (role) filter.role = role;
  if (position) filter.positions = position;
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: pattern }, { email: pattern }, { phone: pattern }];
  }
  return paginate(User, filter, { page, limit });
}

async function createStaff({ password, ...profile }) {
  return User.create({ ...profile, role: 'staff', passwordHash: await hashPassword(password) });
}

async function getOrThrow(id) {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản');
  return user;
}

async function update(id, input) {
  const user = await getOrThrow(id);
  if (input.positions && user.role !== 'staff') {
    throw new ApiError(400, 'NOT_STAFF', 'Chỉ nhân viên mới có vị trí công việc');
  }
  user.set(input);
  return user.save();
}

async function setStatus(actor, id, isActive) {
  const user = await getOrThrow(id);
  if (user.id === actor.id) throw new ApiError(409, 'CANNOT_LOCK_SELF', 'Không thể tự khóa tài khoản của mình');
  // Ghi vào nhân viên trước rồi mới kiểm tra ca, để xung đột với việc xếp ca đang diễn ra (mục 8.4).
  return mongoose.connection.transaction(async (session) => {
    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { isActive }, $inc: { scheduleVersion: 1 } },
      { returnDocument: 'after', session }
    );
    const hasShift =
      !isActive &&
      (await CrewSchedule.exists({ staffId: id, type: 'shoot', endAt: { $gt: new Date() } }).session(session));
    if (hasShift) {
      throw new ApiError(409, 'STAFF_HAS_SHIFTS', 'Nhân viên còn ca chụp chưa kết thúc, hãy đổi ekip trước khi khóa');
    }
    return updated;
  });
}

module.exports = { list, createStaff, update, setStatus };
