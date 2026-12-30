// Dạng "1.050.000đ", dùng trong thông báo và nhật ký.
const formatVnd = (amount) => `${amount.toLocaleString('vi-VN')}đ`;

// 30% giá gói (BR-08), làm tròn lên hàng nghìn. Nhân trước khi chia để không sai số thập phân.
const depositAmount = (price) => Math.min(price, Math.ceil((price * 3) / 10000) * 1000);

module.exports = { formatVnd, depositAmount };
