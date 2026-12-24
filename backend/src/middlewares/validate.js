const ApiError = require('../utils/ApiError');

// Dữ liệu hợp lệ nằm trong req.valid; các trường không khai báo bị loại bỏ.
const validate = (schemas) => (req, _res, next) => {
  req.valid = {};
  const details = [];
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (result.success) req.valid[part] = result.data;
    else {
      for (const issue of result.error.issues) {
        details.push({ field: issue.path.join('.'), message: issue.message });
      }
    }
  }
  if (details.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', details);
  }
  next();
};

module.exports = validate;
