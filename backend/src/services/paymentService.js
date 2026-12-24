const mongoose = require('mongoose');
const env = require('../config/env');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const { formatVnd } = require('../utils/money');
const { getAccessibleBooking, invalidStatus, record, notices, activeAdminIds } = require('./bookingService');
const { summarizePayments } = require('./paymentSummary');

const RECORDABLE_STATUSES = ['confirmed', 'shot', 'selecting', 'editing', 'reviewing', 'approved'];
const REFUNDABLE_STATUSES = [...RECORDABLE_STATUSES, 'cancelled', 'delivered'];
const TYPE_LABELS = { deposit: 'Tiền cọc', payment: 'Thanh toán', refund: 'Hoàn tiền' };

const describe = ({ type, amount }) => `${TYPE_LABELS[type]} ${formatVnd(amount)}`;
const alreadyReviewed = () =>
  new ApiError(409, 'INVALID_STATUS', 'Khoản tiền đã được xử lý, vui lòng tải lại');

/**
 * Mọi thay đổi về tiền đều ghi vào đơn trước, để các thao tác tiền và việc bàn giao
 * chạy song song xung đột với nhau thay vì cùng tính trên số liệu cũ.
 */
function changePayments(bookingId, fn) {
  return mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findByIdAndUpdate(
      bookingId, { $inc: { paymentVersion: 1 } }, { returnDocument: 'after', session }
    );
    return fn(session, booking);
  });
}

function assertPayable({ hasPending, due }) {
  if (hasPending) throw new ApiError(409, 'PAYMENT_PENDING', 'Đang chờ studio xác nhận khoản đã chuyển');
  if (!due) throw new ApiError(409, 'NOTHING_TO_PAY', 'Hiện không có khoản nào cần thanh toán');
}

async function list(user, bookingId) {
  const booking = await getAccessibleBooking(user, bookingId);
  const [payments, summary] = await Promise.all([
    Payment.find({ bookingId: booking._id }).sort({ createdAt: -1, _id: -1 }), summarizePayments(booking),
  ]);
  return { payments, summary };
}

async function qr(customer, bookingId) {
  const booking = await getAccessibleBooking(customer, bookingId);
  const summary = await summarizePayments(booking);
  assertPayable(summary);
  const { bank } = env;
  if (!bank) throw new ApiError(503, 'BANK_NOT_CONFIGURED', 'Studio chưa cấu hình tài khoản nhận tiền');

  const { type, amount } = summary.due;
  const transferContent = booking.code.replace('-', ''); // VietQR không nhận ký tự đặc biệt.
  const query = new URLSearchParams({ amount, addInfo: transferContent, accountName: bank.accountName });
  const account = `${encodeURIComponent(bank.id)}-${encodeURIComponent(bank.accountNo)}`;
  return {
    type, amount, transferContent, bank,
    qrUrl: `https://img.vietqr.io/image/${account}-compact2.svg?${query}`,
  };
}

async function claim(customer, bookingId) {
  await getAccessibleBooking(customer, bookingId);
  return changePayments(bookingId, async (session, booking) => {
    const summary = await summarizePayments(booking, session);
    assertPayable(summary);
    const [payment] = await Payment.create(
      [{ ...summary.due, bookingId, method: 'bank_transfer', status: 'pending', createdBy: customer._id }],
      { session }
    );
    await record({
      booking, actor: customer, action: 'payment_claim', note: describe(payment),
      notify: notices(
        await activeAdminIds(session), 'Có khoản chờ đối soát', `Đơn ${booking.code}: ${describe(payment)}`
      ),
    }, session);
    return payment;
  });
}

// Admin ghi trực tiếp tiền mặt, chuyển khoản hoặc hoàn tiền.
async function create(admin, bookingId, input) {
  await getAccessibleBooking(admin, bookingId);
  return changePayments(bookingId, async (session, booking) => {
    const isRefund = input.type === 'refund';
    if (!(isRefund ? REFUNDABLE_STATUSES : RECORDABLE_STATUSES).includes(booking.status)) throw invalidStatus();
    if (isRefund) {
      // Sau khi bàn giao chỉ được hoàn phần trả dư, để đơn đã bàn giao không thành còn nợ.
      const { paid, overpaid } = await summarizePayments(booking, session);
      const limit = booking.status === 'delivered' ? overpaid : paid;
      if (input.amount > limit) {
        throw new ApiError(
          409, 'REFUND_TOO_LARGE', `Chỉ có thể hoàn tối đa ${formatVnd(limit)}`, { limit }
        );
      }
    }
    const [payment] = await Payment.create(
      [{
        ...input, bookingId, status: 'confirmed',
        createdBy: admin._id, reviewedBy: admin._id, reviewedAt: new Date(),
      }],
      { session }
    );
    await record({ booking, actor: admin, action: 'payment_record', note: describe(payment) }, session);
    return payment;
  });
}

// Đổi trạng thái một khoản, chỉ khi khoản đó vẫn đang ở `from`. `check` chạy trước khi đổi.
async function review(admin, id, { from, to, action, reason = '', title, check }) {
  const found = await Payment.findById(id);
  if (!found) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy khoản tiền');
  return changePayments(found.bookingId, async (session, booking) => {
    await check?.(booking, session);
    const payment = await Payment.findOneAndUpdate(
      { _id: id, status: from },
      { $set: { status: to, reason, reviewedBy: admin._id, reviewedAt: new Date() } },
      { returnDocument: 'after', runValidators: true, session }
    );
    if (!payment) throw alreadyReviewed();
    const note = [describe(payment), reason].filter(Boolean).join(': ');
    await record({
      booking, actor: admin, action, note,
      notify: title ? notices([booking.customerId], title, `Đơn ${booking.code}: ${note}`) : [],
    }, session);
    // Hủy khoản đã thu trong khi vẫn còn khoản hoàn dựa trên nó sẽ làm số đã trả bị âm.
    if (to === 'voided' && (await summarizePayments(booking, session)).paid < 0) {
      throw new ApiError(409, 'REFUND_DEPENDS_ON_PAYMENT', 'Cần hủy khoản hoàn tiền liên quan trước');
    }
    return payment;
  });
}

const confirm = (admin, id) => review(admin, id, {
  from: 'pending', to: 'confirmed', action: 'payment_confirm', title: 'Đã nhận được tiền',
});

const reject = (admin, id, reason) => review(admin, id, {
  from: 'pending', to: 'rejected', action: 'payment_reject', reason, title: 'Khoản chuyển khoản bị từ chối',
});

const voidPayment = (admin, id, reason) => review(admin, id, {
  from: 'confirmed', to: 'voided', action: 'payment_void', reason,
  check: (booking) => { if (booking.status === 'delivered') throw invalidStatus(); },
});

module.exports = { list, qr, claim, create, confirm, reject, voidPayment };
