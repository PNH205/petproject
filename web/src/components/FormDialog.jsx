import { useFocusInvalid } from '../utils/useFocusInvalid';
import ConfirmDialog from './ConfirmDialog';
import ErrorNotice from './ErrorNotice';

// Biểu mẫu trong hộp thoại. Backend là nơi kiểm tra dữ liệu, nên tắt kiểm tra sẵn có của trình duyệt.
// fieldErrors là lỗi đã hiện tại từng ô; không có ô nào thì lỗi hiện ở cuối biểu mẫu.
export default function FormDialog({ error, fieldErrors = {}, confirmLabel = 'Lưu', children, ...props }) {
  const bodyRef = useFocusInvalid(error);
  const showNotice = error && !Object.values(fieldErrors).some(Boolean);
  return (
    <ConfirmDialog open wide noValidate confirmLabel={confirmLabel} {...props}>
      <div ref={bodyRef} className="dialog-body">
        {children}
        {showNotice && <ErrorNotice error={error} />}
      </div>
    </ConfirmDialog>
  );
}
