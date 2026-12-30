const { test, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const storage = require('../src/config/storage');
const Booking = require('../src/models/Booking');
const BookingLog = require('../src/models/BookingLog');
const Notification = require('../src/models/Notification');
const Payment = require('../src/models/Payment');
const Photo = require('../src/models/Photo');

const ctx = setup();
const PRICE = 1000000;
const DEPOSIT = 300000;
const BANK = { BANK_ID: 'vietinbank', BANK_ACCOUNT_NO: '113366668888', BANK_ACCOUNT_NAME: 'STUDIO & CO' };
let admin, customer, editor, id;

beforeEach(async () => {
  Object.assign(process.env, BANK);
  admin = await ctx.makeUser('admin');
  customer = await ctx.makeUser('customer');
  editor = await ctx.makeUser('staff', { positions: ['editor'] });
  await makeBooking();
});
afterEach(() => mock.restoreAll());

async function makeBooking(status = 'confirmed', price = PRICE) {
  const pkg = await ctx.makePackage({ price });
  id = (await ctx.postBooking(customer.auth, pkg.id)).body.data._id;
  await Booking.updateOne({ _id: id }, { status, editorId: editor.user._id });
  await Notification.deleteMany({});
}
const setBooking = (fields) => Booking.updateOne({ _id: id }, fields);
const setStatus = (status) => setBooking({ status });
const onBooking = (method, path, auth, body) => ctx.api[method](`/api/v1/bookings/${id}${path}`).set(auth).send(body);
const claim = (auth = customer.auth, body = {}) => onBooking('post', '/payments/claim', auth, body);
const qr = (auth = customer.auth) => onBooking('get', '/payment-qr', auth);
const add = (type, amount, auth = admin.auth) =>
  onBooking('post', '/payments', auth, { type, amount, method: 'cash', note: 'Tại quầy' });
const deliver = (auth = admin.auth) => onBooking('post', '/deliver', auth);
const review = (payment, action, reason, auth = admin.auth) =>
  ctx.api.post(`/api/v1/payments/${payment._id}/${action}`).set(auth).send(reason ? { reason } : {});
const summary = async () => (await onBooking('get', '', customer.auth)).body.data.payment;
const ok = (res) => {
  assert.ok(res.status < 300, JSON.stringify(res.body));
  return res.body.data;
};
const assertError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.error.code, code);
};

test('mã QR tiền cọc: số tiền do backend tính, nội dung là mã đơn bỏ dấu gạch', async () => {
  const data = ok(await qr());
  const { code } = await Booking.findById(id);
  assert.deepEqual([data.type, data.amount], ['deposit', DEPOSIT]);
  assert.equal(data.transferContent, code.replace('-', ''));
  assert.match(data.transferContent, /^PS[A-Z0-9]{6}$/);
  assert.deepEqual(data.bank, { id: 'vietinbank', accountNo: '113366668888', accountName: 'STUDIO & CO' });
  const url = new URL(data.qrUrl);
  assert.equal(url.origin + url.pathname, 'https://img.vietqr.io/image/vietinbank-113366668888-compact2.svg');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    amount: '300000', addInfo: data.transferContent, accountName: 'STUDIO & CO',
  });
});

test('thiếu cấu hình ngân hàng: mã QR trả 503, báo chuyển khoản vẫn chạy', async () => {
  process.env.BANK_ACCOUNT_NO = '';
  assertError(await qr(), 503, 'BANK_NOT_CONFIGURED');
  assert.equal((await claim()).status, 201);
});

test('tiền cọc làm tròn lên hàng nghìn, không vượt giá gói; gói 0đ không cần trả', async () => {
  for (const [price, deposit] of [[1001000, 301000], [990000, 297000], [500, 500], [0, null]]) {
    await makeBooking('confirmed', price);
    const { due } = await summary();
    assert.equal(due?.amount ?? null, deposit, `giá ${price}`);
  }
  assertError(await claim(), 409, 'NOTHING_TO_PAY');
});

test('khoản được phép trả theo từng trạng thái, gồm phí vượt gói', async () => {
  const cases = { confirmed: 'deposit', shot: 'deposit', selecting: 'deposit', editing: 'payment', reviewing: 'payment', approved: 'payment' };
  for (const status of Booking.STATUSES) {
    await setStatus(status);
    assert.equal((await summary()).due?.type, cases[status], status);
    if (!cases[status]) {
      assertError(await qr(), 409, 'NOTHING_TO_PAY');
      assertError(await claim(), 409, 'NOTHING_TO_PAY');
    }
  }
  await setStatus('selecting');
  ok(await add('deposit', DEPOSIT));
  assert.equal((await summary()).due, null); // Đã cọc, chưa đến lúc trả phần còn lại.
  await setBooking({ status: 'editing', extraPhotoCount: 2, totalAmount: PRICE + 100000 });
  assert.deepEqual(await summary(), {
    total: 1100000, paid: 300000, remaining: 800000, overpaid: 0, hasPending: false,
    due: { type: 'payment', amount: 800000 },
  });
  ok(await add('payment', 800000));
  assertError(await claim(), 409, 'NOTHING_TO_PAY');
});

test('TC16: khoản khách báo không được tính tiền đến khi admin xác nhận', async () => {
  await setStatus('approved');
  const payment = ok(await claim(customer.auth, { amount: 1, type: 'refund', status: 'confirmed' }));
  assert.deepEqual([payment.amount, payment.type, payment.status, payment.method], [PRICE, 'payment', 'pending', 'bank_transfer']);
  assert.deepEqual((await Notification.find()).map((n) => String(n.userId)), [admin.user.id]);
  const waiting = await summary();
  assert.deepEqual([waiting.paid, waiting.remaining, waiting.hasPending, waiting.due], [0, PRICE, true, null]);
  assertError(await qr(), 409, 'PAYMENT_PENDING');
  assertError(await deliver(), 409, 'NOT_FULLY_PAID');

  await Notification.deleteMany({});
  const confirmed = ok(await review(payment, 'confirm'));
  assert.deepEqual([confirmed.status, confirmed.reviewedBy], ['confirmed', admin.user.id]);
  assert.deepEqual((await Notification.find()).map((n) => String(n.userId)), [customer.user.id]);
  assert.equal((await summary()).remaining, 0);
  assertError(await review(payment, 'confirm'), 409, 'INVALID_STATUS');
  assertError(await review(payment, 'reject', 'Nhầm'), 409, 'INVALID_STATUS');
  assert.equal(ok(await deliver()).status, 'delivered');
});

test('TC17: báo chuyển khoản song song chỉ tạo một khoản pending', async () => {
  for (let round = 1; round <= 5; round += 1) {
    await Payment.deleteMany({});
    const results = await Promise.all([claim(), claim(), claim()]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409], `lần ${round}`);
    for (const r of results) if (r.status === 409) assertError(r, 409, 'PAYMENT_PENDING');
    assert.equal(await Payment.countDocuments(), 1);
  }
  // Index vẫn chặn nếu có đường ghi khác bỏ qua service.
  const { _id, ...copy } = (await Payment.findOne()).toObject();
  await assert.rejects(Payment.create(copy), { code: 11000 });
});

test('từ chối cần lý do, sau đó khách báo lại được', async () => {
  const first = ok(await claim());
  assertError(await review(first, 'reject'), 400, 'VALIDATION_ERROR');
  assert.equal(ok(await review(first, 'reject', 'Chưa thấy tiền')).reason, 'Chưa thấy tiền');
  assert.match((await Notification.findOne({ userId: customer.user._id })).body, /Chưa thấy tiền/);
  const second = ok(await claim());
  assert.notEqual(second._id, first._id);
  const { payments, summary: totals } = ok(await onBooking('get', '/payments', customer.auth));
  assert.deepEqual(payments.map((p) => p.status), ['pending', 'rejected']);
  assert.equal(totals.paid, 0);
});

test('TC12: bàn giao khi chưa đủ tiền trả số còn thiếu; đủ tiền thì khách tải được ảnh', async () => {
  mock.method(storage, 'downloadUrl', () => 'https://download.test/x');
  const image = {
    publicId: 'x', format: 'png', width: 1, height: 1, bytes: 1, uploadedBy: editor.user._id, uploadedAt: new Date(),
  };
  const photo = await Photo.create({ bookingId: id, fileName: 'a.png', selected: true, draft: image, final: { ...image, version: 1 } });
  const download = () => ctx.api.get(`/api/v1/photos/${photo.id}/download?type=final`).set(customer.auth);

  ok(await add('deposit', DEPOSIT));
  assertError(await deliver(), 409, 'INVALID_STATUS');
  await setStatus('approved');
  await Notification.deleteMany({});
  const short = await deliver();
  assertError(short, 409, 'NOT_FULLY_PAID');
  assert.deepEqual(short.body.error.details, { remaining: 700000 });
  const unchanged = await Booking.findById(id);
  assert.deepEqual([unchanged.status, unchanged.deliveredAt], ['approved', null]);
  assert.equal(await Notification.countDocuments(), 0);
  assert.equal((await download()).status, 403);

  ok(await add('payment', 700000));
  const data = ok(await deliver());
  assert.equal(data.status, 'delivered');
  assert.ok(data.deliveredAt);
  assert.equal(ok(await download()).url, 'https://download.test/x');
  assert.deepEqual((await Notification.find()).map((n) => n.title), ['Album đã được bàn giao']);
  assertError(await deliver(), 409, 'INVALID_STATUS');
});

test('hủy khoản: cần lý do, chỉ khoản đã xác nhận, không hủy được sau khi bàn giao', async () => {
  await setStatus('approved');
  const pending = ok(await claim());
  assertError(await review(pending, 'void', 'Nhầm'), 409, 'INVALID_STATUS');
  await review(pending, 'reject', 'Nhầm');
  const wrong = ok(await add('payment', PRICE));
  assertError(await review(wrong, 'void'), 400, 'VALIDATION_ERROR');
  assert.equal(ok(await review(wrong, 'void', 'Ghi nhầm')).status, 'voided');
  assert.equal((await summary()).remaining, PRICE);

  const right = ok(await add('payment', PRICE));
  ok(await deliver());
  assertError(await review(right, 'void', 'Nhầm'), 409, 'INVALID_STATUS');
  assertError(await add('payment', 1000), 409, 'INVALID_STATUS');
  assertError(await add('refund', 1000), 409, 'REFUND_TOO_LARGE');
});

test('bàn giao song song với hủy khoản: không bao giờ bàn giao khi thiếu tiền', async () => {
  for (let round = 1; round <= 6; round += 1) {
    await Payment.deleteMany({});
    await setStatus('approved');
    const payment = ok(await add('payment', PRICE));
    const results = await Promise.all([deliver(), review(payment, 'void', 'Nhầm')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], `lần ${round}`);
    const { status } = await Booking.findById(id);
    assert.equal((await Payment.findById(payment._id)).status, status === 'delivered' ? 'confirmed' : 'voided');
  }
});

test('hoàn tiền không vượt số đã trả, kể cả khi gửi song song', async () => {
  assertError(await add('refund', 1), 409, 'REFUND_TOO_LARGE');
  const deposit = ok(await add('deposit', DEPOSIT));
  const results = await Promise.all([add('refund', 200000), add('refund', 200000)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await summary()).paid, 100000);
  // Hủy tiền cọc lúc này sẽ làm số đã trả thành âm.
  assertError(await review(deposit, 'void', 'Nhầm'), 409, 'REFUND_DEPENDS_ON_PAYMENT');
  assert.equal((await Payment.findById(deposit._id)).status, 'confirmed');
  ok(await review(results.find((r) => r.status === 201).body.data, 'void', 'Nhầm'));
  ok(await review(deposit, 'void', 'Nhầm'));
  assert.equal((await summary()).paid, 0);
});

test('đơn đã hủy: vẫn đối soát khoản đang chờ và hoàn tiền, không ghi thu thêm', async () => {
  const payment = ok(await claim());
  await setStatus('cancelled');
  ok(await review(payment, 'confirm'));
  assertError(await add('payment', 1000), 409, 'INVALID_STATUS');
  ok(await add('refund', DEPOSIT));
  assert.equal((await summary()).paid, 0);
  for (const status of ['pending', 'rejected']) {
    await setStatus(status);
    assertError(await add('deposit', 1000), 409, 'INVALID_STATUS');
    assertError(await add('refund', 1000), 409, 'INVALID_STATUS');
  }
});

test('trả dư sau khi mở lại chọn ảnh: vẫn bàn giao được, hoàn đúng phần dư', async () => {
  await setBooking({ status: 'approved', totalAmount: PRICE });
  ok(await add('payment', PRICE + 100000));
  const totals = await summary();
  assert.deepEqual([totals.remaining, totals.overpaid, totals.due], [0, 100000, null]);
  ok(await deliver());
  const tooMuch = await add('refund', 100001);
  assertError(tooMuch, 409, 'REFUND_TOO_LARGE');
  assert.deepEqual(tooMuch.body.error.details, { limit: 100000 });
  ok(await add('refund', 100000));
  assert.deepEqual([(await summary()).remaining, (await summary()).overpaid], [0, 0]);
});

test('danh sách đơn kèm tổng hợp tiền giống trang chi tiết, chỉ dùng một truy vấn, nhân viên không thấy', async () => {
  const list = (auth) => ctx.api.get('/api/v1/bookings').set(auth);
  ok(await claim());
  const claimed = id;
  await makeBooking();
  ok(await add('deposit', DEPOSIT));
  const paid = id;
  await makeBooking();
  const unpaid = id;

  const find = mock.method(Payment, 'find');
  const data = ok(await list(admin.auth));
  assert.equal(find.mock.callCount(), 1);
  find.mock.restore();
  const byId = Object.fromEntries(data.map((b) => [b._id, b.payment]));
  assert.equal(byId[claimed].hasPending, true);
  assert.deepEqual([byId[paid].paid, byId[paid].due], [DEPOSIT, null]);
  assert.deepEqual(byId[unpaid].due, { type: 'deposit', amount: DEPOSIT });
  for (const bookingId of [claimed, paid, unpaid]) {
    const detail = ok(await ctx.api.get(`/api/v1/bookings/${bookingId}`).set(admin.auth));
    assert.deepEqual(byId[bookingId], detail.payment);
  }
  assert.equal(ok(await list(customer.auth)).every((b) => b.payment), true);
  const staffView = ok(await list(editor.auth));
  assert.equal(staffView.length, 3);
  assert.equal(staffView.some((b) => 'payment' in b), false);
});

test('số tiền phải là số nguyên dương', async () => {
  for (const amount of [0, -1, 1.5, '', 1e13]) {
    assertError(await add('deposit', amount), 400, 'VALIDATION_ERROR');
  }
  assertError(await onBooking('post', '/payments', admin.auth, { type: 'x', method: 'cash', amount: 1 }), 400, 'VALIDATION_ERROR');
});

test('phân quyền: nhân viên không thấy việc thu tiền, khách khác nhận 404', async () => {
  const payment = ok(await claim());
  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  for (const call of [qr, claim]) {
    assertError(await call(stranger.auth), 404, 'NOT_FOUND');
    assertError(await call(admin.auth), 403, 'FORBIDDEN');
    assertError(await call(editor.auth), 403, 'FORBIDDEN');
  }
  assertError(await onBooking('get', '/payments', stranger.auth), 404, 'NOT_FOUND');
  assertError(await onBooking('get', '/payments', editor.auth), 403, 'FORBIDDEN');
  ok(await onBooking('get', '/payments', admin.auth));
  for (const { auth } of [customer, editor]) {
    assertError(await add('deposit', 1000, auth), 403, 'FORBIDDEN');
    assertError(await deliver(auth), 403, 'FORBIDDEN');
    for (const action of ['confirm', 'reject', 'void']) {
      assertError(await review(payment, action, 'x', auth), 403, 'FORBIDDEN');
    }
  }

  const forStaff = ok(await onBooking('get', '', editor.auth));
  assert.equal('payment' in forStaff, false);
  assert.equal(ok(await onBooking('get', '', admin.auth)).payment.hasPending, true);
  const actions = async (auth) => ok(await onBooking('get', '/logs', auth)).map((l) => l.action);
  assert.deepEqual(await actions(editor.auth), ['create']);
  assert.deepEqual(await actions(admin.auth), ['create', 'payment_claim']);
});

test('mỗi thao tác tiền đều ghi nhật ký kèm số tiền', async () => {
  const claimed = ok(await claim());
  ok(await review(claimed, 'confirm'));
  ok(await review(claimed, 'void', 'Ghi nhầm'));
  ok(await add('deposit', DEPOSIT));
  const logs = await BookingLog.find({ action: /^payment_/ }).sort({ _id: 1 });
  assert.deepEqual(logs.map((l) => [l.action, l.note]), [
    ['payment_claim', 'Tiền cọc 300.000đ'],
    ['payment_confirm', 'Tiền cọc 300.000đ'],
    ['payment_void', 'Tiền cọc 300.000đ: Ghi nhầm'],
    ['payment_record', 'Tiền cọc 300.000đ'],
  ]);
});

test('lọc đơn có khoản chờ đối soát; nhân viên gửi bộ lọc này thì bị bỏ qua', async () => {
  const pendingId = id;
  ok(await claim());
  await makeBooking();
  const codes = async (auth, query) => ok(await ctx.api.get(`/api/v1/bookings${query}`).set(auth)).map((b) => b._id);
  assert.deepEqual(await codes(admin.auth, '?pendingPayment=true'), [pendingId]);
  assert.equal((await codes(admin.auth, '?pendingPayment=false')).length, 2);
  assert.equal((await codes(editor.auth, '?pendingPayment=true')).length, 2);
  const [payment] = await Payment.find();
  ok(await review(payment, 'confirm'));
  assert.deepEqual(await codes(admin.auth, '?pendingPayment=true'), []);
});
