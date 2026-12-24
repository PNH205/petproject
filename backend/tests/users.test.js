const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, PASSWORD } = require('./helper');

const ctx = setup();
const staff = { fullName: 'Nguyễn Văn A', email: 'a@test.vn', phone: '0911111111', password: PASSWORD, positions: ['photographer'] };

test('chỉ admin quản lý được tài khoản', async () => {
  for (const role of ['staff', 'customer']) {
    const { auth } = await ctx.makeUser(role);
    assert.equal((await ctx.api.get('/api/v1/users').set(auth)).status, 403);
    assert.equal((await ctx.api.post('/api/v1/users').set(auth).send(staff)).status, 403);
  }
  assert.equal((await ctx.api.get('/api/v1/users')).status, 401);
});

test('admin tạo, tìm và sửa nhân viên', async () => {
  const { auth } = await ctx.makeUser('admin');
  const created = await ctx.api.post('/api/v1/users').set(auth).send(staff);
  assert.equal(created.status, 201);
  assert.equal(created.body.data.role, 'staff');

  const found = await ctx.api.get('/api/v1/users').query({ role: 'staff', position: 'photographer', q: 'văn a' }).set(auth);
  assert.equal(found.body.meta.total, 1);
  const wildcard = await ctx.api.get('/api/v1/users').query({ q: '.*' }).set(auth);
  assert.equal(wildcard.body.meta.total, 0);

  const updated = await ctx.api.put(`/api/v1/users/${created.body.data._id}`).set(auth).send({ positions: ['editor'] });
  assert.deepEqual(updated.body.data.positions, ['editor']);
});

test('không gán vị trí cho khách hàng', async () => {
  const { auth } = await ctx.makeUser('admin');
  const { user } = await ctx.makeUser('customer');
  const res = await ctx.api.put(`/api/v1/users/${user.id}`).set(auth).send({ positions: ['editor'] });
  assert.equal(res.status, 400);
});

test('khóa được người khác nhưng không tự khóa mình', async () => {
  const admin = await ctx.makeUser('admin');
  const { user, auth } = await ctx.makeUser('staff');
  const lock = (id) => ctx.api.put(`/api/v1/users/${id}/status`).set(admin.auth).send({ isActive: false });
  assert.equal((await lock(admin.user.id)).status, 409);
  assert.equal((await lock(user.id)).status, 200);
  assert.equal((await ctx.api.get('/api/v1/auth/me').set(auth)).status, 401);
});

test('mã sai định dạng trả 400, không tồn tại trả 404', async () => {
  const { auth } = await ctx.makeUser('admin');
  assert.equal((await ctx.api.put('/api/v1/users/abc').set(auth).send({})).status, 400);
  assert.equal((await ctx.api.put(`/api/v1/users/${'0'.repeat(24)}`).set(auth).send({})).status, 404);
});
