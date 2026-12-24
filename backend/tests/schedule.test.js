const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');
const Booking = require('../src/models/Booking');
const BookingLog = require('../src/models/BookingLog');
const CrewSchedule = require('../src/models/CrewSchedule');
const Notification = require('../src/models/Notification');
const User = require('../src/models/User');

const ctx = setup();
const HOUR = 60 * 60 * 1000;
const at = (time, day = '15') => `2099-01-${day}T${time}:00+07:00`;
let admin, customer, pkg, photo, photo2, editor;

beforeEach(async () => {
  admin = await ctx.makeUser('admin');
  customer = await ctx.makeUser('customer');
  pkg = await ctx.makePackage();
  photo = await ctx.makeStaff('photo', ['photographer', 'assistant']);
  photo2 = await ctx.makeStaff('photo2', ['photographer', 'makeup']);
  editor = await ctx.makeStaff('editor', ['editor']);
});

const call = (method, path, auth, body) => ctx.api[method](`/api/v1${path}`).set(auth).send(body);
const newBooking = async () => (await ctx.postBooking(customer.auth, pkg.id)).body.data._id;
const plan = (start = '08:00', end = '10:00', extra = {}) => ({
  startAt: at(start), endAt: at(end), editorId: editor.id,
  crew: [{ staffId: photo.id, position: 'photographer' }], ...extra,
});
const confirm = (id, body = plan()) => call('post', `/bookings/${id}/confirm`, admin.auth, body);
const reschedule = (id, body) => call('put', `/bookings/${id}/schedule`, admin.auth, body);
const dayOff = (auth, body) => call('post', '/schedules/day-offs', auth, body);
const confirmed = async (body) => {
  const id = await newBooking();
  assert.equal((await confirm(id, body)).status, 200);
  return id;
};
const assertError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.error.code, code);
};
const notifiedTitles = async (userId) => (await Notification.find({ userId })).map((n) => n.title);

test('T1: duyệt đơn lưu lịch, ekip, nhật ký và báo người liên quan', async () => {
  const id = await newBooking();
  const crew = [{ staffId: photo.id, position: 'photographer' }, { staffId: photo2.id, position: 'makeup' }];
  const res = await confirm(id, plan('08:30', '11:30', { crew, status: 'delivered' }));
  assert.equal(res.status, 200);
  const { data } = res.body;
  assert.equal(data.status, 'confirmed');
  assert.equal(data.startAt, '2099-01-15T01:30:00.000Z');
  assert.deepEqual(data.editor, { _id: editor.id, fullName: 'editor' });
  assert.deepEqual(
    data.crew.map((c) => [c.staffId, c.position, c.staff]),
    [[photo.id, 'photographer', { _id: photo.id, fullName: 'photo' }],
      [photo2.id, 'makeup', { _id: photo2.id, fullName: 'photo2' }]]
  );

  const log = await BookingLog.findOne({ action: 'confirm' });
  assert.deepEqual([log.fromStatus, log.toStatus], ['pending', 'confirmed']);
  assert.equal(log.note, '08:30 15/01/2099 đến 11:30 15/01/2099');
  for (const user of [customer.user, photo, photo2, editor]) {
    assert.equal((await notifiedTitles(user.id)).length, 1, user.fullName);
  }
  assertError(await confirm(id), 409, 'INVALID_STATUS');
});

test('chỉ admin duyệt, từ chối, đổi lịch, đổi người chỉnh ảnh', async () => {
  const id = await newBooking();
  const staff = await ctx.makeUser('staff');
  for (const { auth } of [customer, staff]) {
    assert.equal((await call('post', `/bookings/${id}/confirm`, auth, plan())).status, 403);
    assert.equal((await call('post', `/bookings/${id}/reject`, auth, { reason: 'x' })).status, 403);
    assert.equal((await call('put', `/bookings/${id}/schedule`, auth, plan())).status, 403);
    assert.equal((await call('put', `/bookings/${id}/editor`, auth, { editorId: editor.id })).status, 403);
    assert.equal((await call('get', '/schedules/available-staff', auth)).status, 403);
  }
  assert.equal((await call('post', `/bookings/${id}/cancel`, staff.auth, { reason: 'x' })).status, 403);
  assert.equal((await call('get', '/schedules', customer.auth)).status, 403);
  assert.equal((await Booking.findById(id)).status, 'pending');
});

test('từ chối giờ hoặc ekip không hợp lệ, không lưu gì', async () => {
  const id = await newBooking();
  const locked = await ctx.makeStaff('locked', ['photographer', 'editor']);
  await User.updateOne({ _id: locked._id }, { isActive: false });
  const member = (user, position = 'photographer') => ({ staffId: user.id, position });
  const cases = [
    ['endAt', plan('10:00', '10:00')],
    ['startAt', plan('08:00', '10:00', { startAt: '2020-01-01T08:00:00Z' })],
    ['startAt', plan('08:00', '10:00', { startAt: '2099-01-15 08:00' })],
    ['crew', plan('08:00', '10:00', { crew: [] })],
    ['crew', plan('08:00', '10:00', { crew: [member(photo, 'assistant')] })],
    ['crew', plan('08:00', '10:00', { crew: [member(photo), member(photo, 'assistant')] })],
    ['crew', plan('08:00', '10:00', { crew: [member(photo), { ...member(photo, 'assistant'), staffId: photo.id.toUpperCase() }] })],
    ['crew', plan('08:00', '10:00', { crew: [member(editor)] })],
    ['crew', plan('08:00', '10:00', { crew: [member(locked)] })],
    ['crew', plan('08:00', '10:00', { crew: [member(customer.user)] })],
    ['crew', plan('08:00', '10:00', { crew: [{ staffId: 'a'.repeat(24), position: 'photographer' }] })],
    ['editorId', plan('08:00', '10:00', { editorId: photo.id })],
    ['editorId', plan('08:00', '10:00', { editorId: locked.id })],
  ];
  for (const [field, body] of cases) {
    const res = await confirm(id, body);
    assertError(res, 400, 'VALIDATION_ERROR');
    assert.equal(res.body.error.details[0].field, field, JSON.stringify(body));
  }
  assert.equal((await Booking.findById(id)).status, 'pending');
  assert.equal(await CrewSchedule.countDocuments(), 0);
});

test('TC05: hai yêu cầu song song xếp cùng thợ chụp, chỉ một thành công', async () => {
  for (let round = 1; round <= 8; round += 1) {
    const ids = [await newBooking(), await newBooking()];
    const day = String(round).padStart(2, '0');
    const body = { ...plan(), startAt: at('08:00', day), endAt: at('10:00', day) };
    const results = await Promise.all(ids.map((id) => confirm(id, body)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], `lần ${round}`);
    assert.equal(results.find((r) => r.status === 409).body.error.code, 'SCHEDULE_CONFLICT');
    assert.equal(await CrewSchedule.countDocuments(), round);
    assert.equal(await Booking.countDocuments({ status: 'confirmed' }), round);
  }
});

test('duyệt đơn song song với đăng ký nghỉ hoặc khóa tài khoản: chỉ một bên thành công', async () => {
  for (let round = 1; round <= 4; round += 1) {
    const day = String(round).padStart(2, '0');
    const range = { startAt: at('08:00', day), endAt: at('10:00', day) };
    const id = await newBooking();
    const results = await Promise.all([
      confirm(id, { ...plan(), ...range }), dayOff(admin.auth, { staffId: photo.id, ...range }),
    ]);
    assert.equal(results.filter((r) => r.status < 300).length, 1);
    assert.equal(results.filter((r) => r.status === 409).length, 1);
  }
  await CrewSchedule.deleteMany({});
  for (let round = 1; round <= 4; round += 1) {
    const id = await newBooking();
    const [approved, locked] = await Promise.all([
      confirm(id), call('put', `/users/${photo.id}/status`, admin.auth, { isActive: false }),
    ]);
    assert.notEqual(approved.status === 200, locked.status === 200);
    await CrewSchedule.deleteMany({});
    await User.updateOne({ _id: photo._id }, { isActive: true });
  }
});

test('TC06: ca nối tiếp nhau không trùng', async () => {
  await confirmed(plan('10:00', '12:00'));
  await confirmed(plan('12:00', '14:00'));
  await confirmed(plan('08:00', '10:00'));
});

test('ca bao trùm, nằm trong, lệch một phần đều trùng', async () => {
  await confirmed(plan('10:00', '12:00'));
  const id = await newBooking();
  for (const [start, end] of [['09:00', '13:00'], ['10:30', '11:30'], ['09:00', '10:01'], ['11:59', '13:00'], ['10:00', '12:00']]) {
    const res = await confirm(id, plan(start, end));
    assertError(res, 409, 'SCHEDULE_CONFLICT');
    assert.match(res.body.error.message, /photo/);
    assert.deepEqual(res.body.error.details, [{
      staffId: photo.id, fullName: 'photo', type: 'shoot',
      startAt: '2099-01-15T03:00:00.000Z', endAt: '2099-01-15T05:00:00.000Z',
    }]);
  }
});

test('xung đột ở người thứ hai: không lưu gì của người thứ nhất', async () => {
  await confirmed(plan('08:00', '10:00', { crew: [{ staffId: photo2.id, position: 'photographer' }] }));
  const id = await newBooking();
  const res = await confirm(id, plan('08:00', '10:00', {
    crew: [{ staffId: photo.id, position: 'photographer' }, { staffId: photo2.id, position: 'makeup' }],
  }));
  assertError(res, 409, 'SCHEDULE_CONFLICT');
  assert.deepEqual(res.body.error.details.map((d) => d.fullName), ['photo2']);

  assert.equal(await CrewSchedule.countDocuments({ staffId: photo._id }), 0);
  assert.equal((await User.findById(photo._id)).scheduleVersion, 0);
  const booking = await Booking.findById(id);
  assert.deepEqual([booking.status, booking.startAt, booking.editorId], ['pending', null, null]);
  assert.equal(await BookingLog.countDocuments({ bookingId: id, action: 'confirm' }), 0);
  assert.deepEqual(await notifiedTitles(photo.id), []);
});

test('T2: từ chối cần lý do và chỉ khi pending', async () => {
  const id = await newBooking();
  const reject = (body) => call('post', `/bookings/${id}/reject`, admin.auth, body);
  assert.equal((await reject({ reason: '  ' })).status, 400);
  const res = await reject({ reason: 'Kín lịch' });
  assert.equal(res.body.data.status, 'rejected');
  assert.equal(res.body.data.closeReason, 'Kín lịch');
  assert.deepEqual(await notifiedTitles(customer.user.id), ['Đơn bị từ chối']);
  assertError(await reject({ reason: 'Lần nữa' }), 409, 'INVALID_STATUS');
});

test('TC14: khách chỉ tự hủy khi còn ít nhất 48 giờ, admin không bị giới hạn', async () => {
  const cancel = (id, auth) => call('post', `/bookings/${id}/cancel`, auth, { reason: 'Bận' });
  const startIn = (id, hours) =>
    Booking.updateOne({ _id: id }, { startAt: new Date(Date.now() + hours * HOUR), endAt: new Date(Date.now() + (hours + 2) * HOUR) });

  const id = await confirmed();
  await startIn(id, 47);
  assertError(await cancel(id, customer.auth), 409, 'CANCEL_TOO_LATE');
  assert.equal(await CrewSchedule.countDocuments({ bookingId: id }), 1);
  assert.equal((await cancel(id, admin.auth)).body.data.status, 'cancelled');

  const early = await confirmed();
  await startIn(early, 48.1);
  assert.equal((await cancel(early, customer.auth)).status, 200);

  const pending = await newBooking();
  assert.equal((await call('post', `/bookings/${pending}/cancel`, customer.auth, {})).status, 400);
  const stranger = await ctx.makeUser('customer', { email: 'other@test.vn' });
  assert.equal((await cancel(pending, stranger.auth)).status, 404);
  assert.equal((await cancel(pending, customer.auth)).status, 200);
  assertError(await cancel(pending, customer.auth), 409, 'INVALID_STATUS');
});

test('T3: hủy đơn giải phóng lịch và báo ekip, admin', async () => {
  const id = await confirmed();
  await Notification.deleteMany({});
  const res = await call('post', `/bookings/${id}/cancel`, customer.auth, { reason: 'Bận' });
  assert.deepEqual(res.body.data.crew, []);
  assert.equal(await CrewSchedule.countDocuments(), 0);
  for (const user of [photo, editor, admin.user]) {
    assert.deepEqual(await notifiedTitles(user.id), ['Đơn đã bị hủy']);
  }
  assert.deepEqual(await notifiedTitles(customer.user.id), []);
  await confirmed();
});

test('đổi lịch không tự trùng, đổi ekip, và giữ nguyên khi trùng đơn khác', async () => {
  const id = await confirmed(plan('08:00', '10:00'));
  await confirmed(plan('14:00', '16:00'));

  const moved = await reschedule(id, plan('09:00', '11:00'));
  assert.equal(moved.status, 200);
  assert.equal(moved.body.data.startAt, '2099-01-15T02:00:00.000Z');
  assert.equal(await CrewSchedule.countDocuments({ bookingId: id }), 1);

  assertError(await reschedule(id, plan('13:00', '15:00')), 409, 'SCHEDULE_CONFLICT');
  const kept = await CrewSchedule.findOne({ bookingId: id });
  assert.equal(kept.startAt.toISOString(), '2099-01-15T02:00:00.000Z');
  assert.equal((await Booking.findById(id)).startAt.toISOString(), '2099-01-15T02:00:00.000Z');

  await Notification.deleteMany({});
  const swapped = await reschedule(id, plan('13:00', '15:00', { crew: [{ staffId: photo2.id, position: 'photographer' }] }));
  assert.deepEqual(swapped.body.data.crew.map((c) => c.staffId), [photo2.id]);
  assert.deepEqual(await notifiedTitles(photo.id), ['Bạn không còn được phân công']);
  assert.deepEqual(await notifiedTitles(photo2.id), ['Lịch chụp được cập nhật']);
  assert.equal(await BookingLog.countDocuments({ bookingId: id, action: 'reschedule' }), 2);

  assertError(await reschedule(await newBooking(), plan('18:00', '19:00')), 409, 'INVALID_STATUS');
});

test('đổi người chỉnh ảnh từ confirmed đến reviewing', async () => {
  const id = await confirmed();
  const editor2 = await ctx.makeStaff('editor2', ['editor']);
  const put = (editorId) => call('put', `/bookings/${id}/editor`, admin.auth, { editorId });
  assert.equal((await put(editor2.id)).body.data.editor.fullName, 'editor2');
  assert.equal((await put(editor2.id)).status, 200);
  assert.equal(await BookingLog.countDocuments({ action: 'change_editor' }), 1);
  assert.equal((await put(photo.id)).status, 400);
  assert.equal(String((await Booking.findById(id)).editorId), editor2.id);

  for (const status of Booking.STATUSES) {
    await Booking.updateOne({ _id: id }, { status });
    const allowed = ['confirmed', 'shot', 'selecting', 'editing', 'reviewing'].includes(status);
    assert.equal((await put(editor.id)).status, allowed ? 200 : 409, status);
  }
});

test('nhân viên chỉ thấy đơn có ca hoặc là người chỉnh ảnh', async () => {
  const shooter = await ctx.makeUser('staff', { positions: ['photographer'] });
  const retoucher = await ctx.makeUser('staff', { email: 'r@test.vn', positions: ['editor'] });
  const outsider = await ctx.makeUser('staff', { email: 'o@test.vn', positions: ['photographer'] });
  const id = await confirmed(plan('08:00', '10:00', {
    crew: [{ staffId: shooter.user.id, position: 'photographer' }], editorId: retoucher.user.id,
  }));
  await confirmed(plan('08:00', '10:00'));
  // Ca nghỉ không gắn với đơn nào nên không được mở thêm quyền.
  await dayOff(outsider.auth, { startAt: at('08:00'), endAt: at('10:00') });

  for (const { auth } of [shooter, retoucher]) {
    const list = (await call('get', '/bookings', auth)).body;
    assert.deepEqual(list.data.map((b) => b._id), [id]);
    assert.equal(list.data[0].crew[0].staff.fullName, 'Test staff');
    assert.equal(list.data[0].editor._id, retoucher.user.id);
    assert.equal((await call('get', `/bookings/${id}`, auth)).status, 200);
    assert.equal((await call('get', `/bookings/${id}/logs`, auth)).status, 200);
  }
  assert.equal((await call('get', `/bookings/${id}`, outsider.auth)).status, 404);
  assert.equal((await call('get', `/bookings/${id}/logs`, outsider.auth)).status, 404);
  assert.equal((await call('get', '/bookings', outsider.auth)).body.meta.total, 0);
});

test('lịch: lọc theo ngày Việt Nam, nhân viên chỉ thấy ca của mình', async () => {
  const me = await ctx.makeUser('staff', { positions: ['photographer'] });
  const id = await confirmed({
    ...plan('08:00', '10:00', { crew: [{ staffId: me.user.id, position: 'photographer' }] }),
    startAt: at('23:00', '14'), endAt: at('01:00', '15'), // Kéo qua nửa đêm.
  });
  await confirmed(plan('08:00', '10:00'));
  const find = async (query, auth = admin.auth) => {
    const res = await ctx.api.get('/api/v1/schedules').query(query).set(auth);
    assert.equal(res.status, 200);
    return res.body.data.map((s) => s.staffId);
  };
  const [d14, d15, d16] = ['2099-01-14', '2099-01-15', '2099-01-16'];
  assert.deepEqual(await find({ from: d14, to: d14 }), [me.user.id]);
  assert.deepEqual(await find({ from: d15, to: d15 }), [me.user.id, photo.id]);
  assert.deepEqual(await find({ from: d16, to: d16 }), []);
  assert.deepEqual(await find({ from: d14, to: d16, staffId: photo.id }), [photo.id]);
  assert.deepEqual(await find({ from: d14, to: d16, staffId: photo.id }, me.auth), [me.user.id]);

  const { data } = (await ctx.api.get('/api/v1/schedules').query({ from: d14, to: d14 }).set(me.auth)).body;
  assert.equal(data[0].booking._id, id);
  assert.match(data[0].booking.code, /^PS-/);
  assert.equal(data[0].staff.fullName, 'Test staff');
  for (const query of [{}, { from: d15, to: d14 }]) {
    assert.equal((await ctx.api.get('/api/v1/schedules').query(query).set(admin.auth)).status, 400);
  }
});

test('nhân viên rảnh: loại người bận và người bị khóa, bỏ qua đơn đang sửa', async () => {
  const id = await confirmed(plan('08:00', '10:00'));
  const find = async (query) => {
    const res = await ctx.api.get('/api/v1/schedules/available-staff')
      .query({ startAt: at('09:00'), endAt: at('11:00'), ...query }).set(admin.auth);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return res.body.data.map((u) => u.fullName);
  };
  assert.deepEqual(await find({}), ['editor', 'photo2']);
  assert.deepEqual(await find({ position: 'photographer' }), ['photo2']);
  assert.deepEqual(await find({ position: 'photographer', excludeBookingId: id }), ['photo', 'photo2']);
  assert.deepEqual(await find({ position: 'photographer', startAt: at('10:00') }), ['photo', 'photo2']);
  await dayOff(admin.auth, { staffId: photo.id, startAt: at('10:00'), endAt: at('12:00') });
  assert.deepEqual(await find({ position: 'photographer', excludeBookingId: id }), ['photo2']);
  await User.updateOne({ _id: photo2._id }, { isActive: false });
  assert.deepEqual(await find({ position: 'photographer' }), []);
});

test('ca nghỉ: tạo, chặn trùng, xóa đúng chủ', async () => {
  const me = await ctx.makeUser('staff', { positions: ['photographer'] });
  const range = { startAt: at('08:00'), endAt: at('17:00') };
  assert.equal((await dayOff(admin.auth, range)).status, 400); // Admin phải chọn nhân viên.
  assert.equal((await dayOff(admin.auth, { ...range, staffId: customer.user.id })).status, 400);
  assert.equal((await dayOff(me.auth, { ...range, startAt: '2020-01-01T00:00:00Z' })).status, 400);
  assert.equal((await dayOff(customer.auth, range)).status, 403);

  const mine = await dayOff(me.auth, { ...range, staffId: photo.id, note: 'Việc nhà' });
  assert.equal(mine.status, 201);
  assert.equal(mine.body.data.staffId, me.user.id);
  assert.equal(mine.body.data.type, 'day_off');
  assertError(await dayOff(me.auth, range), 409, 'SCHEDULE_CONFLICT');

  const busy = plan('08:00', '10:00', { crew: [{ staffId: me.user.id, position: 'photographer' }] });
  const blocked = await confirm(await newBooking(), busy);
  assertError(blocked, 409, 'SCHEDULE_CONFLICT');
  assert.equal(blocked.body.error.details[0].type, 'day_off');

  await confirmed();
  assertError(await dayOff(admin.auth, { ...range, staffId: photo.id }), 409, 'SCHEDULE_CONFLICT');

  const remove = (id, auth) => call('delete', `/schedules/day-offs/${id}`, auth);
  const shoot = await CrewSchedule.findOne({ type: 'shoot' });
  assert.equal((await remove(shoot.id, admin.auth)).status, 404);
  const others = (await dayOff(admin.auth, { ...range, staffId: photo2.id })).body.data;
  assert.equal((await remove(others._id, me.auth)).status, 404);
  assert.equal((await remove(others._id, admin.auth)).status, 200);
  assert.equal((await remove(mine.body.data._id, me.auth)).status, 200);
  assert.equal(await CrewSchedule.countDocuments({ type: 'day_off' }), 0);
});

test('UC15: không khóa nhân viên còn ca chụp chưa kết thúc', async () => {
  const id = await confirmed();
  const lock = (user, isActive = false) => call('put', `/users/${user.id}/status`, admin.auth, { isActive });
  assertError(await lock(photo), 409, 'STAFF_HAS_SHIFTS');
  assert.equal((await User.findById(photo._id)).isActive, true);

  const now = Date.now();
  await CrewSchedule.updateOne({ bookingId: id }, { startAt: new Date(now - HOUR), endAt: new Date(now + HOUR) });
  assertError(await lock(photo), 409, 'STAFF_HAS_SHIFTS');
  await CrewSchedule.updateOne({ bookingId: id }, { startAt: new Date(now - 2 * HOUR), endAt: new Date(now - HOUR) });
  assert.equal((await lock(photo)).body.data.isActive, false);
  assert.equal((await lock(photo, true)).body.data.isActive, true);

  await dayOff(admin.auth, { staffId: photo2.id, startAt: at('08:00'), endAt: at('10:00') });
  assert.equal((await lock(photo2)).status, 200); // Ca nghỉ không cản việc khóa.
});
