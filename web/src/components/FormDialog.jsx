import { useEffect, useRef } from 'react';
import ConfirmDialog from './ConfirmDialog';

// Biểu mẫu trong hộp thoại. Backend là nơi kiểm tra dữ liệu, nên tắt kiểm tra sẵn có của trình duyệt.
// fieldErrors là lỗi đã hiện tại từng ô; không có ô nào thì lỗi hiện ở cuối biểu mẫu.
export default function FormDialog({ error, fieldErrors = {}, confirmLabel = 'Lưu', children, ...props }) {
  const bodyRef = useRef(null);

  useEffect(() => {
    if (error) bodyRef.current.querySelector('[aria-invalid="true"]')?.focus();
  }, [error]);

  const showNotice = error && !Object.values(fieldErrors).some(Boolean);
  return (
    <ConfirmDialog open wide noValidate confirmLabel={confirmLabel} {...props}>
      <div ref={bodyRef} className="dialog-body">
        {children}
        {showNotice && <p className="notice notice-error" role="alert">{error.message}</p>}
      </div>
    </ConfirmDialog>
  );
}
