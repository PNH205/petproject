const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, PASSWORD } = require('./helper');
const User = require('../src/models/User');

const ctx = setup();
const profile = { fullName: 'Trần Thị B', email: 'B@Test.vn', phone: '0987654321', password: PASSWORD };

test('đăng ký, đăng nhập và xem hồ sơ', async () => {
  const reg = await ctx.api.post('/api/v1/auth/register').send(profile);
  assert.equal(reg.status, 201);
  assert.equal(reg.body.data.user.email, 'b@test.vn');
  assert.equal(JSON.stringify(reg.body).includes('passwordHash'), false);

  const login = await ctx.api.post('/api/v1/auth/login').send({ email: 'b@test.vn', password: PASSWORD });
  assert.equal(login.status, 200);
  const me = await ctx.api.get('/api/v1/auth/me').set('Authorization', `Bearer ${login.body.data.token}`);
  assert.equal(me.body.data.fullName, 'Trần Thị B');
});

test('TC02: không thể tự đăng ký làm admin', async () => {
  const res = await ctx.api.post('/api/v1/auth/register').send({ ...profile, role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal((await User.findOne({ email: 'b@test.vn' })).role, 'customer');
});

test('email trùng trả 409, kể cả khi gửi đồng thời', async () => {
  const res = await Promise.all([1, 2].map(() => ctx.api.post('/api/v1/auth/register').send(profile)));
  assert.deepEqual(res.map((r) => r.status).sort(), [201, 409]);
});

test('dữ liệu sai trả 400 kèm tên trường', async () => {
  const res = await ctx.api.post('/api/v1/auth/register').send({ email: 'sai', password: '123' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body.error.details.map((d) => d.field).sort(), ['email', 'fullName', 'password', 'phone']);
});

test('email không tồn tại và sai mật khẩu báo cùng một lỗi', async () => {
  await ctx.makeUser('customer');
  const a = await ctx.api.post('/api/v1/auth/login').send({ email: 'customer@test.vn', password: 'saimatkhau' });
  const b = await ctx.api.post('/api/v1/auth/login').send({ email: 'khongco@test.vn', password: 'saimatkhau' });
  assert.equal(a.status, 401);
  assert.deepEqual(a.body, b.body);
});

test('chặn sau 10 lần đăng nhập sai', async () => {
  const attempt = () => ctx.api.post('/api/v1/auth/login').send({ email: 'x@test.vn', password: 'sai' });
  for (let i = 0; i < 10; i++) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});

test('TC15: tài khoản bị khóa không dùng được token cũ', async () => {
  const { user, auth } = await ctx.makeUser('customer');
  await User.updateOne({ _id: user._id }, { isActive: false });
  assert.equal((await ctx.api.get('/api/v1/auth/me').set(auth)).status, 401);
  const login = await ctx.api.post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });
  assert.equal(login.status, 403);
});

test('thiếu token hoặc token giả trả 401', async () => {
  assert.equal((await ctx.api.get('/api/v1/auth/me')).status, 401);
  assert.equal((await ctx.api.get('/api/v1/auth/me').set('Authorization', 'Bearer gia')).status, 401);
});

test('đổi mật khẩu cần đúng mật khẩu hiện tại', async () => {
  const { user, auth } = await ctx.makeUser('customer');
  const change = (currentPassword) =>
    ctx.api.put('/api/v1/auth/password').set(auth).send({ currentPassword, newPassword: 'matkhaumoi1' });
  assert.equal((await change('sai')).status, 400);
  assert.equal((await change(PASSWORD)).status, 200);
  const login = await ctx.api.post('/api/v1/auth/login').send({ email: user.email, password: 'matkhaumoi1' });
  assert.equal(login.status, 200);
});

test('sửa hồ sơ không đổi được vai trò', async () => {
  const { auth } = await ctx.makeUser('customer');
  const res = await ctx.api.put('/api/v1/auth/me').set(auth).send({ fullName: 'Tên mới', role: 'admin' });
  assert.equal(res.body.data.fullName, 'Tên mới');
  assert.equal(res.body.data.role, 'customer');
});
