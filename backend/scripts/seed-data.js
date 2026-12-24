const User = require('../src/models/User');
const Package = require('../src/models/Package');
const { hashPassword } = require('../src/services/authService');

const users = [
  { email: 'admin@studio.test', fullName: 'Quản trị viên', phone: '0900000001', role: 'admin' },
  { email: 'photo@studio.test', fullName: 'Thợ chụp mẫu', phone: '0900000002', role: 'staff', positions: ['photographer'] },
  { email: 'makeup@studio.test', fullName: 'Trang điểm mẫu', phone: '0900000003', role: 'staff', positions: ['makeup', 'assistant'] },
  { email: 'editor@studio.test', fullName: 'Chỉnh ảnh mẫu', phone: '0900000004', role: 'staff', positions: ['editor'] },
  { email: 'khach@studio.test', fullName: 'Khách hàng mẫu', phone: '0900000005', role: 'customer' },
];

const packages = [
  { name: 'Chân dung cơ bản', description: 'Chụp chân dung cá nhân tại studio, một trang phục.', category: 'portrait', price: 1200000, durationMinutes: 90, includedPhotos: 10, extraPhotoPrice: 50000, maxRevisions: 1 },
  { name: 'Gia đình ấm áp', description: 'Chụp gia đình tối đa sáu người, hai bối cảnh.', category: 'family', price: 2500000, durationMinutes: 180, includedPhotos: 20, extraPhotoPrice: 50000, maxRevisions: 2 },
  { name: 'Ảnh cưới ngoại cảnh', description: 'Chụp ngoại cảnh một ngày, có trang điểm và trợ lý.', category: 'wedding', price: 9000000, durationMinutes: 480, includedPhotos: 40, extraPhotoPrice: 80000, maxRevisions: 3 },
];

// Chỉ thêm bản ghi còn thiếu, không ghi đè và không xóa dữ liệu đang có.
async function seed(password) {
  const passwordHash = await hashPassword(password);
  for (const user of users) {
    await User.updateOne({ email: user.email }, { $setOnInsert: { ...user, passwordHash } }, { upsert: true });
  }
  for (const pkg of packages) {
    await Package.updateOne({ name: pkg.name }, { $setOnInsert: pkg }, { upsert: true });
  }
  return users.map((u) => `${u.role.padEnd(8)} ${u.email}`);
}

module.exports = seed;
