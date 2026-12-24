const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const Booking = require('../src/models/Booking');
const BookingLog = require('../src/models/BookingLog');
const Notification = require('../src/models/Notification');
const bookingCode = require('../src/utils/bookingCode');
const { transition } = require('../src/services/bookingService');
const { toVnDate } = require('../src/utils/time');

const ctx = setup();
const url = (id, suffix = '') => `/api/v1/bookings/${id}${suffix}`;
const other = { email: 'other@test.vn', fullName: 'Trần Thị B', phone: '0987654321' };

test('khách tạo đơn: chép gói, ghi nhật ký, báo admin đang hoạt động', async () => {
  const admin = await ctx.makeUser('admin');
  await ctx.makeUser('admin', { email: 'admin2@test.vn' }).then(({ user }) => user.set({ isActive: false }).save());
  const { user, auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();

  const res = await ctx.postBooking(auth, pkg.id, { status: 'delivered', totalAmount: 1, customerId: admin.user.id });
  assert.equal(res.status, 201);
  const booking = res.body.data;
  assert.match(booking.code, /^PS-[2-9A-HJ-NP-Z]{6}$/);
  assert.equal(booking.status, 'pending');
  assert.equal(booking.totalAmount, 1000000);
  assert.equal(booking.customerId, user.id);
  assert.deepEqual(booking.packageSnapshot, {
    name: 'Chân dung', price: 1000000, durationMinutes: 60, includedPhotos: 10, extraPhotoPrice: 50000, maxRevisions: 1,
  });

  const logs = (await ctx.api.get(url(booking._id, '/logs')).set(auth)).body.data;
  assert.equal(logs.length, 1);
  assert.equal(logs[0].action, 'create');
  assert.equal(logs[0].toStatus, 'pending');
  assert.equal(logs[0].actor.fullName, user.fullName);

  const notifications = await Notification.find();
  assert.deepEqual(notifications.map((n) => String(n.userId)), [admin.user.id]);
  assert.equal(String(notifications[0].bookingId), booking._id);
});

test('chỉ khách tạo và sửa được đơn', async () => {
  const pkg = await ctx.makePackage();
  const customer = await ctx.makeUser('customer');
  const { _id } = (await ctx.postBooking(customer.auth, pkg.id)).body.data;
  for (const role of ['admin', 'staff']) {
    const { auth } = await ctx.makeUser(role);
    assert.equal((await ctx.postBooking(auth, pkg.id)).status, 403);
    assert.equal((await ctx.api.put(url(_id)).set(auth).send({ peopleCount: 3 })).status, 403);
  }
  assert.equal((await ctx.api.get('/api/v1/bookings')).status, 401);
});

test('TC03: người không liên quan nhận 404', async () => {
  const pkg = await ctx.makePackage();
  const a = await ctx.makeUser('customer');
  const b = await ctx.makeUser('customer', other);
  const staff = await ctx.makeUser('staff');
  const admin = await ctx.makeUser('admin');
  const { _id } = (await ctx.postBooking(b.auth, pkg.id)).body.data;

  for (const { auth } of [a, staff]) {
    assert.equal((await ctx.api.get(url(_id)).set(auth)).status, 404);
    assert.equal((await ctx.api.get(url(_id, '/logs')).set(auth)).status, 404);
    assert.equal((await ctx.api.get('/api/v1/bookings').set(auth)).body.meta.total, 0);
  }
  assert.equal((await ctx.api.put(url(_id)).set(a.auth).send({ peopleCount: 9 })).status, 404);
  assert.equal((await Booking.findById(_id)).peopleCount, 2);

  for (const { auth } of [b, admin]) {
    const res = await ctx.api.get(url(_id)).set(auth);
    assert.equal(res.status, 200);
    const { fullName, phone, email } = other;
    assert.deepEqual(res.body.data.customer, { _id: b.user.id, fullName, phone, email });
  }
});

test('TC08: đổi giá gói không ảnh hưởng đơn cũ', async () => {
  const admin = await ctx.makeUser('admin');
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const { _id } = (await ctx.postBooking(auth, pkg.id)).body.data;
  const changed = await ctx.api.put(`/api/v1/packages/${pkg.id}`).set(admin.auth).send({ price: 5000000 });
  assert.equal(changed.body.data.price, 5000000);

  const { data } = (await ctx.api.get(url(_id)).set(auth)).body;
  assert.equal(data.totalAmount, 1000000);
  assert.equal(data.packageSnapshot.price, 1000000);
});

test('từ chối gói ngừng bán hoặc không tồn tại', async () => {
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage({ isActive: false });
  for (const id of [pkg.id, 'a'.repeat(24)]) {
    const res = await ctx.postBooking(auth, id);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'PACKAGE_UNAVAILABLE');
  }
});

test('từ chối dữ liệu sai: ngày quá khứ, ngày không có thật, thiếu địa chỉ, số người', async () => {
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const cases = [
    ['preferredDate', { preferredDate: '2020-01-01' }],
    ['preferredDate', { preferredDate: '2099-02-30' }],
    ['address', { locationType: 'outdoor' }],
    ['address', { locationType: 'outdoor', address: '   ' }],
    ['peopleCount', { peopleCount: 0 }],
  ];
  for (const [field, bad] of cases) {
    const res = await ctx.postBooking(auth, pkg.id, bad);
    assert.equal(res.status, 400, JSON.stringify(bad));
    assert.equal(res.body.error.details[0].field, field);
  }
  assert.equal(await Booking.countDocuments(), 0);
});

test('ngày hôm nay tính theo giờ Việt Nam', async (t) => {
  assert.equal(toVnDate(new Date('2027-01-14T16:59:59Z')), '2027-01-14');
  assert.equal(toVnDate(new Date('2027-01-14T17:00:00Z')), '2027-01-15');

  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  // 00:30 ngày 25/12 ở Việt Nam, còn ở UTC vẫn là hôm trước.
  t.after(() => mock.timers.reset());
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-24T17:30:00Z') });
  assert.equal((await ctx.postBooking(auth, pkg.id, { preferredDate: '2026-12-24' })).status, 400);
  assert.equal((await ctx.postBooking(auth, pkg.id, { preferredDate: '2026-12-25' })).status, 201);
});

test('mã đơn trùng thì sinh lại', async (t) => {
  t.after(() => mock.restoreAll());
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const codes = ['PS-AAAAAA', 'PS-AAAAAA', 'PS-BBBBBB'];
  mock.method(bookingCode, 'generate', () => codes.shift());
  assert.equal((await ctx.postBooking(auth, pkg.id)).body.data.code, 'PS-AAAAAA');
  assert.equal((await ctx.postBooking(auth, pkg.id)).body.data.code, 'PS-BBBBBB');
  assert.equal(await BookingLog.countDocuments(), 2);
});

test('danh sách: lọc theo trạng thái, từ khóa và ngày chụp', async () => {
  const admin = await ctx.makeUser('admin');
  const a = await ctx.makeUser('customer');
  const b = await ctx.makeUser('customer', other);
  const pkg = await ctx.makePackage();
  const first = (await ctx.postBooking(a.auth, pkg.id)).body.data;
  const second = (await ctx.postBooking(b.auth, pkg.id)).body.data;
  // 00:30 ngày 15/01 giờ Việt Nam.
  await Booking.updateOne({ _id: second._id }, { status: 'confirmed', startAt: new Date('2027-01-14T17:30:00Z') });

  const find = async (query, { auth } = admin) => {
    const res = await ctx.api.get('/api/v1/bookings').query(query).set(auth);
    assert.equal(res.status, 200);
    return res.body.data.map((x) => x._id);
  };
  assert.deepEqual(await find({}), [second._id, first._id]);
  assert.deepEqual(await find({ limit: 1, page: 2 }), [first._id]);
  assert.deepEqual(await find({ status: 'pending' }), [first._id]);
  assert.deepEqual(await find({ q: first.code.toLowerCase() }), [first._id]);
  assert.deepEqual(await find({ q: 'trần thị' }), [second._id]);
  assert.deepEqual(await find({ q: '098765' }), [second._id]);
  assert.deepEqual(await find({ q: '.*' }), []);
  assert.deepEqual(await find({ from: '2027-01-15', to: '2027-01-15' }), [second._id]);
  assert.deepEqual(await find({ to: '2027-01-14' }), []);
  assert.deepEqual(await find({ from: '2027-01-16' }), []);
  assert.deepEqual(await find({}, a), [first._id]);
  assert.deepEqual(await find({ q: 'trần thị' }, a), []);
});

test('khách sửa đơn pending, không đổi được gói, trạng thái hay tiền', async () => {
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const pricey = await ctx.makePackage({ name: 'Khác', price: 9 });
  const { _id } = (await ctx.postBooking(auth, pkg.id)).body.data;
  const put = (body) => ctx.api.put(url(_id)).set(auth).send(body);

  const res = await put({ peopleCount: 5, customerNote: 'Có em bé', packageId: pricey.id, status: 'approved', totalAmount: 1 });
  assert.equal(res.status, 200);
  const { data } = res.body;
  assert.equal(data.peopleCount, 5);
  assert.equal(data.customerNote, 'Có em bé');
  assert.equal(data.preferredSlot, 'morning');
  assert.equal(data.packageId, pkg.id);
  assert.equal(data.status, 'pending');
  assert.equal(data.totalAmount, 1000000);
  assert.equal((await put({ preferredDate: '2020-01-01' })).status, 400);
});

test('địa chỉ được kiểm tra trên kết quả sau khi gộp', async () => {
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const { _id } = (await ctx.postBooking(auth, pkg.id)).body.data;
  const put = (body) => ctx.api.put(url(_id)).set(auth).send(body);

  assert.equal((await put({ locationType: 'outdoor' })).status, 400);
  assert.equal((await put({ locationType: 'outdoor', address: 'Hồ Tây' })).status, 200);
  assert.equal((await put({ peopleCount: 4 })).body.data.address, 'Hồ Tây');
  assert.equal((await put({ address: '' })).status, 400);
  assert.equal((await put({ locationType: 'studio' })).body.data.address, '');
  assert.equal((await put({ locationType: 'outdoor' })).status, 400);
});

test('sửa đơn không còn pending trả 409', async () => {
  const { auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const { _id } = (await ctx.postBooking(auth, pkg.id)).body.data;
  await Booking.updateOne({ _id }, { status: 'confirmed' });
  const res = await ctx.api.put(url(_id)).set(auth).send({ peopleCount: 5 });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INVALID_STATUS');
  assert.equal((await Booking.findById(_id)).peopleCount, 2);
});

test('transition đồng thời: chỉ một lần thành công, một dòng nhật ký, một thông báo', async () => {
  const { user, auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const { _id } = (await ctx.postBooking(auth, pkg.id)).body.data;
  const booking = await Booking.findById(_id);
  const run = () => transition({
    booking, from: 'pending', to: 'rejected', actor: user, action: 'reject', note: 'Kín lịch',
    set: { closeReason: 'Kín lịch' }, notify: [{ userId: user._id, title: 'Đơn bị từ chối', body: 'Kín lịch' }],
  });

  const results = await Promise.allSettled([run(), run()]);
  const ok = results.filter((r) => r.status === 'fulfilled');
  const failed = results.filter((r) => r.status === 'rejected');
  assert.equal(ok.length, 1);
  assert.equal(ok[0].value.status, 'rejected');
  assert.equal(ok[0].value.closeReason, 'Kín lịch');
  assert.equal(failed[0].reason.status, 409);
  assert.equal(failed[0].reason.code, 'INVALID_STATUS');

  const logs = await BookingLog.find({ bookingId: _id, action: 'reject' });
  assert.equal(logs.length, 1);
  assert.equal(logs[0].fromStatus, 'pending');
  assert.equal(await Notification.countDocuments({ userId: user._id }), 1);
});

test('transition trong session của người gọi được hoàn tác cùng transaction', async () => {
  const { user, auth } = await ctx.makeUser('customer');
  const pkg = await ctx.makePackage();
  const { _id } = (await ctx.postBooking(auth, pkg.id)).body.data;
  const booking = await Booking.findById(_id);
  await assert.rejects(
    Booking.db.transaction(async (session) => {
      await transition({ booking, from: 'pending', to: 'cancelled', actor: user, action: 'cancel', session });
      throw new Error('bước sau lỗi');
    }),
    /bước sau lỗi/
  );
  assert.equal((await Booking.findById(_id)).status, 'pending');
  assert.equal(await BookingLog.countDocuments({ action: 'cancel' }), 0);
});
