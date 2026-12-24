const Package = require('../models/Package');
const storage = require('../config/storage');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/pagination');

const COVER_FOLDER = 'photo-studio/covers';
const isAdmin = (user) => user?.role === 'admin';

function list(user, { category, includeInactive, page, limit }) {
  const filter = {};
  if (category) filter.category = category;
  if (!(includeInactive && isAdmin(user))) filter.isActive = true;
  return paginate(Package, filter, { page, limit });
}

async function get(user, id) {
  const pkg = await Package.findById(id);
  if (!pkg || (!pkg.isActive && !isAdmin(user))) {
    throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy gói chụp');
  }
  return pkg;
}

// Dọn ảnh thừa là việc phụ: lỗi ở đây không được làm hỏng thao tác chính.
async function removeQuietly(image) {
  if (!image?.publicId) return;
  try {
    await storage.remove(image.publicId);
  } catch (err) {
    console.warn('Không xóa được ảnh thừa:', image.publicId, err.message);
  }
}

async function saveWithCover(pkg, file) {
  const oldCover = pkg.coverImage?.toObject?.() ?? null;
  const newCover = file ? await storage.uploadPublic(file.buffer, COVER_FOLDER) : null;
  if (newCover) pkg.coverImage = newCover;
  try {
    await pkg.save();
  } catch (err) {
    await removeQuietly(newCover);
    throw err;
  }
  if (newCover) await removeQuietly(oldCover);
  return pkg;
}

const create = (input, file) => saveWithCover(new Package(input), file);

async function update(admin, id, input, file) {
  const pkg = await get(admin, id);
  pkg.set(input);
  return saveWithCover(pkg, file);
}

// Ngừng bán thay vì xóa, vì đơn cũ còn tham chiếu tới gói.
async function deactivate(admin, id) {
  const pkg = await get(admin, id);
  pkg.isActive = false;
  return pkg.save();
}

module.exports = { list, get, create, update, deactivate };
