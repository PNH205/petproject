const multer = require('multer');
const ApiError = require('../utils/ApiError');

const MAX_BYTES = 10 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES } });

const SIGNATURES = [
  Buffer.from([0xff, 0xd8, 0xff]), // JPEG
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), // PNG
];

// Kiểm tra nội dung file, vì tên và kiểu MIME do client gửi có thể sai.
const isImage = (buffer) => SIGNATURES.some((s) => buffer.subarray(0, s.length).equals(s));

const singleImage = (field) => [
  upload.single(field),
  (req, _res, next) => {
    if (req.file && !isImage(req.file.buffer)) {
      throw new ApiError(400, 'INVALID_IMAGE', 'Chỉ nhận ảnh JPEG hoặc PNG');
    }
    next();
  },
];

module.exports = { singleImage };
