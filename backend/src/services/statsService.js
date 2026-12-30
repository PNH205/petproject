const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { startOfVnDay, endOfVnDay } = require('../utils/time');

const TOP_PACKAGES = 5;

// Đơn gửi trong khoảng, theo trạng thái hiện tại; trạng thái không có đơn vẫn trả 0.
async function countBookings(createdAt) {
  const groups = await Booking.aggregate([
    { $match: { createdAt } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const counts = new Map(groups.map((g) => [g._id, g.count]));
  return {
    total: groups.reduce((sum, g) => sum + g.count, 0),
    byStatus: Object.fromEntries(Booking.STATUSES.map((status) => [status, counts.get(status) ?? 0])),
  };
}

// Chỉ khoản đã xác nhận (BR-13), tính vào ngày admin xác nhận.
async function sumRevenue(reviewedAt) {
  const groups = await Payment.aggregate([
    { $match: { status: 'confirmed', reviewedAt } },
    { $group: { _id: { $eq: ['$type', 'refund'] }, amount: { $sum: '$amount' } } },
  ]);
  const sumOf = (isRefund) => groups.find((g) => g._id === isRefund)?.amount ?? 0;
  const collected = sumOf(false);
  const refunded = sumOf(true);
  return { collected, refunded, net: collected - refunded };
}

// Gộp theo gói; tên lấy từ đơn mới nhất vì gói có thể đã đổi tên.
const topPackages = (createdAt) =>
  Booking.aggregate([
    { $match: { createdAt } },
    { $sort: { createdAt: 1, _id: 1 } },
    { $group: { _id: '$packageId', name: { $last: '$packageSnapshot.name' }, bookingCount: { $sum: 1 } } },
    { $sort: { bookingCount: -1, name: 1, _id: 1 } },
    { $limit: TOP_PACKAGES },
    { $project: { _id: 0, packageId: '$_id', name: 1, bookingCount: 1 } },
  ]);

async function overview({ from, to }) {
  const range = { $gte: startOfVnDay(from), $lt: endOfVnDay(to) };
  const [bookings, revenue, packages] = await Promise.all([
    countBookings(range), sumRevenue(range), topPackages(range),
  ]);
  return { bookings, revenue, topPackages: packages };
}

module.exports = { overview };
