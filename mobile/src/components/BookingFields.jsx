import { LOCATION_LABEL, SLOT_LABEL } from '../utils/labels';
import Choices from './Choices';
import DateField from './DateField';
import Notice from './Notice';
import TextField from './TextField';

// Các ô của biểu mẫu đặt lịch, dùng cho cả đặt mới và sửa đơn. onChange nhận phần thay đổi.
export default function BookingFields({ form, errors, onChange }) {
  const field = (name) => ({ value: form[name], error: errors[name], onChange: (value) => onChange({ [name]: value }) });
  const textField = (name) => {
    const { onChange: onChangeText, ...rest } = field(name);
    return { ...rest, onChangeText };
  };
  return (
    <>
      <Notice>Đây là thời gian bạn mong muốn. Studio sẽ xếp ekip và chốt giờ chính thức khi duyệt đơn.</Notice>
      <DateField label="Ngày chụp" {...field('preferredDate')} />
      <Choices label="Buổi" options={SLOT_LABEL} {...field('preferredSlot')} />
      <Choices label="Địa điểm" options={LOCATION_LABEL} {...field('locationType')} />
      {form.locationType === 'outdoor' && (
        <TextField label="Địa chỉ chụp" {...textField('address')} maxLength={300} />
      )}
      <TextField label="Số người" {...textField('peopleCount')} keyboardType="number-pad" maxLength={4} />
      <TextField label="Ghi chú (không bắt buộc)" {...textField('customerNote')} multiline maxLength={1000} />
    </>
  );
}
