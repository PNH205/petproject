const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup, PASSWORD } = require('./helper');
const storage = require('../src/config/storage');

const ctx = setup();
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
afterEach(() => mock.restoreAll());

// Kho ảnh giả ghi nhớ các file đang có, để kiểm tra không còn file thừa khi xong đơn.
function fakeStorage() {
  const files = new Set();
  let n = 0;
  mock.method(storage, 'uploadPrivate', async () => {
    const publicId = `file-${++n}`;
    files.add(publicId);
    return { publicId, format: 'png', width: 3000, height: 2000, bytes: 10 };
  });
  mock.method(storage, 'removePrivate', async (publicId) => { files.delete(publicId); });
  mock.method(storage, 'previewUrl', (publicId, size) => `https://img.test/${size}/${publicId}`);
  mock.method(storage, 'downloadUrl', ({ publicId }) => `https://download.test/${publicId}`);
  return files;
}

test('TC01: đi trọn luồng từ gửi yêu cầu đến bàn giao, chỉ dùng API', async () => {
  const files = fakeStorage();
  Object.assign(process.env, { BANK_ID: 'vietinbank', BANK_ACCOUNT_NO: '113366668888', BANK_ACCOUNT_NAME: 'STUDIO' });

  const call = async (method, path, auth, body, status = 200) => {
    const res = await ctx.api[method](`/api/v1${path}`).set(auth ?? {}).send(body);
    assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(res.body)}`);
    return res.body.data ?? res.body.error;
  };
  const login = async (email) => {
    const { token } = await call('post', '/auth/login', null, { email, password: PASSWORD });
    return { Authorization: `Bearer ${token}` };
  };

  // Tài khoản và gói chụp. Admin đầu tiên không tạo được qua API.
  const admin = (await ctx.makeUser('admin')).auth;
  const account = (name) => ({ fullName: name, email: `${name}@test.vn`, phone: '0911111111', password: PASSWORD });
  const shooterId = (await call('post', '/users', admin, { ...account('shooter'), positions: ['photographer'] }, 201))._id;
  const editorId = (await call('post', '/users', admin, { ...account('editor'), positions: ['editor'] }, 201))._id;
  await call('post', '/auth/register', null, account('customer'), 201);
  const [shooter, editor, customer] = [await login('shooter@test.vn'), await login('editor@test.vn'), await login('customer@test.vn')];
  const pkg = await call('post', '/packages', admin, {
    name: 'Chân dung', description: 'Mô tả', category: 'portrait', price: 1000000,
    durationMinutes: 60, includedPhotos: 2, extraPhotoPrice: 50000, maxRevisions: 1,
  }, 201);

  // Đặt lịch, duyệt, đặt cọc.
  const { _id: id, status } = await call('post', '/bookings', customer, {
    packageId: pkg._id, preferredDate: '2099-01-15', preferredSlot: 'morning', locationType: 'studio', peopleCount: 1,
  }, 201);
  assert.equal(status, 'pending');
  const booking = `/bookings/${id}`;
  const startAt = Date.now() + 2000; // Giờ chụp phải ở tương lai khi duyệt, rồi chờ đến giờ để đánh dấu đã chụp.
  await call('post', `${booking}/confirm`, admin, {
    startAt: new Date(startAt).toISOString(), endAt: new Date(startAt + 3600000).toISOString(),
    crew: [{ staffId: shooterId, position: 'photographer' }], editorId,
  });
  const pay = async (type, amount) => {
    const qr = await call('get', `${booking}/payment-qr`, customer);
    assert.deepEqual([qr.type, qr.amount], [type, amount]);
    return call('post', `${booking}/payments/claim`, customer, {}, 201);
  };
  const deposit = await pay('deposit', 300000);
  await call('post', `/payments/${deposit._id}/confirm`, admin);

  // Chụp và gửi album nháp.
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, startAt - Date.now()) + 50));
  await call('post', `${booking}/mark-shot`, shooter);
  const upload = ctx.api.post(`/api/v1${booking}/photos`).set(shooter);
  for (const name of ['1.png', '2.png', '3.png', '4.png']) upload.attach('photos', png, name);
  assert.equal((await upload).body.data.photos.length, 4);
  await call('get', `${booking}/photos`, customer, undefined, 404);
  await call('post', `${booking}/publish-draft`, shooter);

  // Khách chọn ba ảnh trong gói hai ảnh.
  const chosen = (await call('get', `${booking}/photos`, customer)).slice(0, 3);
  for (const photo of chosen) {
    await call('put', `/photos/${photo._id}/selection`, customer, { selected: true, note: `Chỉnh ${photo.fileName}` });
  }
  const submitted = await call('post', `${booking}/submit-selection`, customer);
  assert.deepEqual([submitted.extraPhotoCount, submitted.totalAmount], [1, 1050000]);

  // Người chỉnh ảnh tải bản gốc, nộp bản chỉnh.
  const work = await call('get', `${booking}/photos?selected=true`, editor);
  assert.deepEqual(work.map((p) => p.selectionNote), ['Chỉnh 1.png', 'Chỉnh 2.png', 'Chỉnh 3.png']);
  const putFinal = async (photo) => {
    assert.match((await call('get', `/photos/${photo._id}/download?type=draft`, editor)).url, /^https:\/\/download/);
    const res = await ctx.api.put(`/api/v1/photos/${photo._id}/final`).set(editor).attach('photo', png, 'x.png');
    assert.equal(res.status, 200, JSON.stringify(res.body));
  };
  for (const photo of work) await putFinal(photo);
  await call('post', `${booking}/publish-final`, editor);

  // Một lượt sửa, rồi khách xác nhận.
  await call('put', `/photos/${chosen[1]._id}/revision`, customer, { requested: true, note: 'Sáng hơn' });
  assert.equal((await call('post', `${booking}/request-revision`, customer)).review.remainingRevisions, 0);
  await putFinal(chosen[1]);
  await call('post', `${booking}/publish-final`, editor);
  const reviewed = await call('get', `${booking}/photos?selected=true`, customer);
  assert.deepEqual(reviewed.map((p) => p.final.version), [1, 2, 1]);
  await call('post', `${booking}/approve`, customer);

  // Trả phần còn lại, đối soát, bàn giao.
  const balance = await pay('payment', 750000);
  assert.equal((await call('post', `${booking}/deliver`, admin, {}, 409)).code, 'NOT_FULLY_PAID');
  await call('get', `/photos/${chosen[0]._id}/download?type=final`, customer, undefined, 403);
  await call('post', `/payments/${balance._id}/confirm`, admin);
  const done = await call('post', `${booking}/deliver`, admin);
  assert.equal(done.status, 'delivered');
  assert.deepEqual([done.payment.paid, done.payment.remaining, done.payment.due], [1050000, 0, null]);
  for (const photo of chosen) {
    assert.match((await call('get', `/photos/${photo._id}/download?type=final`, customer)).url, /^https:\/\/download/);
  }
  assert.equal(files.size, 7); // Bốn bản nháp, ba bản chỉnh; bản chỉnh cũ đã bị xóa.

  const logs = await call('get', `${booking}/logs`, admin);
  assert.deepEqual(logs.map((l) => [l.action, l.actor.fullName, l.toStatus]), [
    ['create', 'customer', 'pending'],
    ['confirm', 'Test admin', 'confirmed'],
    ['payment_claim', 'customer', null],
    ['payment_confirm', 'Test admin', null],
    ['mark_shot', 'shooter', 'shot'],
    ['publish_draft', 'shooter', 'selecting'],
    ['submit_selection', 'customer', 'editing'],
    ['publish_final', 'editor', 'reviewing'],
    ['request_revision', 'customer', 'editing'],
    ['publish_final', 'editor', 'reviewing'],
    ['approve', 'customer', 'approved'],
    ['payment_claim', 'customer', null],
    ['payment_confirm', 'Test admin', null],
    ['deliver', 'Test admin', 'delivered'],
  ]);
});
