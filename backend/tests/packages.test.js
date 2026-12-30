const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const storage = require('../src/config/storage');

const ctx = setup();
const pkg = {
  name: 'Chân dung', description: 'Mô tả', category: 'portrait', price: 1000000,
  durationMinutes: 60, includedPhotos: 10, extraPhotoPrice: 50000, maxRevisions: 1,
};
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

test('ai cũng xem được gói, chỉ admin tạo được', async () => {
  const admin = await ctx.makeUser('admin');
  const customer = await ctx.makeUser('customer');
  assert.equal((await ctx.api.post('/api/v1/packages').send(pkg)).status, 401);
  assert.equal((await ctx.api.post('/api/v1/packages').set(customer.auth).send(pkg)).status, 403);
  const created = await ctx.api.post('/api/v1/packages').set(admin.auth).send(pkg);
  assert.equal(created.status, 201);
  assert.equal(created.body.data.depositAmount, 300000);
  assert.equal((await ctx.api.get(`/api/v1/packages/${created.body.data._id}`)).status, 200);
  assert.equal((await ctx.api.get('/api/v1/packages')).body.meta.total, 1);
});

test('gói ngừng bán chỉ admin nhìn thấy và bán lại được', async () => {
  const { auth } = await ctx.makeUser('admin');
  const customer = await ctx.makeUser('customer');
  const { _id } = (await ctx.api.post('/api/v1/packages').set(auth).send(pkg)).body.data;
  assert.equal((await ctx.api.delete(`/api/v1/packages/${_id}`).set(auth)).body.data.isActive, false);

  const total = async (headers) =>
    (await ctx.api.get('/api/v1/packages?includeInactive=true').set(headers)).body.meta.total;
  assert.equal(await total({}), 0);
  assert.equal(await total(customer.auth), 0);
  assert.equal(await total(auth), 1);
  assert.equal((await ctx.api.get(`/api/v1/packages/${_id}`)).status, 404);

  await ctx.api.put(`/api/v1/packages/${_id}`).set(auth).send({ isActive: true });
  assert.equal((await ctx.api.get(`/api/v1/packages/${_id}`)).status, 200);
});

test('từ chối giá âm, giá lẻ, giá trống và gói không có ảnh', async () => {
  const { auth } = await ctx.makeUser('admin');
  for (const bad of [{ price: -1 }, { price: 1.5 }, { price: '' }, { includedPhotos: 0 }]) {
    const res = await ctx.api.post('/api/v1/packages').set(auth).send({ ...pkg, ...bad });
    assert.equal(res.status, 400, JSON.stringify(bad));
  }
});

test('ảnh bìa: tải lên, thay ảnh thì xóa ảnh cũ', async (t) => {
  t.after(() => mock.restoreAll());
  let n = 0;
  mock.method(storage, 'uploadPublic', async () => ({ publicId: `c${++n}`, url: `https://img.test/${n}` }));
  const remove = mock.method(storage, 'remove', async () => {});
  const { auth } = await ctx.makeUser('admin');

  const create = ctx.api.post('/api/v1/packages').set(auth);
  for (const [k, v] of Object.entries(pkg)) create.field(k, String(v));
  const created = await create.attach('cover', png, 'a.png');
  assert.equal(created.status, 201);
  assert.equal(created.body.data.price, 1000000);
  assert.equal(created.body.data.coverImage.url, 'https://img.test/1');

  const updated = await ctx.api.put(`/api/v1/packages/${created.body.data._id}`).set(auth).attach('cover', png, 'b.png');
  assert.equal(updated.body.data.coverImage.url, 'https://img.test/2');
  assert.deepEqual(remove.mock.calls.map((c) => c.arguments[0]), ['c1']);
});

test('từ chối file giả ảnh, ảnh quá lớn và báo khi chưa cấu hình kho ảnh', async () => {
  const { auth } = await ctx.makeUser('admin');
  const { _id } = (await ctx.api.post('/api/v1/packages').set(auth).send(pkg)).body.data;
  const put = (buffer) => ctx.api.put(`/api/v1/packages/${_id}`).set(auth).attach('cover', buffer, 'a.png');
  assert.equal((await put(Buffer.from('<script>'))).status, 400);
  assert.equal((await put(Buffer.alloc(10 * 1024 * 1024 + 1))).status, 413);
  assert.equal((await put(png)).status, 503);
});
