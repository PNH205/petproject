import { today } from './format';

export const EMPTY_FORM = {
  preferredDate: '', preferredSlot: 'morning', locationType: 'studio', address: '', peopleCount: '1', customerNote: '',
};

export const toForm = (booking) => ({
  preferredDate: booking.preferredDate,
  preferredSlot: booking.preferredSlot,
  locationType: booking.locationType,
  address: booking.address ?? '',
  peopleCount: String(booking.peopleCount),
  customerNote: booking.customerNote ?? '',
});

// Dữ liệu gửi cho API. Chụp tại studio thì không gửi địa chỉ đã nhập dở.
export const toInput = ({ address, ...form }) => ({
  ...form,
  peopleCount: Number(form.peopleCount),
  customerNote: form.customerNote.trim(),
  ...(form.locationType === 'outdoor' && { address: address.trim() }),
});

// Báo sớm các lỗi backend cũng kiểm tra. Trả { tên ô: thông báo }, rỗng khi hợp lệ.
export function validate({ preferredDate, locationType, address, peopleCount }) {
  const errors = {};
  if (!preferredDate) errors.preferredDate = 'Vui lòng chọn ngày chụp';
  else if (preferredDate < today()) errors.preferredDate = 'Ngày chụp không được ở trong quá khứ';
  if (locationType === 'outdoor' && !address.trim()) errors.address = 'Địa chỉ là bắt buộc khi chụp bên ngoài';
  if (!/^\d{1,4}$/.test(peopleCount) || Number(peopleCount) < 1) errors.peopleCount = 'Số người phải là số từ 1 trở lên';
  return errors;
}
