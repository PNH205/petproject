const { test, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { setup } = require('./helper');
const storage = require('../src/config/storage');
const Booking = require('../src/models/Booking');
const BookingLog = require('../src/models/BookingLog');
const Notification = require('../src/models/Notification');
const Package = require('../src/models/Package');
const Photo = require('../src/models/Photo');

const ctx = setup();
const PRICE = 1000000;
let admin, customer, editor, pkg, id;

beforeEach(async () => {
  mock.method(storage, 'previewUrl', (_publicId, size) => `https://img.test/${size}`);
  admin = await ctx.makeUser('admin');
  customer = await ctx.makeUser('customer');
  editor = await ctx.makeUser('staff', { positions: ['editor'] });
  pkg = await ctx.makePackage({ price: PRICE, includedPhotos: 20, extraPhotoPrice: 50000 });
  id = (await ctx.postBooking(customer.auth, pkg.id)).body.data._id;
  await Booking.updateOne({ _id: id }, { status: 'selecting', editorId: editor.user._id });
  await Notification.deleteMany({});
});
afterEach(() => mock.restoreAll());

const image = () => ({
  publicId: 'secret', format: 'png', width: 1, height: 1, bytes: 1, uploadedBy: editor.user._id, uploadedAt: new Date(),
});
// Tạo thẳng trong DB: `selected` ảnh đầu đã được chọn.
const addPhotos = (count, selected = 0) => Photo.insertMany(
  Array.from({ length: count }, (_, i) => ({ bookingId: id, fileName: `${i}.png`, draft: image(), selected: i < selected }))
);
const select = (photo, body, auth = customer.auth) =>
  ctx.api.put(`/api/v1/photos/${photo.id}/selection`).set(auth).send(body);
const submit = (auth = customer.auth, body = {}) =>
  ctx.api.post(`/api/v1/bookings/${id}/submit-selection`).set(auth).send(body);
const reopen = (auth = admin.auth, body = { reason: 'Khách muốn đổi ảnh' }) =>
  ctx.api.post(`/api/v1/bookings/${id}/reopen-selection`).set(auth).send(body);
const detail = async (auth = customer.auth) => (await ctx.api.get(`/api/v1/bookings/${id}`).set(auth)).body.data;
const assertError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.error.code, code);
};

test('chọn ảnh: lưu ghi chú, giữ ghi chú khi không gửi, bỏ chọn thì xóa', async () => {
  const [photo] = await addPhotos(1);
  const res = await select(photo, { selected: true, note: ' Làm sáng da ' });
  assert.equal(res.status, 200);
  assert.deepEqual([res.body.data.selected, res.body.data.selectionNote], [true, 'Làm sáng da']);
  assert.doesNotMatch(JSON.stringify(res.body), /publicId|secret|final/);

  assert.equal((await select(photo, { selected: true })).body.data.selectionNote, 'Làm sáng da');
  assert.equal((await select(photo, { selected: true, note: '' })).body.data.selectionNote, '');
  await select(photo, { selected: true, note: 'Xóa mụn' });
  const off = (await select(photo, { selected: false, note: 'bỏ qua' })).body.data;
  assert.deepEqual([off.selected, off.selectionNote], [false, '']);

  for (const body of [{}, { selected: 'true' }, { selected: true, note: 'x'.repeat(501) }]) {
    assertError(await select(photo, body), 400, 'VALIDATION_ERROR');
  }
});

test('chỉ chủ đơn được chọn và gửi, chỉ admin mở lại', async () => {
  const [photo] = await addPhotos(1, 1);
  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  assertError(await select(photo, { selected: false }, stranger.auth), 404, 'NOT_FOUND');
  assertError(await submit(stranger.auth), 404, 'NOT_FOUND');
  for (const { auth } of [admin, editor]) {
    assertError(await select(photo, { selected: false }, auth), 403, 'FORBIDDEN');
    assertError(await submit(auth), 403, 'FORBIDDEN');
  }
  assertError(await select({ id: String(new mongoose.Types.ObjectId()) }, { selected: true }), 404, 'NOT_FOUND');
  assert.equal((await Photo.findById(photo.id)).selected, true);

  assert.equal((await submit()).status, 200);
  assertError(await reopen(customer.auth), 403, 'FORBIDDEN');
  assertError(await reopen(editor.auth), 403, 'FORBIDDEN');
});

test('TC07: 22 ảnh trong gói 20 tính phí 100.000đ, bỏ qua số liệu từ client', async () => {
  const photos = await addPhotos(25, 21);
  await Package.updateOne({ _id: pkg._id }, { price: 1, includedPhotos: 1, extraPhotoPrice: 1 }); // BR-01
  await select(photos[21], { selected: true });

  const before = await detail();
  assert.deepEqual(before.selection, { selectedCount: 22, includedPhotos: 20, extraPhotoCount: 2, extraAmount: 100000 });
  assert.equal(before.totalAmount, PRICE);
  assert.equal(before.customer.fullName, 'Test customer');

  const res = await submit(customer.auth, { extraPhotoCount: 0, totalAmount: 1, status: 'delivered' });
  assert.equal(res.status, 200);
  const { data } = res.body;
  assert.deepEqual([data.status, data.extraPhotoCount, data.totalAmount], ['editing', 2, PRICE + 100000]);
  assert.ok(data.selectionSubmittedAt);
  assert.equal(data.selection.extraAmount, 100000);
  const log = await BookingLog.findOne({ action: 'submit_selection' });
  assert.deepEqual([log.fromStatus, log.toStatus], ['selecting', 'editing']);
  assert.deepEqual((await Notification.find()).map((n) => String(n.userId)), [editor.user.id]);
});

test('chọn ít hơn hoặc bằng gói: không phí, không giảm giá', async () => {
  const photos = await addPhotos(20, 3);
  assert.equal((await submit()).body.data.totalAmount, PRICE);
  await reopen();
  await Photo.updateMany({ _id: { $in: photos.map((p) => p._id) } }, { selected: true });
  const { data } = (await submit()).body;
  assert.deepEqual([data.extraPhotoCount, data.totalAmount], [0, PRICE]);
});

test('không chọn ảnh nào thì không gửi được, đơn giữ nguyên', async () => {
  await addPhotos(3);
  assertError(await submit(), 409, 'NO_PHOTOS_SELECTED');
  const booking = await Booking.findById(id);
  assert.deepEqual([booking.status, booking.selectionSubmittedAt], ['selecting', null]);
  assert.equal(await Notification.countDocuments(), 0);
  assert.equal(await BookingLog.countDocuments({ action: 'submit_selection' }), 0);
});

test('TC09: đổi lựa chọn hoặc gửi khi không ở selecting trả 409', async () => {
  const [photo] = await addPhotos(1, 1);
  for (const status of Booking.STATUSES.filter((s) => s !== 'selecting')) {
    await Booking.updateOne({ _id: id }, { status });
    assertError(await select(photo, { selected: false }), 409, 'INVALID_STATUS');
    assertError(await submit(), 409, 'INVALID_STATUS');
  }
  assert.equal((await Photo.findById(photo.id)).selected, true);
});

test('gửi hai lần đồng thời: chỉ một lần thành công', async () => {
  await addPhotos(22, 22);
  for (let round = 1; round <= 5; round += 1) {
    await Booking.updateOne({ _id: id }, { status: 'selecting' });
    const results = await Promise.all([submit(), submit()]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], `lần ${round}`);
    assert.equal(await BookingLog.countDocuments({ action: 'submit_selection' }), round);
    assert.equal(await Notification.countDocuments(), round);
  }
});

test('chọn ảnh song song với gửi danh sách: phí luôn khớp số ảnh đã chọn', async () => {
  const photos = await addPhotos(22, 20);
  for (let round = 1; round <= 6; round += 1) {
    await Photo.updateMany({ _id: { $in: [photos[20]._id, photos[21]._id] } }, { selected: false });
    await Booking.updateOne({ _id: id }, { status: 'selecting' });
    const [first, second, sent] = await Promise.all([
      select(photos[20], { selected: true }), select(photos[21], { selected: true }), submit(),
    ]);
    assert.equal(sent.status, 200);
    const saved = [first, second].filter((r) => r.status === 200).length;
    for (const r of [first, second]) if (r.status !== 200) assertError(r, 409, 'INVALID_STATUS');
    const booking = await Booking.findById(id);
    assert.equal(await Photo.countDocuments({ selected: true }), 20 + saved);
    assert.deepEqual([booking.extraPhotoCount, booking.totalAmount], [saved, PRICE + saved * 50000], `lần ${round}`);
  }
});

test('T7: mở lại đưa tiền về giá gói, giữ ảnh đã chọn, báo khách và người chỉnh ảnh', async () => {
  const photos = await addPhotos(22, 22);
  await select(photos[0], { selected: true, note: 'Giữ lại' });
  assertError(await reopen(), 409, 'INVALID_STATUS');
  await submit();
  await Notification.deleteMany({});
  assertError(await reopen(admin.auth, {}), 400, 'VALIDATION_ERROR');

  const { data } = (await reopen()).body;
  assert.deepEqual(
    [data.status, data.extraPhotoCount, data.totalAmount, data.selectionSubmittedAt], ['selecting', 0, PRICE, null]
  );
  assert.equal(data.selection.selectedCount, 22);
  assert.equal((await Photo.findById(photos[0].id)).selectionNote, 'Giữ lại');
  assert.equal((await BookingLog.findOne({ action: 'reopen_selection' })).note, 'Khách muốn đổi ảnh');
  assert.deepEqual(
    (await Notification.find()).map((n) => String(n.userId)).sort(), [customer.user.id, editor.user.id].sort()
  );
  assert.equal((await select(photos[1], { selected: false })).status, 200);
  assert.equal((await submit()).body.data.totalAmount, PRICE + 50000);
});

test('T7: đã có ảnh được chỉnh thì không mở lại, phí giữ nguyên', async () => {
  const [photo] = await addPhotos(22, 22);
  await submit();
  await Photo.updateOne({ _id: photo._id }, { final: { ...image(), version: 1 } });
  assertError(await reopen(), 409, 'FINAL_PHOTOS_EXIST');
  const booking = await Booking.findById(id);
  assert.deepEqual([booking.status, booking.totalAmount], ['editing', PRICE + 100000]);
});
