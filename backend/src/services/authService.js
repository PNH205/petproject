const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const hashPassword = (password) => bcrypt.hash(password, 10);
const signToken = (user) =>
  jwt.sign({}, env.jwtSecret, { subject: user.id, algorithm: 'HS256', expiresIn: '7d' });

async function register(input) {
  const { password, ...profile } = input;
  const user = await User.create({
    ...profile,
    role: 'customer', // Không bao giờ lấy vai trò từ client.
    passwordHash: await hashPassword(password),
  });
  return { token: signToken(user), user };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
  if (!user.isActive) throw new ApiError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa');
  return { token: signToken(user), user };
}

async function updateMe(user, input) {
  user.set(input);
  return user.save();
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng', [{ field: 'currentPassword' }]);
  }
  user.passwordHash = await hashPassword(newPassword);
  await user.save();
}

module.exports = { register, login, updateMe, changePassword, hashPassword };
