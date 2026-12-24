// Chạy thử API khi chưa có MongoDB Atlas. Dữ liệu mất khi tắt.
const crypto = require('crypto');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const env = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const createApp = require('../src/app');
const seed = require('./seed-data');

const PASSWORD = 'Demo@12345';

async function main() {
  process.env.JWT_SECRET ||= crypto.randomBytes(48).toString('hex');
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDb(mongo.getUri('photo-studio'));
  console.log((await seed(PASSWORD)).join('\n'));
  console.log(`Mật khẩu chung: ${PASSWORD}`);
  // Chỉ mở trên máy này vì mật khẩu mẫu là công khai.
  const server = createApp().listen(env.port, '127.0.0.1', (err) => {
    if (err) throw err;
    console.log(`API đang chạy tại http://localhost:${env.port}/api/v1 (dữ liệu tạm)`);
  });
  process.on('SIGINT', async () => {
    server.close();
    await disconnectDb();
    await mongo.stop();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
