const ApiError = require('../utils/ApiError');

function notFound(_req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn'));
}

function normalize(err) {
  if (err instanceof ApiError) return err;
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    if (field === 'email') {
      return new ApiError(409, 'EMAIL_EXISTS', 'Email đã được sử dụng', [{ field }]);
    }
    return new ApiError(409, 'DUPLICATE', 'Dữ liệu đã tồn tại');
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new ApiError(413, 'FILE_TOO_LARGE', 'Ảnh vượt quá 10 MB');
  }
  if (err.name === 'MulterError') return new ApiError(400, 'UPLOAD_ERROR', 'File tải lên không hợp lệ');
  if (err.type === 'entity.parse.failed') return new ApiError(400, 'INVALID_JSON', 'JSON không hợp lệ');
  if (err.type === 'entity.too.large') return new ApiError(413, 'BODY_TOO_LARGE', 'Dữ liệu gửi lên quá lớn');
  return null;
}

// Express nhận biết hàm xử lý lỗi qua đủ bốn tham số.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let error = normalize(err);
  if (!error) {
    console.error(err);
    error = new ApiError(500, 'INTERNAL_ERROR', 'Hệ thống gặp lỗi, vui lòng thử lại');
  }
  res.status(error.status).json({
    error: { code: error.code, message: error.message, details: error.details },
  });
}

module.exports = { notFound, errorHandler };
