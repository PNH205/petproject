const env = require('./env');
const ApiError = require('../utils/ApiError');

function client() {
  if (!env.cloudinaryUrl) {
    throw new ApiError(503, 'STORAGE_NOT_CONFIGURED', 'Chưa cấu hình kho ảnh (CLOUDINARY_URL)');
  }
  // SDK tự đọc CLOUDINARY_URL từ biến môi trường.
  return require('cloudinary').v2;
}

// Ảnh giới thiệu gói chụp: công khai. Ảnh của khách sẽ dùng chế độ có chữ ký.
function uploadPublic(buffer, folder) {
  const cloudinary = client();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder, resource_type: 'image' }, (err, result) => {
        if (err) reject(new ApiError(502, 'STORAGE_ERROR', 'Không tải được ảnh lên kho lưu trữ'));
        else resolve({ publicId: result.public_id, url: result.secure_url });
      })
      .end(buffer);
  });
}

async function remove(publicId) {
  await client().uploader.destroy(publicId);
}

module.exports = { uploadPublic, remove };
