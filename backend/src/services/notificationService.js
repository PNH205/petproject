const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/pagination');

// meta.unread luôn là tổng số chưa đọc, không phụ thuộc bộ lọc và trang đang xem.
async function list(user, { unread, page, limit }) {
  const mine = { userId: user._id };
  const unreadOnly = { ...mine, readAt: null };
  const [{ data, meta }, unreadCount] = await Promise.all([
    paginate(Notification, unread ? unreadOnly : mine, { page, limit }),
    Notification.countDocuments(unreadOnly),
  ]);
  return { data, meta: { ...meta, unread: unreadCount } };
}

async function markRead(user, id) {
  // Đọc lại lần nữa thì giữ nguyên thời điểm đọc đầu tiên.
  await Notification.updateOne({ _id: id, userId: user._id, readAt: null }, { readAt: new Date() });
  const notification = await Notification.findOne({ _id: id, userId: user._id });
  if (!notification) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo');
  return notification;
}

async function markAllRead(user) {
  const { modifiedCount } = await Notification.updateMany(
    { userId: user._id, readAt: null }, { readAt: new Date() }
  );
  return { updatedCount: modifiedCount };
}

module.exports = { list, markRead, markAllRead };
