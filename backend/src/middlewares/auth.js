const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const unauthorized = () => new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập lại');

async function authenticate(req, _res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized();
  }

  // Đọc lại người dùng mỗi request để tài khoản bị khóa mất quyền ngay.
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw unauthorized();
  req.user = user;
  next();
}

// Dùng cho API công khai nhưng trả thêm dữ liệu nếu người gọi là admin.
function optionalAuthenticate(req, res, next) {
  if (!req.get('authorization')) return next();
  return authenticate(req, res, next);
}

const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này');
  }
  next();
};

module.exports = { authenticate, optionalAuthenticate, authorize };
