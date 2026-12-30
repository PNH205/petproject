const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');

const ctx = setup();
const DAY = '2026-12-15';
const NOON = new Date('2026-12-15T05:00:00Z'); // 12:00 giờ Việt Nam
let admin, customer, pkg;

beforeEach(async () => {
  admin = await ctx.makeUser('admin');
  customer = await ctx.makeUser('customer');
  pkg = await ctx.makePackage();
});

const overview = (query = `?from=${DAY}&to=${DAY}`, auth = admin.auth) =>
  ctx.api.get(`/api/v1/stats/overview${query}`).set(auth);
const get = async (query) => {
  const res = await overview(query);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.data;
};

async function book({ createdAt = NOON, ...fields } = {}, from = pkg) {
  const { _id } = (await ctx.postBooking(customer.auth, from.id)).body.data;
  // createdAt không sửa được qua Mongoose nên ghi thẳng vào collection.
  const booking = await Booking.findById(_id);
  await Booking.collection.updateOne({ _id: booking._id }, { $set: { createdAt, ...fields } });
  return booking;
}
const pay = (booking, type, amount, status = 'confirmed', reviewedAt = NOON) =>
  Payment.create({
    bookingId: booking._id, type, method: 'cash', amount, status, createdBy: admin.user._id, reviewedAt,
  });

test('đếm đơn theo trạng thái, trạng thái không có đơn trả 0', async () => {
  await book();
  await book();
  await book({ status: 'delivered' });
  const { bookings } = await get();
  assert.equal(bookings.total, 3);
  assert.deepEqual(Object.keys(bookings.byStatus), Booking.STATUSES);
  assert.equal(bookings.byStatus.pending, 2);
  assert.equal(bookings.byStatus.delivered, 1);
  assert.equal(bookings.byStatus.cancelled, 0);
});

test('doanh thu chỉ gồm khoản đã xác nhận, trừ hoàn tiền', async () => {
  const booking = await book();
  await pay(booking, 'deposit', 300000);
  await pay(booking, 'payment', 700000);
  await pay(booking, 'refund', 200000);
  for (const status of ['pending', 'rejected', 'voided']) await pay(booking, 'payment', 5000000, status);
  assert.deepEqual((await get()).revenue, { collected: 1000000, refunded: 200000, net: 800000 });
});

test('khoản ghi qua API được tính vào ngày hôm nay', async () => {
  const booking = await book({ status: 'confirmed' });
  const path = `/api/v1/bookings/${booking.id}/payments`;
  await ctx.api.post(path).set(admin.auth).send({ type: 'deposit', method: 'cash', amount: 300000 }).expect(201);
  const claimed = await book({ status: 'confirmed' });
  const claim = await ctx.api.post(`/api/v1/bookings/${claimed.id}/payments/claim`).set(customer.auth).expect(201);
  // Lấy khoảng rộng để ca kiểm thử không phụ thuộc ngày chạy.
  const always = '?from=2026-01-01&to=2099-12-31';
  assert.equal((await get(always)).revenue.net, 300000);
  await ctx.api.post(`/api/v1/payments/${claim.body.data._id}/confirm`).set(admin.auth).expect(200);
  assert.equal((await get(always)).revenue.net, 600000);
});

test('ranh giới ngày theo giờ Việt Nam', async () => {
  const inside = [new Date('2026-12-14T17:00:00.000Z'), new Date('2026-12-15T16:59:59.999Z')];
  const outside = [new Date('2026-12-14T16:59:59.999Z'), new Date('2026-12-15T17:00:00.000Z')];
  for (const at of inside) await pay(await book({ createdAt: at }), 'payment', 1000, 'confirmed', at);
  for (const at of outside) await pay(await book({ createdAt: at }), 'payment', 50000, 'confirmed', at);
  const data = await get();
  assert.equal(data.bookings.total, 2);
  assert.equal(data.revenue.net, 2000);
  assert.equal(data.topPackages[0].bookingCount, 2);
});

test('năm gói được đặt nhiều nhất, gộp theo gói và dùng tên mới nhất', async () => {
  const makeNamed = (name) => ctx.makePackage({ name });
  const others = await Promise.all(['B', 'C', 'D', 'E', 'F'].map(makeNamed));
  for (const other of others) await book({}, other);
  await book({}, others[4]);
  await book({ createdAt: new Date('2026-12-15T02:00:00Z') });
  await book({ createdAt: new Date('2026-12-15T03:00:00Z') });
  await book({ createdAt: new Date('2026-12-15T04:00:00Z'), 'packageSnapshot.name': 'Tên mới' });

  const { topPackages } = await get();
  assert.deepEqual(topPackages.map((p) => [p.name, p.bookingCount]),
    [['Tên mới', 3], ['F', 2], ['B', 1], ['C', 1], ['D', 1]]);
  assert.equal(topPackages[0].packageId, pkg.id);
});

test('khoảng không có dữ liệu trả số 0', async () => {
  const data = await get('?from=2020-01-01&to=2020-01-31');
  assert.equal(data.bookings.total, 0);
  assert.deepEqual(data.revenue, { collected: 0, refunded: 0, net: 0 });
  assert.deepEqual(data.topPackages, []);
});

test('chỉ admin xem được; ngày thiếu hoặc ngược trả 400', async () => {
  const staff = await ctx.makeUser('staff');
  assert.equal((await overview(undefined, staff.auth)).status, 403);
  assert.equal((await overview(undefined, customer.auth)).status, 403);
  for (const query of ['', `?from=${DAY}`, '?from=2026-12-15&to=2026-12-14', '?from=15/12/2026&to=16/12/2026']) {
    assert.equal((await overview(query)).status, 400, query);
  }
});
