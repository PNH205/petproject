const env = require('./config/env');
const { connectDb } = require('./config/db');
const createApp = require('./app');

async function start() {
  env.required('JWT_SECRET'); // Báo thiếu cấu hình ngay khi khởi động.
  await connectDb(env.mongoUri);
  createApp().listen(env.port, (err) => {
    if (err) throw err;
    console.log(`API đang chạy tại http://localhost:${env.port}/api/v1`);
  });
}

start().catch((err) => {
  console.error('Không khởi động được:', err.message);
  process.exit(1);
});
