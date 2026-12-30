// Kiểm tra API đã triển khai. Cách chạy, trong backend/:
//   node --env-file=.env.production scripts/check-deploy.js https://<địa-chỉ-API> [https://<địa-chỉ-website>]
// Đăng nhập bằng admin mẫu với SEED_PASSWORD trong .env.production. Không in mật khẩu hay token.
const FORGED_IP = '203.0.113.7'; // Dải địa chỉ chỉ dùng cho ví dụ.
const WAKE_UP_MS = 120 * 1000; // Gói miễn phí có thể đang ngủ.

let failed = 0;
function check(label, ok, detail) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ĐẠT ' : 'LỖI '} ${label}${detail ? ` (${detail})` : ''}`);
}

async function call(base, path, { timeout = 30000, ...options } = {}) {
  const res = await fetch(`${base}/api/v1${path}`, { ...options, signal: AbortSignal.timeout(timeout) });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

async function checkProxy(base) {
  const publicIp = (await (await fetch('https://api.ipify.org')).text()).trim();
  const seen = (await call(base, '/health')).body.data?.ip?.replace('::ffff:', '');
  const forged = (await call(base, '/health', { headers: { 'X-Forwarded-For': FORGED_IP } })).body.data?.ip;
  check('Không giả mạo được IP', Boolean(forged) && forged !== FORGED_IP, forged === FORGED_IP ? 'giảm TRUST_PROXY đi 1' : '');
  check('Máy chủ thấy đúng IP của máy này', seen === publicIp, seen === publicIp ? '' : `thấy ${seen}, thật là ${publicIp}; tăng TRUST_PROXY thêm 1`);
}

async function checkWebsite(api, website) {
  const page = await fetch(`${website}/bookings`, { signal: AbortSignal.timeout(30000) });
  check('Tải lại trang con của website', page.status === 200 && (await page.text()).includes('id="root"'), `HTTP ${page.status}`);
  const res = await fetch(`${api}/api/v1/health`, { headers: { Origin: website }, signal: AbortSignal.timeout(30000) });
  const allowed = res.headers.get('access-control-allow-origin');
  check('Website được phép gọi API', allowed === website, allowed === website ? '' : 'sửa CORS_ORIGINS');
}

async function main() {
  const base = new URL(process.argv[2] ?? '').origin;
  if (!base.startsWith('https://')) throw new Error('Địa chỉ phải bắt đầu bằng https://');

  const started = Date.now();
  const health = await call(base, '/health', { timeout: WAKE_UP_MS });
  check('Health trả lời', health.status === 200 && health.body.data?.status === 'ok', `${Math.round((Date.now() - started) / 1000)} giây`);
  const packages = await call(base, '/packages');
  check('Xem được gói chụp', packages.status === 200 && packages.body.meta?.total > 0, `${packages.body.meta?.total ?? 0} gói`);

  const password = process.env.SEED_PASSWORD;
  if (!password) check('Đăng nhập admin', false, 'thiếu SEED_PASSWORD');
  else {
    const login = await call(base, '/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@studio.test', password }),
    });
    check('Đăng nhập admin', login.status === 200, `HTTP ${login.status}`);
    const me = await call(base, '/auth/me', { headers: { Authorization: `Bearer ${login.body.data?.token}` } });
    check('Token dùng được', me.body.data?.role === 'admin', `HTTP ${me.status}`);
  }
  await checkProxy(base);
  if (process.argv[3]) await checkWebsite(base, new URL(process.argv[3]).origin);
  if (failed) throw new Error(`${failed} kiểm tra không đạt`);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
