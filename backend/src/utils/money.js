// Dạng "1.050.000đ", dùng trong thông báo và nhật ký.
const formatVnd = (amount) => `${amount.toLocaleString('vi-VN')}đ`;

module.exports = { formatVnd };
