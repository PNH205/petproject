const crypto = require('crypto');
const env = require('./env');
const ApiError = require('../utils/ApiError');

const PHOTO_FOLDER = 'photo-studio/photos';
const PRIVATE = { resource_type: 'image', type: 'authenticated' };
const PREVIEW_SIZES = { thumb: 400, large: 1600 };
const DOWNLOAD_SECONDS = 5 * 60;

function client() {
  if (!env.cloudinaryUrl) {
    throw new ApiError(503, 'STORAGE_NOT_CONFIGURED', 'Chưa cấu hình kho ảnh (CLOUDINARY_URL)');
  }
  // SDK tự đọc CLOUDINARY_URL từ biến môi trường.
  return require('cloudinary').v2;
}

function upload(buffer, options) {
  const cloudinary = client();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (err, result) => {
        if (err) reject(new ApiError(502, 'STORAGE_ERROR', 'Không tải được ảnh lên kho lưu trữ'));
        else resolve(result);
      })
      .end(buffer);
  });
}

// Ảnh giới thiệu gói chụp: công khai.
async function uploadPublic(buffer, folder) {
  const result = await upload(buffer, { folder, resource_type: 'image' });
  return { publicId: result.public_id, url: result.secure_url };
}

// Ảnh của khách: chỉ xem được qua URL có chữ ký do backend tạo.
async function uploadPrivate(buffer, folder = PHOTO_FOLDER) {
  const result = await upload(buffer, { ...PRIVATE, public_id: `${folder}/${crypto.randomUUID()}` });
  return {
    publicId: result.public_id, format: result.format,
    width: result.width, height: result.height, bytes: result.bytes,
  };
}

// Chữ ký bao gồm cả phép biến đổi nên không sửa URL để bỏ dấu mờ được.
function previewUrl(publicId, size) {
  const max = PREVIEW_SIZES[size];
  if (!max) throw new Error(`Cỡ ảnh xem trước không hợp lệ: ${size}`);
  return client().url(publicId, {
    ...PRIVATE,
    secure: true,
    sign_url: true,
    urlAnalytics: false,
    format: 'jpg',
    transformation: [
      { width: max, height: max, crop: 'limit' },
      {
        overlay: { font_family: 'Arial', font_size: Math.round(max / 14), font_weight: 'bold', text: 'PHOTO STUDIO' },
        color: 'white',
        opacity: 40,
      },
      { angle: -30 },
      { flags: ['layer_apply', 'tiled'] },
      { quality: 'auto' },
    ],
  });
}

function downloadUrl({ publicId, format }) {
  return client().utils.private_download_url(publicId, format, {
    ...PRIVATE,
    attachment: true,
    expires_at: Math.floor(Date.now() / 1000) + DOWNLOAD_SECONDS,
  });
}

async function remove(publicId) {
  await client().uploader.destroy(publicId);
}

// invalidate xóa cả bản xem trước còn lưu trên CDN.
async function removePrivate(publicId) {
  await client().uploader.destroy(publicId, { ...PRIVATE, invalidate: true });
}

module.exports = { uploadPublic, uploadPrivate, previewUrl, downloadUrl, remove, removePrivate };
