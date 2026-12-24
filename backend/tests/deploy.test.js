const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const request = require('supertest');
const createApp = require('../src/app');
const closeGracefully = require('../src/utils/closeGracefully');

const ipWith = async (hops, forwarded) => {
  process.env.TRUST_PROXY = hops;
  const req = request(createApp()).get('/api/v1/health');
  if (forwarded) req.set('X-Forwarded-For', forwarded);
  return (await req).body.data.ip.replace('::ffff:', '');
};

test('TRUST_PROXY: lấy đúng IP khách, bỏ qua IP khách tự khai', async (t) => {
  t.after(() => { delete process.env.TRUST_PROXY; });
  assert.equal(await ipWith('', '1.1.1.1'), '127.0.0.1');
  assert.equal(await ipWith('1', '9.9.9.9, 1.1.1.1'), '1.1.1.1');
  assert.equal(await ipWith('3', '9.9.9.9, 1.1.1.1, 10.0.0.1, 10.0.0.2'), '1.1.1.1');
  for (const bad of ['true', '-1', '1.5']) await assert.rejects(ipWith(bad), /TRUST_PROXY/);
});

test('dừng êm: request đang chạy được trả lời, rồi mới dọn dẹp', async () => {
  const events = [];
  let arrived;
  const inFlight = new Promise((resolve) => { arrived = resolve; });
  const server = http.createServer((_req, res) => {
    arrived();
    setTimeout(() => { events.push('trả lời'); res.end('ok'); }, 200);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;

  const pending = fetch(url).then((r) => r.text());
  await inFlight;
  const closed = closeGracefully(server, async () => { events.push('dọn dẹp'); });
  await assert.rejects(fetch(url, { headers: { connection: 'close' } })); // Không nhận kết nối mới.
  assert.equal(await pending, 'ok');
  await closed;
  assert.deepEqual(events, ['trả lời', 'dọn dẹp']);
});
