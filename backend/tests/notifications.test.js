const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const Notification = require('../src/models/Notification');

const ctx = setup();
const URL = '/api/v1/notifications';
let me, other;

beforeEach(async () => {
  me = await ctx.makeUser('customer');
  other = await ctx.makeUser('staff');
});

const notify = (owner, title, extra = {}) =>
  Notification.create({ userId: owner.user._id, title, body: 'Nội dung', ...extra });
const list = (query = '', who = me) => ctx.api.get(`${URL}${query}`).set(who.auth);
const read = (id, who = me) => ctx.api.put(`${URL}/${id}/read`).set(who.auth);

test('chỉ thấy thông báo của mình, mới nhất ở đầu, kèm số chưa đọc', async () => {
  await notify(me, 'Cũ', { readAt: new Date(), createdAt: new Date('2026-12-01') });
  await notify(me, 'Mới');
  await notify(other, 'Của người khác');

  const { status, body } = await list();
  assert.equal(status, 200);
  assert.deepEqual(body.data.map((n) => n.title), ['Mới', 'Cũ']);
  assert.deepEqual(body.meta, { page: 1, limit: 20, total: 2, unread: 1 });
});

test('lọc chưa đọc và phân trang; số chưa đọc luôn là tổng', async () => {
  for (const title of ['A', 'B', 'C']) await notify(me, title);
  await notify(me, 'Đã đọc', { readAt: new Date() });

  const { body } = await list('?unread=true&limit=2&page=2');
  assert.deepEqual(body.data.map((n) => n.title), ['A']);
  assert.deepEqual(body.meta, { page: 2, limit: 2, total: 3, unread: 3 });
  assert.equal((await list('?unread=false')).body.meta.total, 4);
  assert.equal((await list('?unread=abc')).status, 400);
});

test('đánh dấu đã đọc; đọc lại giữ nguyên thời điểm đầu', async () => {
  const { id } = await notify(me, 'A');
  const first = await read(id);
  assert.equal(first.status, 200);
  assert.ok(first.body.data.readAt);
  assert.equal((await read(id)).body.data.readAt, first.body.data.readAt);
  assert.equal((await list()).body.meta.unread, 0);
});

test('thông báo của người khác trả 404 và không bị đánh dấu', async () => {
  const { id } = await notify(other, 'Riêng tư');
  assert.equal((await read(id)).status, 404);
  assert.equal((await Notification.findById(id)).readAt, null);
});

test('đánh dấu tất cả chỉ tác động thông báo chưa đọc của mình', async () => {
  const readAt = new Date('2026-12-01');
  const old = await notify(me, 'Đã đọc', { readAt });
  await notify(me, 'A');
  await notify(me, 'B');
  await notify(other, 'Của người khác');

  const res = await ctx.api.put(`${URL}/read-all`).set(me.auth);
  assert.deepEqual([res.status, res.body.data], [200, { updatedCount: 2 }]);
  assert.equal((await list()).body.meta.unread, 0);
  assert.deepEqual((await Notification.findById(old.id)).readAt, readAt);
  assert.equal((await list('', other)).body.meta.unread, 1);
});

test('khách đặt lịch thì admin nhận được thông báo mở đúng đơn', async () => {
  const admin = await ctx.makeUser('admin');
  const booking = (await ctx.postBooking(me.auth, (await ctx.makePackage()).id)).body.data;
  const { body } = await list('', admin);
  assert.equal(body.meta.unread, 1);
  assert.equal(body.data[0].bookingId, booking._id);
});
