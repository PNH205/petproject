const multer = require('multer');
const ApiError = require('../utils/ApiError');

const MAX_BYTES = 10 * 1024 * 1024;
const HARD_LIMIT = 50 * 1024 * 1024; // Lô có file vượt mức này bị từ chối hẳn.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES } });

const SIGNATURES = [
  Buffer.from([0xff, 0xd8, 0xff]), // JPEG
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), // PNG
];

// Kiểm tra nội dung file, vì tên và kiểu MIME do client gửi có thể sai.
const isImage = (buffer) => SIGNATURES.some((s) => buffer.subarray(0, s.length).equals(s));
const invalidImage = () => new ApiError(400, 'INVALID_IMAGE', 'Chỉ nhận ảnh JPEG hoặc PNG');

const singleImage = (field) => [
  upload.single(field),
  (req, _res, next) => {
    if (req.file && !isImage(req.file.buffer)) throw invalidImage();
    next();
  },
];

// `limits.fileSize` của multer hủy cả request, nên ảnh quá lớn trong lô được đánh dấu
// `error` và bỏ nội dung khỏi bộ nhớ thay vì báo lỗi ngay.
const batchStorage = {
  _handleFile(_req, file, cb) {
    let chunks = [];
    let size = 0;
    file.stream.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) chunks = [];
      else chunks.push(chunk);
    });
    file.stream.on('end', () => {
      if (size > MAX_BYTES) {
        cb(null, { size, error: new ApiError(413, 'FILE_TOO_LARGE', 'Ảnh vượt quá 10 MB') });
        return;
      }
      const buffer = Buffer.concat(chunks);
      cb(null, isImage(buffer) ? { size, buffer } : { size, error: invalidImage() });
    });
  },
  _removeFile(_req, file, cb) {
    delete file.buffer;
    cb(null);
  },
};
const batchUpload = multer({
  storage: batchStorage,
  limits: { fileSize: HARD_LIMIT },
  defParamCharset: 'utf8', // Giữ đúng tên file tiếng Việt.
});

// Mỗi phần tử của req.files có `buffer` nếu hợp lệ, có `error` nếu không.
const imageBatch = (field, maxCount) => [
  batchUpload.array(field, maxCount),
  (req, _res, next) => {
    if (!req.files?.length) throw ApiError.invalidField(field, 'Cần chọn ít nhất một ảnh');
    next();
  },
];

module.exports = { singleImage, imageBatch };
