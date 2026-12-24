// Ngừng nhận kết nối mới, chờ các request đang chạy xong rồi mới dọn dẹp.
async function closeGracefully(server, cleanup) {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await cleanup();
}

module.exports = closeGracefully;
