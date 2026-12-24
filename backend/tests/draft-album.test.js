const { test, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const storage = require('../src/config/storage');
const ApiError = require('../src/utils/ApiError');
const Booking = require('../src/models/Booking');
const BookingLog = require('../src/models/BookingLog');
const CrewSchedule = require('../src/models/CrewSchedule');
const Notification = require('../src/models/Notification');
const Photo = require('../src/models/Photo');

const ctx = setup();
const HOUR = 60 * 60 * 1000;
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const fake = Buffer.from('<script>');
let admin, customer, shooter, editor, outsider, id, upload, removePrivate;

beforeEach(async () => {
  let n = 0;
  upload = mock.method(storage, 'uploadPrivate', async () => ({
    publicId: `secret-${++n}`, format: 'png', width: 3000, height: 2000, bytes: 10,
  }));
  removePrivate = mock.method(storage, 'removePrivate', async () => {});
  mock.method(storage, 'previewUrl', (_publicId, size) => `https://img.test/${size}`);

  admin = await ctx.makeUser('admin');
  customer = await ctx.makeUser('customer');
  shooter = await ctx.makeUser('staff', { positions: ['photographer'] });
  editor = await ctx.makeUser('staff', { email: 'e@test.vn', positions: ['editor'] });
  outsider = await ctx.makeUser('staff', { email: 'o@test.vn', positions: ['photographer'] });
  const pkg = await ctx.makePackage({ includedPhotos: 2 });
  id = (await ctx.postBooking(customer.auth, pkg.id)).body.data._id;
  const res = await ctx.api.post(`/api/v1/bookings/${id}/confirm`).set(admin.auth).send({
    startAt: '2099-01-15T08:00:00+07:00', endAt: '2099-01-15T10:00:00+07:00', editorId: editor.user.id,
    crew: [{ staffId: shooter.user.id, position: 'photographer' }],
  });
  assert.equal(res.status, 200);
});
afterEach(() => mock.restoreAll());

const setStatus = (status) => Booking.updateOne({ _id: id }, { status });
const post = (action, auth) => ctx.api.post(`/api/v1/bookings/${id}/${action}`).set(auth);
const send = (auth, files) => {
  const req = post('photos', auth);
  for (const [name, buffer] of files) req.attach('photos', buffer, name);
  return req;
};
const many = (count, buffer = png) => Array.from({ length: count }, (_, i) => [`${i + 1}.png`, buffer]);
const list = (auth, query = {}) => ctx.api.get(`/api/v1/bookings/${id}/photos`).query(query).set(auth);
const removePhoto = (photoId, auth) => ctx.api.delete(`/api/v1/photos/${photoId}`).set(auth);
const assertError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.error.code, code);
};

test('T4: chỉ ekip và admin đánh dấu đã chụp, không trước startAt', async () => {
  assertError(await post('mark-shot', shooter.auth), 409, 'SHOOT_NOT_STARTED');
  assertError(await post('mark-shot', admin.auth), 409, 'SHOOT_NOT_STARTED');
  await Booking.updateOne({ _id: id }, { startAt: new Date(Date.now() - HOUR) });
  assert.equal((await post('mark-shot', customer.auth)).status, 403);
  assert.equal((await post('mark-shot', editor.auth)).status, 403);
  assert.equal((await post('mark-shot', outsider.auth)).status, 404);

  const res = await post('mark-shot', shooter.auth);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'shot');
  assert.equal('photoVersion' in res.body.data, false);
  const log = await BookingLog.findOne({ action: 'mark_shot' });
  assert.deepEqual([log.fromStatus, log.toStatus], ['confirmed', 'shot']);
  assertError(await post('mark-shot', admin.auth), 409, 'INVALID_STATUS');
});

test('TC04: người không được phân công không tải ảnh, không gửi album', async () => {
  await setStatus('shot');
  assertError(await send(outsider.auth, many(1)), 404, 'NOT_FOUND');
  assertError(await list(outsider.auth), 404, 'NOT_FOUND');
  assertError(await post('publish-draft', outsider.auth), 404, 'NOT_FOUND');
  assertError(await send(customer.auth, many(1)), 403, 'FORBIDDEN');
  assertError(await post('publish-draft', customer.auth), 403, 'FORBIDDEN');
  assert.equal(upload.mock.callCount(), 0);
  for (const { auth } of [shooter, editor, admin]) {
    assert.equal((await send(auth, many(1))).status, 201);
  }
});

test('lô có file giả ảnh, ảnh quá lớn và ảnh lỗi kho: ảnh còn lại vẫn được lưu', async () => {
  await setStatus('shot');
  upload.mock.mockImplementationOnce(async () => {
    throw new ApiError(502, 'STORAGE_ERROR', 'Lỗi kho');
  }, 1);
  const res = await send(shooter.auth, [
    ['Cô dâu.png', png], ['giả.png', fake], ['to.png', Buffer.concat([png, Buffer.alloc(10 * 1024 * 1024)])],
    ['lỗi kho.png', png], ['cuối.png', png],
  ]);
  assert.equal(res.status, 201);
  const { photos, errors } = res.body.data;
  assert.deepEqual(photos.map((p) => p.fileName), ['Cô dâu.png', 'cuối.png']);
  assert.deepEqual(errors.map((e) => [e.fileName, e.code]), [
    ['giả.png', 'INVALID_IMAGE'], ['to.png', 'FILE_TOO_LARGE'], ['lỗi kho.png', 'STORAGE_ERROR'],
  ]);
  assert.equal(await Photo.countDocuments({ bookingId: id }), 2);
  assert.equal(upload.mock.callCount(), 3);
});

test('tối đa 10 file, cần ít nhất một file, chỉ vài ảnh lên kho cùng lúc', async () => {
  await setStatus('shot');
  assertError(await send(shooter.auth, []), 400, 'VALIDATION_ERROR');
  assertError(await send(shooter.auth, many(11)), 400, 'UPLOAD_ERROR');
  assert.equal(upload.mock.callCount(), 0);

  let active = 0;
  let peak = 0;
  let n = 0;
  upload.mock.mockImplementation(async () => {
    active += 1;
    peak = Math.max(peak, active);
    const order = ++n;
    await new Promise((resolve) => setTimeout(resolve, 20 - order)); // Ảnh sau xong trước.
    active -= 1;
    return { publicId: `p${order}`, format: 'png', width: 1, height: 1, bytes: 1 };
  });
  assert.equal((await send(shooter.auth, many(10))).body.data.photos.length, 10);
  assert.ok(peak <= 3, `có ${peak} ảnh lên kho cùng lúc`);
  const names = (await list(shooter.auth)).body.data.map((p) => p.fileName);
  assert.deepEqual(names, many(10).map(([name]) => name));
});

test('chỉ tải ảnh khi shot, sai trạng thái thì không đẩy lên kho', async () => {
  for (const status of Booking.STATUSES.filter((s) => s !== 'shot')) {
    await setStatus(status);
    assertError(await send(admin.auth, many(1)), 409, 'INVALID_STATUS');
  }
  assert.equal(upload.mock.callCount(), 0);
});

test('lưu bản ghi thất bại hoặc album vừa gửi thì xóa ảnh đã tải lên', async (t) => {
  await setStatus('shot');
  t.mock.method(console, 'error', () => {});
  const create = mock.method(Photo, 'create', async () => { throw new Error('mất kết nối'); });
  const failed = (await send(shooter.auth, many(1))).body.data;
  assert.deepEqual(failed.errors.map((e) => e.code), ['INTERNAL_ERROR']);
  assert.doesNotMatch(JSON.stringify(failed), /mất kết nối/);
  create.mock.restore();

  upload.mock.mockImplementation(async () => {
    await setStatus('selecting');
    return { publicId: 'late', format: 'png', width: 1, height: 1, bytes: 1 };
  });
  const late = (await send(shooter.auth, many(1))).body.data;
  assert.deepEqual(late.errors.map((e) => e.code), ['INVALID_STATUS']);
  assert.deepEqual(removePrivate.mock.calls.map((c) => c.arguments[0]), ['secret-1', 'late']);
  assert.equal(await Photo.countDocuments(), 0);
});

test('gửi lại ảnh cùng photoIds không tạo ảnh trùng, kể cả khi hai lần gửi chạy song song', async () => {
  await setStatus('shot');
  const ids = ['65a000000000000000000001', '65a000000000000000000002'];
  const sendWithIds = (photoIds, files = many(2)) => {
    const req = send(shooter.auth, files);
    for (const photoId of photoIds) req.field('photoIds', photoId);
    return req;
  };
  const saved = (res) => {
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.deepEqual(res.body.data.errors, []);
    return res.body.data.photos.map((p) => p._id);
  };

  const parallel = await Promise.all([sendWithIds(ids), sendWithIds(ids)]);
  for (const res of parallel) assert.deepEqual(saved(res), ids);
  assert.equal(await Photo.countDocuments({ bookingId: id }), 2);
  // File thừa của lần gửi song song phải được dọn khỏi kho.
  assert.equal(upload.mock.callCount() - removePrivate.mock.callCount(), 2);

  const uploads = upload.mock.callCount();
  assert.deepEqual(saved(await sendWithIds(ids)), ids);
  assert.equal(upload.mock.callCount(), uploads);
  assert.deepEqual(saved(await sendWithIds(['65a000000000000000000003'], many(1))), ['65a000000000000000000003']);

  assertError(await sendWithIds([ids[0]]), 400, 'VALIDATION_ERROR');
  assertError(await sendWithIds([ids[0], ids[0]]), 400, 'VALIDATION_ERROR');
  assertError(await sendWithIds(['abc', ids[0]]), 400, 'VALIDATION_ERROR');
  assert.equal(await Photo.countDocuments({ bookingId: id }), 3);
});

test('photoIds trùng với ảnh của đơn khác thì báo lỗi, không trả ảnh của đơn đó', async () => {
  await setStatus('shot');
  const other = (await ctx.postBooking(customer.auth, (await ctx.makePackage()).id)).body.data._id;
  const photoId = '65a000000000000000000009';
  await Photo.create({
    _id: photoId, bookingId: other, fileName: 'khác.png',
    draft: { publicId: 'x', format: 'png', width: 1, height: 1, bytes: 1, uploadedBy: admin.user._id, uploadedAt: new Date() },
  });
  mock.method(console, 'error', () => {});
  const res = await send(shooter.auth, many(1)).field('photoIds', photoId);
  assert.deepEqual([res.body.data.photos, res.body.data.errors.length], [[], 1]);
  assert.equal(await Photo.countDocuments({ bookingId: id }), 0);
});

test('T5: thiếu ảnh thì không gửi được, đủ ảnh thì báo khách', async () => {
  assertError(await post('publish-draft', admin.auth), 409, 'INVALID_STATUS');
  await setStatus('shot');
  await Notification.deleteMany({});
  await send(shooter.auth, many(1));
  const short = await post('publish-draft', shooter.auth);
  assertError(short, 409, 'NOT_ENOUGH_PHOTOS');
  assert.deepEqual(short.body.error.details, { required: 2, uploaded: 1, missing: 1 });
  assert.equal((await Booking.findById(id)).status, 'shot');
  assert.equal(await Notification.countDocuments(), 0);

  await send(shooter.auth, many(1));
  const res = await post('publish-draft', shooter.auth);
  assert.equal(res.body.data.status, 'selecting');
  const sent = await Notification.find();
  assert.deepEqual(sent.map((n) => String(n.userId)), [customer.user.id]);
  assertError(await post('publish-draft', shooter.auth), 409, 'INVALID_STATUS');
});

test('xóa ảnh song song với gửi album: không bao giờ gửi album thiếu ảnh', async () => {
  for (let round = 1; round <= 6; round += 1) {
    await Photo.deleteMany({});
    await setStatus('shot');
    const { photos } = (await send(shooter.auth, many(2))).body.data;
    const results = await Promise.all([removePhoto(photos[0]._id, shooter.auth), post('publish-draft', admin.auth)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], `lần ${round}`);
    const { status } = await Booking.findById(id);
    assert.equal(await Photo.countDocuments(), status === 'selecting' ? 2 : 1);
  }
});

test('khách chỉ thấy album từ selecting, bản chỉnh từ reviewing, không có publicId', async () => {
  await setStatus('shot');
  const uploaded = await send(shooter.auth, many(2));
  const image = (await Photo.findOne()).draft.toObject();
  await Photo.updateMany({}, { final: { ...image, publicId: 'secret-final', version: 1 } });

  for (const status of Booking.STATUSES) {
    await setStatus(status);
    const res = await list(customer.auth);
    const visible = ['selecting', 'editing', 'reviewing', 'approved', 'delivered'].includes(status);
    assert.equal(res.status, visible ? 200 : 404, status);
    if (!visible) continue;
    assert.equal(res.body.data[0].draft.thumbUrl, 'https://img.test/thumb');
    assert.equal(res.body.data[0].draft.largeUrl, 'https://img.test/large');
    const showsFinal = ['reviewing', 'approved', 'delivered'].includes(status);
    assert.equal('final' in res.body.data[0], showsFinal, status);
    assert.doesNotMatch(JSON.stringify(res.body), /publicId|secret/);
  }
  await setStatus('editing');
  const forStaff = await list(editor.auth);
  assert.equal(forStaff.body.data[0].final.version, 1);
  for (const res of [uploaded, forStaff]) assert.doesNotMatch(JSON.stringify(res.body), /publicId|secret/);

  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  assertError(await list(stranger.auth), 404, 'NOT_FOUND');
});

test('danh sách ảnh: mặc định 30 mỗi trang, lọc ảnh đã chọn', async () => {
  await setStatus('shot');
  await send(shooter.auth, many(1));
  const { _id, ...photo } = (await Photo.findOne()).toObject();
  await Photo.insertMany(Array.from({ length: 31 }, (_, i) => ({ ...photo, selected: i < 3 })));
  const first = (await list(shooter.auth)).body;
  assert.equal(first.data.length, 30);
  assert.deepEqual(first.meta, { page: 1, limit: 30, total: 32 });
  assert.equal((await list(shooter.auth, { page: 2 })).body.data.length, 2);
  assert.equal((await list(shooter.auth, { selected: true })).body.meta.total, 3);
  assert.equal((await list(shooter.auth, { selected: false })).body.meta.total, 29);
  assert.equal((await list(shooter.auth, { selected: 'x' })).status, 400);
});

test('xóa ảnh: đúng quyền, chỉ khi shot, xóa cả trên kho; kho lỗi vẫn xóa được', async (t) => {
  await setStatus('shot');
  const [a, b] = (await send(shooter.auth, many(2))).body.data.photos;
  const keys = Object.fromEntries((await Photo.find()).map((p) => [p.id, p.draft.publicId]));
  assertError(await removePhoto(a._id, outsider.auth), 404, 'NOT_FOUND');
  assertError(await removePhoto(a._id, customer.auth), 403, 'FORBIDDEN');
  await setStatus('selecting');
  assertError(await removePhoto(a._id, admin.auth), 409, 'INVALID_STATUS');
  assert.equal(removePrivate.mock.callCount(), 0);

  await setStatus('shot');
  assert.equal((await removePhoto(a._id, shooter.auth)).status, 200);
  assert.deepEqual(removePrivate.mock.calls.map((c) => c.arguments[0]), [keys[a._id]]);
  assertError(await removePhoto(a._id, shooter.auth), 404, 'NOT_FOUND');

  t.mock.method(console, 'warn', () => {});
  removePrivate.mock.mockImplementation(async () => { throw new Error('kho lỗi'); });
  assert.equal((await removePhoto(b._id, admin.auth)).status, 200);
  assert.equal(await Photo.countDocuments(), 0);
});

test('nhân viên bị gỡ khỏi ekip mất quyền với ảnh', async () => {
  await setStatus('shot');
  const [photo] = (await send(shooter.auth, many(1))).body.data.photos;
  await CrewSchedule.deleteMany({ bookingId: id });
  assertError(await list(shooter.auth), 404, 'NOT_FOUND');
  assertError(await removePhoto(photo._id, shooter.auth), 404, 'NOT_FOUND');
});

// Tạo URL chỉ ký tại chỗ, không gọi mạng.
test('URL xem trước có chữ ký, dấu mờ, cỡ giới hạn; URL tải hết hạn sau 5 phút', (t) => {
  mock.restoreAll();
  process.env.CLOUDINARY_URL = 'cloudinary://key:bi-mat@demo';
  t.after(() => { process.env.CLOUDINARY_URL = ''; });
  const thumb = storage.previewUrl('x/y', 'thumb');
  const large = storage.previewUrl('x/y', 'large');
  for (const [url, max] of [[thumb, 400], [large, 1600]]) {
    assert.match(url, /^https:\/\/res\.cloudinary\.com\/demo\/image\/authenticated\/s--[\w-]{8}--\//);
    assert.match(url, new RegExp(`c_limit,h_${max},w_${max}/`));
    assert.match(url, /l_text:.*PHOTO%20STUDIO/);
  }
  assert.throws(() => storage.previewUrl('x/y', 'full'));

  const url = new URL(storage.downloadUrl({ publicId: 'x/y', format: 'png' }));
  const left = Number(url.searchParams.get('expires_at')) - Date.now() / 1000;
  assert.ok(left > 290 && left <= 300, `còn ${left} giây`);
  assert.equal(url.searchParams.get('type'), 'authenticated');
  assert.ok(url.searchParams.get('signature'));
  assert.doesNotMatch(url.href, /bi-mat/);
});
