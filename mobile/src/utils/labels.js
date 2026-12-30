// Nhãn viết theo góc nhìn của khách, nên vài chỗ khác web/src/utils/labels.js.
export const BOOKING_STATUS = {
  pending: { label: 'Chờ duyệt', tone: 'amber' },
  confirmed: { label: 'Đã xếp lịch', tone: 'blue' },
  shot: { label: 'Đã chụp', tone: 'blue' },
  selecting: { label: 'Cần chọn ảnh', tone: 'violet' },
  editing: { label: 'Đang chỉnh ảnh', tone: 'blue' },
  reviewing: { label: 'Cần duyệt album', tone: 'violet' },
  approved: { label: 'Chờ bàn giao', tone: 'amber' },
  delivered: { label: 'Đã bàn giao', tone: 'green' },
  rejected: { label: 'Đã từ chối', tone: 'gray' },
  cancelled: { label: 'Đã hủy', tone: 'gray' },
};

export const PACKAGE_CATEGORY = {
  portrait: 'Chân dung',
  wedding: 'Ảnh cưới',
  family: 'Gia đình',
  event: 'Sự kiện',
  product: 'Sản phẩm',
};

export const SLOT_LABEL = { morning: 'Sáng', afternoon: 'Chiều', evening: 'Tối' };

export const LOCATION_LABEL = { studio: 'Tại studio', outdoor: 'Bên ngoài' };

export const POSITION_LABEL = { photographer: 'Thợ chụp', assistant: 'Trợ lý', makeup: 'Trang điểm' };

export const PAYMENT_TYPE = { deposit: 'Tiền cọc', payment: 'Thanh toán', refund: 'Hoàn tiền' };

export const PAYMENT_METHOD = { cash: 'Tiền mặt', bank_transfer: 'Chuyển khoản' };

export const PAYMENT_STATUS = {
  pending: { label: 'Chờ đối soát', tone: 'amber' },
  confirmed: { label: 'Đã nhận', tone: 'green' },
  rejected: { label: 'Đã từ chối', tone: 'gray' },
  voided: { label: 'Đã hủy', tone: 'gray' },
};
