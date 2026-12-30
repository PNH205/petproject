// tone quyết định màu của nhãn, xem .badge trong styles.css.
export const BOOKING_STATUS = {
  pending: { label: 'Chờ duyệt', tone: 'amber' },
  confirmed: { label: 'Đã xếp lịch', tone: 'blue' },
  shot: { label: 'Đã chụp', tone: 'blue' },
  selecting: { label: 'Khách chọn ảnh', tone: 'violet' },
  editing: { label: 'Đang chỉnh ảnh', tone: 'blue' },
  reviewing: { label: 'Khách duyệt album', tone: 'violet' },
  approved: { label: 'Chờ bàn giao', tone: 'amber' },
  delivered: { label: 'Đã bàn giao', tone: 'green' },
  rejected: { label: 'Đã từ chối', tone: 'gray' },
  cancelled: { label: 'Đã hủy', tone: 'gray' },
};

export const PAYMENT_STATUS = {
  pending: { label: 'Chờ đối soát', tone: 'amber' },
  confirmed: { label: 'Đã nhận', tone: 'green' },
  rejected: { label: 'Đã từ chối', tone: 'gray' },
  voided: { label: 'Đã hủy', tone: 'gray' },
};

export const PAYMENT_TYPE = { deposit: 'Tiền cọc', payment: 'Thanh toán', refund: 'Hoàn tiền' };

export const PAYMENT_METHOD = { cash: 'Tiền mặt', bank_transfer: 'Chuyển khoản' };

export const PACKAGE_CATEGORY = {
  portrait: 'Chân dung',
  wedding: 'Ảnh cưới',
  family: 'Gia đình',
  event: 'Sự kiện',
  product: 'Sản phẩm',
};

export const POSITION_LABEL = {
  photographer: 'Thợ chụp',
  assistant: 'Trợ lý',
  makeup: 'Trang điểm',
  editor: 'Chỉnh ảnh',
};

// Các vị trí trong ekip; người chỉnh ảnh không đi chụp.
export const CREW_POSITIONS = ['photographer', 'assistant', 'makeup'];

// Các việc được ghi trong nhật ký của đơn.
export const LOG_ACTION = {
  create: 'Gửi yêu cầu chụp',
  confirm: 'Duyệt đơn',
  reject: 'Từ chối đơn',
  cancel: 'Hủy đơn',
  reschedule: 'Đổi lịch hoặc ekip',
  change_editor: 'Đổi người chỉnh ảnh',
  mark_shot: 'Đánh dấu đã chụp xong',
  publish_draft: 'Gửi album nháp',
  submit_selection: 'Gửi danh sách ảnh đã chọn',
  reopen_selection: 'Mở lại chọn ảnh',
  publish_final: 'Gửi album hoàn thiện',
  request_revision: 'Yêu cầu sửa ảnh',
  approve: 'Xác nhận album',
  deliver: 'Bàn giao',
  payment_claim: 'Báo đã chuyển khoản',
  payment_record: 'Ghi khoản tiền',
  payment_confirm: 'Xác nhận đã nhận tiền',
  payment_reject: 'Từ chối khoản chuyển khoản',
  payment_void: 'Hủy khoản tiền',
};

export const SLOT_LABEL = { morning: 'Sáng', afternoon: 'Chiều', evening: 'Tối' };

export const LOCATION_LABEL = { studio: 'Tại studio', outdoor: 'Bên ngoài' };

export const ROLE_LABEL = { admin: 'Quản trị viên', staff: 'Nhân viên', customer: 'Khách hàng' };
