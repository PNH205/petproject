const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helper');

const ctx = setup();
const ID = '0'.repeat(24);
const ROLES = ['admin', 'staff', 'customer'];
const [ADMIN, STUDIO, CUSTOMER, PAYER] = [['admin'], ['admin', 'staff'], ['customer'], ['admin', 'customer']];
const reason = { reason: 'x' };
const range = { startAt: '2099-01-15T08:00:00Z', endAt: '2099-01-15T09:00:00Z' };
const schedule = { ...range, crew: [{ staffId: ID, position: 'photographer' }], editorId: ID };

// Ma trận quyền ở DOC.md mục 2, theo từng route: vai trò được phép và dữ liệu hợp lệ.
// Quyền theo từng đơn (được phân công, chủ đơn) được kiểm tra ở file của mỗi chức năng.
const MATRIX = {
  auth: [
    ['post', '/register', 'public'], ['post', '/login', 'public'],
    ['get', '/me', ROLES], ['put', '/me', ROLES, {}], ['put', '/password', ROLES, {}],
  ],
  users: [
    ['get', '/', ADMIN], ['post', '/', ADMIN, {}], ['put', '/:id', ADMIN, {}],
    ['put', '/:id/status', ADMIN, { isActive: true }],
  ],
  packages: [
    ['get', '/', 'public'], ['get', '/:id', 'public'],
    ['post', '/', ADMIN, {}], ['put', '/:id', ADMIN, {}], ['delete', '/:id', ADMIN],
  ],
  bookings: [
    ['post', '/', CUSTOMER, {}], ['get', '/', ROLES], ['get', '/:id', ROLES], ['put', '/:id', CUSTOMER, {}],
    ['post', '/:id/confirm', ADMIN, schedule], ['post', '/:id/reject', ADMIN, reason],
    ['post', '/:id/cancel', PAYER, reason], ['put', '/:id/schedule', ADMIN, schedule],
    ['put', '/:id/editor', ADMIN, { editorId: ID }],
    ['post', '/:id/mark-shot', STUDIO], ['post', '/:id/publish-draft', STUDIO],
    ['post', '/:id/submit-selection', CUSTOMER], ['post', '/:id/reopen-selection', ADMIN, reason],
    ['post', '/:id/publish-final', STUDIO], ['post', '/:id/request-revision', CUSTOMER],
    ['post', '/:id/approve', CUSTOMER], ['post', '/:id/deliver', ADMIN],
    ['get', '/:id/payments', PAYER], ['post', '/:id/payments', ADMIN, { type: 'deposit', method: 'cash', amount: 1 }],
    ['post', '/:id/payments/claim', CUSTOMER], ['get', '/:id/payment-qr', CUSTOMER],
    ['get', '/:id/photos', ROLES], ['post', '/:id/photos', STUDIO], ['get', '/:id/logs', ROLES],
  ],
  photos: [
    ['put', '/:id/selection', CUSTOMER, { selected: true }], ['put', '/:id/final', STUDIO],
    ['put', '/:id/revision', CUSTOMER, { requested: false }],
    ['get', '/:id/download', ROLES, undefined, '?type=draft'], ['delete', '/:id', STUDIO],
  ],
  payments: [
    ['post', '/:id/confirm', ADMIN], ['post', '/:id/reject', ADMIN, reason], ['post', '/:id/void', ADMIN, reason],
  ],
  schedules: [
    ['get', '/', STUDIO], ['get', '/available-staff', ADMIN],
    ['post', '/day-offs', STUDIO, {}], ['delete', '/day-offs/:id', STUDIO],
  ],
  notifications: [['get', '/', ROLES], ['put', '/read-all', ROLES], ['put', '/:id/read', ROLES]],
  stats: [
    ['get', '/overview', ADMIN, undefined, '?from=2026-12-01&to=2026-12-31'],
  ],
};

const FILES = {
  auth: 'authRoutes', users: 'userRoutes', packages: 'packageRoutes', bookings: 'bookingRoutes',
  photos: 'photoRoutes', payments: 'paymentRoutes', schedules: 'scheduleRoutes',
  notifications: 'notificationRoutes', stats: 'statsRoutes',
};

test('ma trận quyền kê đủ mọi route đang có', () => {
  const files = require('node:fs').readdirSync(require('node:path').join(__dirname, '../src/routes'));
  assert.deepEqual(files.map((f) => f.replace('.js', '')).sort(), Object.values(FILES).sort());
  for (const [group, file] of Object.entries(FILES)) {
    const exported = require(`../src/routes/${file}`);
    const router = exported.stack ? exported : exported();
    const actual = router.stack.filter((l) => l.route)
      .flatMap((l) => Object.keys(l.route.methods).map((m) => `${m} ${l.route.path}`));
    assert.deepEqual(actual.sort(), MATRIX[group].map(([m, p]) => `${m} ${p}`).sort(), group);
  }
});

test('mỗi route: thiếu token trả 401, sai vai trò trả 403, đúng vai trò không bị chặn', async () => {
  const users = {};
  for (const role of ROLES) users[role] = (await ctx.makeUser(role)).auth;

  for (const [group, routes] of Object.entries(MATRIX)) {
    for (const [method, path, allowed, body, query = ''] of routes) {
      const label = `${method} /${group}${path}`;
      const send = (auth = {}) => ctx.api[method](`/api/v1/${group}${path.replace(':id', ID)}${query}`).set(auth).send(body);
      if (allowed === 'public') {
        assert.ok(![401, 403].includes((await send()).status), label);
        continue;
      }
      assert.equal((await send()).status, 401, label);
      for (const role of ROLES) {
        const { status } = await send(users[role]);
        if (!allowed.includes(role)) assert.equal(status, 403, `${label} với ${role}`);
        else assert.ok(![401, 403].includes(status) && status < 500, `${label} với ${role}: ${status}`);
      }
    }
  }
});
