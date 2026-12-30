const { test, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const storage = require('../src/config/storage');
const Booking = require('../src/models/Booking');
const BookingLog = require('../src/models/BookingLog');
const CrewSchedule = require('../src/models/CrewSchedule');
const Notification = require('../src/models/Notification');
const Photo = require('../src/models/Photo');

const ctx = setup();
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
let admin, customer, editor, shooter, id, photos, extra, upload, removePrivate;

beforeEach(async () => {
  let n = 0;
  upload = mock.method(storage, 'uploadPrivate', async () => ({
    publicId: `secret-final-${++n}`, format: 'png', width: 3000, height: 2000, bytes: 10,
  }));
  removePrivate = mock.method(storage, 'removePrivate', async () => {});
  mock.method(storage, 'previewUrl', (_publicId, size) => `https://img.test/${size}`);
  mock.method(storage, 'downloadUrl', ({ publicId }) => `https://download.test/${publicId}`);

  admin = await ctx.makeUser('admin');
  customer = await ctx.makeUser('customer');
  editor = await ctx.makeUser('staff', { positions: ['editor'] });
  shooter = await ctx.makeUser('staff', { email: 's@test.vn', positions: ['photographer'] });
  await makeBooking();
});
afterEach(() => mock.restoreAll());

// Đơn đang `editing`: hai ảnh được chọn, một ảnh không chọn.
async function makeBooking(maxRevisions = 1) {
  const pkg = await ctx.makePackage({ maxRevisions });
  id = (await ctx.postBooking(customer.auth, pkg.id)).body.data._id;
  await Booking.updateOne({ _id: id }, { status: 'editing', editorId: editor.user._id });
  await CrewSchedule.create({
    staffId: shooter.user._id, type: 'shoot', bookingId: id, position: 'photographer',
    startAt: new Date('2099-01-15T01:00:00Z'), endAt: new Date('2099-01-15T03:00:00Z'),
  });
  [...photos] = await Photo.insertMany(['a.png', 'b.png', 'c.png'].map((fileName, i) => ({
    bookingId: id, fileName, selected: i < 2,
    draft: {
      publicId: `secret-draft-${i}`, format: 'png', width: 1, height: 1, bytes: 1,
      uploadedBy: shooter.user._id, uploadedAt: new Date(),
    },
  })));
  extra = photos.pop();
  await Notification.deleteMany({});
}

const setStatus = (status) => Booking.updateOne({ _id: id }, { status });
const post = (action, auth) => ctx.api.post(`/api/v1/bookings/${id}/${action}`).set(auth);
const putFinal = (photo, auth = editor.auth, buffer = png) =>
  ctx.api.put(`/api/v1/photos/${photo.id}/final`).set(auth).attach('photo', buffer, 'x.png');
const mark = (photo, body = { requested: true, note: 'Sáng hơn' }, auth = customer.auth) =>
  ctx.api.put(`/api/v1/photos/${photo.id}/revision`).set(auth).send(body);
const download = (photo, type, auth) =>
  ctx.api.get(`/api/v1/photos/${photo.id}/download`).query(type ? { type } : {}).set(auth);
const detail = async () => (await ctx.api.get(`/api/v1/bookings/${id}`).set(customer.auth)).body.data;
const album = async (auth) => (await ctx.api.get(`/api/v1/bookings/${id}/photos`).set(auth)).body.data;
const toReviewing = async () => {
  for (const photo of photos) assert.equal((await putFinal(photo)).status, 200);
  assert.equal((await post('publish-final', editor.auth)).status, 200);
};
const removed = () => removePrivate.mock.calls.map((c) => c.arguments[0]);
const notified = async () => (await Notification.find()).map((n) => String(n.userId));
const assertError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.error.code, code);
};

test('nộp bản chỉnh: chỉ người chỉnh ảnh và admin, thợ chụp nhận 403', async () => {
  const outsider = await ctx.makeUser('staff', { email: 'o@test.vn', positions: ['editor'] });
  assertError(await putFinal(photos[0], shooter.auth), 403, 'FORBIDDEN');
  assertError(await putFinal(photos[0], customer.auth), 403, 'FORBIDDEN');
  assertError(await putFinal(photos[0], outsider.auth), 404, 'NOT_FOUND');
  assertError(await post('publish-final', shooter.auth), 403, 'FORBIDDEN');
  assertError(await post('publish-final', customer.auth), 403, 'FORBIDDEN');
  assertError(await post('publish-final', outsider.auth), 404, 'NOT_FOUND');
  assert.equal(upload.mock.callCount(), 0);

  const res = await putFinal(photos[0]);
  assert.equal(res.body.data.final.version, 1);
  assert.doesNotMatch(JSON.stringify(res.body), /publicId|secret/);
  assert.equal((await putFinal(photos[1], admin.auth)).status, 200);
});

test('nộp lại: tăng version, xóa file cũ sau khi lưu', async () => {
  await putFinal(photos[0]);
  assert.deepEqual(removed(), []);
  removePrivate.mock.mockImplementation(async () => {
    assert.equal((await Photo.findById(photos[0].id)).final.publicId, 'secret-final-2');
  });
  assert.equal((await putFinal(photos[0])).body.data.final.version, 2);
  assert.deepEqual(removed(), ['secret-final-1']);
});

test('không nhận bản chỉnh sai trạng thái, ảnh không chọn, file giả hoặc thiếu file', async () => {
  assertError(await putFinal(extra), 409, 'PHOTO_NOT_SELECTED');
  assertError(await putFinal(photos[0], editor.auth, Buffer.from('<script>')), 400, 'INVALID_IMAGE');
  assertError(await ctx.api.put(`/api/v1/photos/${photos[0].id}/final`).set(editor.auth), 400, 'VALIDATION_ERROR');
  for (const status of Booking.STATUSES.filter((s) => s !== 'editing')) {
    await setStatus(status);
    assertError(await putFinal(photos[0]), 409, 'INVALID_STATUS');
    assertError(await post('publish-final', editor.auth), 409, 'INVALID_STATUS');
  }
  assert.equal(upload.mock.callCount(), 0);
});

test('đơn đổi trạng thái hoặc đổi người chỉnh ảnh khi đang tải lên: xóa file vừa tải, giữ bản cũ', async () => {
  await putFinal(photos[0]);
  const during = (change, publicId) => upload.mock.mockImplementation(async () => {
    await Booking.updateOne({ _id: id }, change);
    return { publicId, format: 'png', width: 1, height: 1, bytes: 1 };
  });
  during({ status: 'reviewing' }, 'late-1');
  assertError(await putFinal(photos[0]), 409, 'INVALID_STATUS');
  await setStatus('editing');
  during({ editorId: admin.user._id }, 'late-2');
  assertError(await putFinal(photos[0]), 403, 'FORBIDDEN');
  assert.deepEqual(removed(), ['late-1', 'late-2']);
  assert.equal((await Photo.findById(photos[0].id)).final.publicId, 'secret-final-1');
});

test('TC10: gửi album khi thiếu ảnh trả danh sách ảnh thiếu', async () => {
  await putFinal(photos[0]);
  assert.deepEqual((await detail()).review, { editedCount: 1, remainingRevisions: 1 });
  const res = await post('publish-final', editor.auth);
  assertError(res, 409, 'PHOTOS_NOT_READY');
  assert.deepEqual(res.body.error.details, [{ photoId: photos[1].id, fileName: 'b.png' }]);
  assert.equal((await Booking.findById(id)).status, 'editing');
  assert.deepEqual(await notified(), []);

  await putFinal(photos[1]);
  const sent = await post('publish-final', editor.auth);
  assert.equal(sent.body.data.status, 'reviewing');
  assert.equal(sent.body.data.review.editedCount, 2);
  assert.deepEqual(await notified(), [customer.user.id]);
});

test('đánh dấu cần sửa: chủ đơn, khi reviewing, bắt buộc ghi chú', async () => {
  assertError(await mark(photos[0]), 409, 'INVALID_STATUS');
  await toReviewing();
  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  assertError(await mark(photos[0], undefined, stranger.auth), 404, 'NOT_FOUND');
  assertError(await mark(photos[0], undefined, editor.auth), 403, 'FORBIDDEN');
  for (const body of [{ requested: true }, { requested: true, note: '  ' }, { note: 'x' }]) {
    assertError(await mark(photos[0], body), 400, 'VALIDATION_ERROR');
  }
  assertError(await mark(extra), 409, 'PHOTO_NOT_SELECTED');

  const on = (await mark(photos[0])).body.data;
  assert.deepEqual(on.revision, { requested: true, note: 'Sáng hơn' });
  assert.equal(on.final.version, 1);
  assert.deepEqual((await mark(photos[0], { requested: false })).body.data.revision, { requested: false, note: '' });
});

test('vòng sửa: gửi yêu cầu, sửa xong gửi lại được, hết lượt trả 409 (TC11)', async () => {
  await toReviewing();
  assertError(await post('request-revision', customer.auth), 409, 'NO_PHOTOS_FLAGGED');
  assert.equal((await Booking.findById(id)).revisionCount, 0);
  await mark(photos[0]);
  assertError(await post('approve', customer.auth), 409, 'PHOTOS_FLAGGED');
  assert.equal((await Booking.findById(id)).approvedAt, null);
  assertError(await post('request-revision', admin.auth), 403, 'FORBIDDEN');

  await Notification.deleteMany({});
  const { data } = (await post('request-revision', customer.auth)).body;
  assert.deepEqual([data.status, data.revisionCount], ['editing', 1]);
  assert.deepEqual(data.review, { editedCount: 1, remainingRevisions: 0 });
  assert.deepEqual(await notified(), [editor.user.id]);
  assert.equal((await BookingLog.findOne({ action: 'request_revision' })).note, 'Lượt sửa 1/1');

  // Khách không thấy bản chỉnh trong lượt sửa.
  for (const photo of await album(customer.auth)) assert.equal('final' in photo, false);
  const res = await post('publish-final', editor.auth);
  assertError(res, 409, 'PHOTOS_NOT_READY');
  assert.deepEqual(res.body.error.details.map((d) => d.fileName), ['a.png']);

  const fixed = (await putFinal(photos[0])).body.data;
  assert.deepEqual([fixed.final.version, fixed.revision], [2, { requested: false, note: '' }]);
  assert.equal((await post('publish-final', editor.auth)).status, 200);
  assert.equal((await album(customer.auth))[0].final.version, 2);

  assertError(await mark(photos[0]), 409, 'NO_REVISIONS_LEFT');
  await Photo.updateOne({ _id: photos[0]._id }, { revision: { requested: true, note: 'x' } });
  assertError(await post('request-revision', customer.auth), 409, 'NO_REVISIONS_LEFT');
  assert.equal((await mark(photos[0], { requested: false })).status, 200);
  assert.equal((await post('approve', customer.auth)).status, 200);
});

test('gói không có lượt sửa: không đánh dấu, không yêu cầu sửa được, vẫn xác nhận được', async () => {
  await makeBooking(0);
  await toReviewing();
  assert.equal((await detail()).review.remainingRevisions, 0);
  assertError(await mark(photos[0]), 409, 'NO_REVISIONS_LEFT');
  assertError(await post('request-revision', customer.auth), 409, 'NO_REVISIONS_LEFT');
  assert.equal((await post('approve', customer.auth)).status, 200);
});

test('gửi yêu cầu sửa hai lần đồng thời chỉ dùng một lượt', async () => {
  await makeBooking(5);
  await toReviewing();
  await mark(photos[0]);
  for (let round = 1; round <= 4; round += 1) {
    await setStatus('reviewing');
    const results = await Promise.all([1, 2].map(() => post('request-revision', customer.auth)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], `lần ${round}`);
    assert.equal((await Booking.findById(id)).revisionCount, round);
  }
});

test('đánh dấu song song với xác nhận: không bao giờ xác nhận album còn ảnh đánh dấu', async () => {
  await toReviewing();
  for (let round = 1; round <= 6; round += 1) {
    await setStatus('reviewing');
    await Photo.updateMany({}, { revision: { requested: false, note: '' } });
    const results = await Promise.all([mark(photos[0]), post('approve', customer.auth)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], `lần ${round}`);
    const flagged = await Photo.countDocuments({ 'revision.requested': true });
    assert.equal((await Booking.findById(id)).status, flagged ? 'reviewing' : 'approved');
  }
});

test('T10: xác nhận album lưu thời điểm, báo admin, chỉ chủ đơn', async () => {
  assertError(await post('approve', customer.auth), 409, 'INVALID_STATUS');
  await toReviewing();
  await Notification.deleteMany({});
  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  assertError(await post('approve', stranger.auth), 404, 'NOT_FOUND');
  assertError(await post('approve', admin.auth), 403, 'FORBIDDEN');
  const { data } = (await post('approve', customer.auth)).body;
  assert.equal(data.status, 'approved');
  assert.ok(data.approvedAt);
  assert.deepEqual(await notified(), [admin.user.id]);
  assertError(await post('approve', customer.auth), 409, 'INVALID_STATUS');
});

test('TC13: khách chỉ tải được bản hoàn thiện sau khi bàn giao', async () => {
  await toReviewing();
  for (const status of Booking.STATUSES.filter((s) => s !== 'delivered')) {
    await setStatus(status);
    assertError(await download(photos[0], 'final', customer.auth), 403, 'FORBIDDEN');
    assertError(await download(photos[0], 'draft', customer.auth), 403, 'FORBIDDEN');
  }
  await setStatus('delivered');
  const res = await download(photos[0], 'final', customer.auth);
  assert.deepEqual(res.body.data, { url: 'https://download.test/secret-final-1', format: 'png' });
  assertError(await download(photos[0], 'draft', customer.auth), 403, 'FORBIDDEN');
  assertError(await download(extra, 'final', customer.auth), 404, 'NOT_FOUND');
  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  assertError(await download(photos[0], 'final', stranger.auth), 404, 'NOT_FOUND');
});

test('người chỉnh ảnh và admin tải được bản nháp gốc, thợ chụp thì không', async () => {
  for (const { auth } of [editor, admin]) {
    assert.equal((await download(photos[0], 'draft', auth)).body.data.url, 'https://download.test/secret-draft-0');
  }
  assertError(await download(photos[0], 'draft', shooter.auth), 403, 'FORBIDDEN');
  assertError(await download(photos[0], 'final', editor.auth), 404, 'NOT_FOUND');
  assertError(await download(photos[0], undefined, editor.auth), 400, 'VALIDATION_ERROR');
  assertError(await download(photos[0], 'full', editor.auth), 400, 'VALIDATION_ERROR');
});
