const env = require('./config/env');
const { connectDb, disconnectDb } = require('./config/db');
const createApp = require('./app');
const closeGracefully = require('./utils/closeGracefully');

const SHUTDOWN_TIMEOUT_MS = 25 * 1000; // Render buộc dừng sau 30 giây.

function stopOnSignal(server) {
  let stopping = false;
  const stop = (signal) => {
    if (stopping) return;
    stopping = true;
    console.log(`Nhận ${signal}, đang dừng`);
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    closeGracefully(server, disconnectDb).then(
      () => process.exit(0),
      (err) => {
        console.error('Dừng không trọn vẹn:', err.message);
        process.exit(1);
      }
    );
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

async function start() {
  env.required('JWT_SECRET'); // Báo thiếu cấu hình ngay khi khởi động.
  const app = createApp();
  await connectDb(env.mongoUri);
  const server = app.listen(env.port, (err) => {
    if (err) throw err;
    console.log(`API đang chạy tại http://localhost:${env.port}/api/v1`);
  });
  stopOnSignal(server);
}

start().catch((err) => {
  console.error('Không khởi động được:', err.message);
  process.exit(1);
});
