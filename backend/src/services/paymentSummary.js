const Payment = require('../models/Payment');

const DEPOSIT_STATUSES = ['confirmed', 'shot', 'selecting'];
const BALANCE_STATUSES = ['editing', 'reviewing', 'approved'];

// 30% giá gói (BR-08), làm tròn lên hàng nghìn. Nhân trước khi chia để không sai số thập phân.
const depositAmount = (price) => Math.min(price, Math.ceil((price * 3) / 10000) * 1000);

// Khoản khách được trả lúc này (BR-12), `null` nếu không có.
function amountDue(booking, { paid, remaining, hasPending }) {
  if (hasPending) return null;
  let due = null;
  if (DEPOSIT_STATUSES.includes(booking.status) && paid === 0) {
    due = { type: 'deposit', amount: depositAmount(booking.packageSnapshot.price) };
  } else if (BALANCE_STATUSES.includes(booking.status)) {
    due = { type: 'payment', amount: remaining };
  }
  return due?.amount > 0 ? due : null;
}

/**
 * Nơi duy nhất tính tiền của đơn (BR-07). `payments`: các khoản `confirmed` và `pending` của đơn.
 * `overpaid` lớn hơn 0 khi khách trả dư, ví dụ admin mở lại chọn ảnh sau khi khách đã trả đủ.
 */
function summarize(booking, payments) {
  const paid = payments
    .filter((p) => p.status === 'confirmed')
    .reduce((sum, p) => sum + (p.type === 'refund' ? -p.amount : p.amount), 0);
  const totals = {
    total: booking.totalAmount,
    paid,
    remaining: Math.max(0, booking.totalAmount - paid),
    overpaid: Math.max(0, paid - booking.totalAmount),
    hasPending: payments.some((p) => p.status === 'pending'),
  };
  return { ...totals, due: amountDue(booking, totals) };
}

const COUNTED = { status: { $in: ['confirmed', 'pending'] } };

async function summarizePayments(booking, session = null) {
  return summarize(booking, await Payment.find({ ...COUNTED, bookingId: booking._id }).session(session));
}

// Một truy vấn cho cả danh sách đơn; trả các bản tổng hợp theo đúng thứ tự của `bookings`.
async function summarizeManyPayments(bookings) {
  const payments = await Payment.find({ ...COUNTED, bookingId: { $in: bookings.map((b) => b._id) } });
  const byBooking = Map.groupBy(payments, (p) => String(p.bookingId));
  return bookings.map((booking) => summarize(booking, byBooking.get(booking.id) ?? []));
}

module.exports = { summarizePayments, summarizeManyPayments };
