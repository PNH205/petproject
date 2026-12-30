const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Photo = require('../models/Photo');
const storage = require('../config/storage');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/pagination');
const {
  getAccessibleBooking, invalidStatus, assertCanEdit, revisionsLeft, noRevisionsLeft,
} = require('./bookingService');

const PARALLEL_UPLOADS = 3; // Giới hạn RAM và số kết nối tới kho ảnh.
const MAX_FILE_NAME = 255;
const CUSTOMER_ALBUM_STATUSES = ['selecting', 'editing', 'reviewing', 'approved', 'delivered'];
const CUSTOMER_FINAL_STATUSES = ['reviewing', 'approved', 'delivered'];

const photoNotFound = () => new ApiError(404, 'NOT_FOUND', 'Không tìm thấy ảnh');
const notSelected = () => new ApiError(409, 'PHOTO_NOT_SELECTED', 'Khách không chọn ảnh này');

const presentImage = ({ publicId, width, height, bytes, uploadedAt }) => ({
  width, height, bytes, uploadedAt,
  thumbUrl: storage.previewUrl(publicId, 'thumb'),
  largeUrl: storage.previewUrl(publicId, 'large'),
});

// Mọi API trả ảnh đều đi qua hàm này: không có publicId, khách không thấy bản chỉnh đang làm dở.
function present(photo, booking, user) {
  const data = {
    _id: photo._id,
    bookingId: photo.bookingId,
    fileName: photo.fileName,
    draft: presentImage(photo.draft),
    selected: photo.selected,
    selectionNote: photo.selectionNote,
    revision: { requested: photo.revision.requested, note: photo.revision.note },
  };
  if (user.role !== 'customer' || CUSTOMER_FINAL_STATUSES.includes(booking.status)) {
    data.final = photo.final && { ...presentImage(photo.final), version: photo.final.version };
  }
  return data;
}

/**
 * Sửa ảnh trong transaction, chỉ khi đơn vẫn đang ở `status`.
 * Ghi vào đơn trước để xung đột với việc chuyển trạng thái đang chạy song song.
 * `fn` nhận session và đơn vừa đọc trong transaction.
 */
function changePhotos(bookingId, status, fn) {
  return mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findOneAndUpdate(
      { _id: bookingId, status }, { $inc: { photoVersion: 1 } }, { returnDocument: 'after', session }
    );
    if (!booking) throw invalidStatus();
    return fn(session, booking);
  });
}

// Dọn file là việc phụ: lỗi ở đây không được làm hỏng thao tác chính.
async function removeQuietly(publicId) {
  try {
    await storage.removePrivate(publicId);
  } catch (err) {
    console.warn('Không xóa được ảnh thừa:', publicId, err.message);
  }
}

// Đẩy ảnh lên kho rồi lưu bản ghi bằng `save`; lưu thất bại thì xóa ảnh vừa đẩy.
async function storeImage(user, file, save) {
  const stored = await storage.uploadPrivate(file.buffer);
  try {
    return await save({ ...stored, uploadedBy: user._id, uploadedAt: new Date() });
  } catch (err) {
    await removeQuietly(stored.publicId);
    throw err;
  }
}

async function saveDraft(user, booking, { _id, fileName, file }) {
  if (file.error) throw file.error;
  try {
    return await storeImage(user, file, (draft) =>
      changePhotos(booking._id, 'shot', async (session) => {
        const [photo] = await Photo.create([{ _id, fileName, bookingId: booking._id, draft }], { session });
        return photo;
      })
    );
  } catch (err) {
    // Hai lần gửi của cùng một ảnh chạy song song: bên lưu sau dùng lại ảnh bên trước đã lưu.
    const saved = err.code === 11000 && (await Photo.findOne({ _id, bookingId: booking._id }));
    if (saved) return saved;
    throw err;
  }
}

function describeFailure(fileName, err) {
  if (err instanceof ApiError) return { fileName, code: err.code, message: err.message };
  console.error(err);
  return { fileName, code: 'INTERNAL_ERROR', message: 'Không lưu được ảnh, vui lòng thử lại' };
}

/**
 * Mỗi ảnh thành công hay lỗi độc lập với ảnh khác trong lô.
 * `photoIds`: mã do client đặt cho từng file, để gửi lại khi mất kết nối không tạo ảnh trùng.
 */
async function uploadDrafts(user, bookingId, files, photoIds) {
  if (photoIds && (photoIds.length !== files.length || new Set(photoIds).size !== files.length)) {
    throw ApiError.invalidField('photoIds', 'Mỗi ảnh cần đúng một mã riêng');
  }
  const booking = await getAccessibleBooking(user, bookingId);
  if (booking.status !== 'shot') throw invalidStatus();

  // Tạo _id trước theo thứ tự file, vì album sắp theo _id còn các ảnh tải lên song song.
  const items = files.map((file, i) => ({
    _id: new mongoose.Types.ObjectId(photoIds?.[i]), fileName: file.originalname.slice(0, MAX_FILE_NAME), file,
  }));
  const saved = photoIds ? await Photo.find({ _id: { $in: photoIds }, bookingId: booking._id }) : [];
  const savedById = new Map(saved.map((photo) => [photo.id, photo]));
  const photos = [];
  const errors = [];
  for (let i = 0; i < items.length; i += PARALLEL_UPLOADS) {
    const group = items.slice(i, i + PARALLEL_UPLOADS);
    const results = await Promise.allSettled(group.map((item) => savedById.get(String(item._id)) ?? saveDraft(user, booking, item)));
    results.forEach((result, k) => {
      if (result.status === 'fulfilled') photos.push(present(result.value, booking, user));
      else errors.push(describeFailure(group[k].fileName, result.reason));
    });
  }
  return { photos, errors };
}

async function list(user, bookingId, { selected, page, limit }) {
  const booking = await getAccessibleBooking(user, bookingId);
  if (user.role === 'customer' && !CUSTOMER_ALBUM_STATUSES.includes(booking.status)) {
    throw new ApiError(404, 'NOT_FOUND', 'Album chưa sẵn sàng');
  }
  const filter = { bookingId: booking._id };
  if (selected !== undefined) filter.selected = selected;
  const { data, meta } = await paginate(Photo, filter, { page, limit }, { sort: { _id: 1 } });
  return { data: data.map((photo) => present(photo, booking, user)), meta };
}

async function getAccessiblePhoto(user, id) {
  const photo = await Photo.findById(id);
  if (!photo) throw photoNotFound();
  return { photo, booking: await getAccessibleBooking(user, photo.bookingId) };
}

async function remove(user, id) {
  const { photo, booking } = await getAccessiblePhoto(user, id);
  await changePhotos(booking._id, 'shot', async (session) => {
    const { deletedCount } = await Photo.deleteOne({ _id: photo._id }, { session });
    if (!deletedCount) throw photoNotFound();
  });
  await removeQuietly(photo.draft.publicId);
}

// Không gửi `note` thì giữ ghi chú cũ; bỏ chọn thì xóa ghi chú.
async function setSelection(customer, id, { selected, note }) {
  const { photo, booking } = await getAccessiblePhoto(customer, id);
  const changes = { selected };
  if (!selected) changes.selectionNote = '';
  else if (note !== undefined) changes.selectionNote = note;

  const updated = await changePhotos(booking._id, 'selecting', async (session) => {
    const saved = await Photo.findOneAndUpdate(
      { _id: photo._id }, { $set: changes }, { returnDocument: 'after', runValidators: true, session }
    );
    if (!saved) throw photoNotFound();
    return saved;
  });
  return present(updated, booking, customer);
}

async function uploadFinal(user, id, file) {
  const { photo, booking } = await getAccessiblePhoto(user, id);
  assertCanEdit(user, booking);
  if (!file) throw ApiError.invalidField('photo', 'Cần chọn một ảnh');
  if (booking.status !== 'editing') throw invalidStatus();
  if (!photo.selected) throw notSelected();

  let replaced;
  const saved = await storeImage(user, file, (image) =>
    changePhotos(booking._id, 'editing', async (session, current) => {
      assertCanEdit(user, current); // Người chỉnh ảnh có thể bị đổi trong lúc tải lên.
      const target = await Photo.findById(id).session(session);
      if (!target.selected) throw notSelected();
      replaced = target.final?.publicId;
      target.final = { ...image, version: (target.final?.version ?? 0) + 1 };
      target.revision = { requested: false, note: '' };
      return target.save({ session });
    })
  );
  if (replaced) await removeQuietly(replaced);
  return present(saved, booking, user);
}

async function setRevision(customer, id, { requested, note }) {
  const { booking } = await getAccessiblePhoto(customer, id);
  const updated = await changePhotos(booking._id, 'reviewing', async (session, current) => {
    // Không cho đánh dấu khi hết lượt, vì ảnh đánh dấu sẽ chặn việc xác nhận album.
    if (requested && !revisionsLeft(current)) throw noRevisionsLeft();
    const saved = await Photo.findOneAndUpdate(
      { _id: id, selected: true },
      { $set: { revision: { requested, note: requested ? note : '' } } },
      { returnDocument: 'after', runValidators: true, session }
    );
    if (!saved) throw notSelected();
    return saved;
  });
  return present(updated, booking, customer);
}

async function download(user, id, type) {
  const { photo, booking } = await getAccessiblePhoto(user, id);
  if (user.role !== 'customer') assertCanEdit(user, booking);
  else if (type !== 'final' || booking.status !== 'delivered') {
    throw new ApiError(403, 'FORBIDDEN', 'Chỉ tải được ảnh hoàn thiện sau khi album được bàn giao');
  }
  const image = photo[type];
  if (!image) throw new ApiError(404, 'NOT_FOUND', 'Ảnh chưa có bản chỉnh');
  return { url: storage.downloadUrl(image), format: image.format };
}

module.exports = { uploadDrafts, list, remove, setSelection, uploadFinal, setRevision, download };
