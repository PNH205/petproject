require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name}. Xem file .env.example.`);
  return value;
}

// Dùng getter để bộ kiểm thử có thể đặt biến môi trường trước khi đọc.
module.exports = {
  get port() { return Number(process.env.PORT) || 4000; },
  get mongoUri() { return required('MONGODB_URI'); },
  get jwtSecret() { return required('JWT_SECRET'); },
  get cloudinaryUrl() { return process.env.CLOUDINARY_URL || ''; },
  get corsOrigins() {
    return (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  },
  // Số lớp proxy đứng trước ứng dụng; 0 khi client kết nối thẳng.
  get trustProxy() {
    const value = Number(process.env.TRUST_PROXY || 0);
    if (!Number.isInteger(value) || value < 0) throw new Error('TRUST_PROXY phải là số nguyên không âm');
    return value;
  },
  // Tài khoản nhận tiền; `null` nếu chưa điền đủ.
  get bank() {
    const { BANK_ID: id, BANK_ACCOUNT_NO: accountNo, BANK_ACCOUNT_NAME: accountName } = process.env;
    return id && accountNo && accountName ? { id, accountNo, accountName } : null;
  },
  required,
};
