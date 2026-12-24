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

export const ROLE_LABEL = { admin: 'Quản trị viên', staff: 'Nhân viên', customer: 'Khách hàng' };
