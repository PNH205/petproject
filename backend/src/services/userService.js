const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/pagination');
const { hashPassword } = require('./authService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

// Khi có collection crewSchedules: từ chối khóa nhân viên còn ca chụp sắp tới (UC15).
async function setStatus(actor, id, isActive) {
  const user = await getOrThrow(id);
  if (user.id === actor.id) throw new ApiError(409, 'CANNOT_LOCK_SELF', 'Không thể tự khóa tài khoản của mình');
  user.isActive = isActive;
  return user.save();
}

module.exports = { list, createStaff, update, setStatus };
