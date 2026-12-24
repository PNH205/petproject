class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  // Lỗi của một trường, cùng dạng với lỗi do middleware validate trả về.
  static invalidField(field, message) {
    return new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', [{ field, message }]);
  }
}

module.exports = ApiError;
