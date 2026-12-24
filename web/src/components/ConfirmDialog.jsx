import { useId, useLayoutEffect, useRef } from 'react';
import Button from './Button';

// children là phần giải thích, có thể chứa ô nhập lý do. Đang xử lý thì không đóng được.
// Biểu mẫu nhiều ô thì dùng FormDialog.
export default function ConfirmDialog({ open, title, children, confirmLabel = 'Xác nhận', danger = false, loading = false, wide = false, noValidate = false, onConfirm, onClose }) {
  const ref = useRef(null);
  const titleId = useId();

  // Layout effect để hộp thoại đóng trước khi bị gỡ khỏi trang, nhờ đó tiêu điểm về lại nút đã mở nó.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={wide ? 'dialog dialog-wide' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Để `open` của component cha quyết định việc đóng, kể cả khi bấm Esc.
        event.preventDefault();
        if (!loading) onClose();
      }}
      onClose={() => {
        // Chrome vẫn tự đóng khi bấm Esc nhiều lần liên tiếp. Sự kiện đến trễ, khi đã mở lại thì bỏ qua.
        if (open && ref.current && !ref.current.open) onClose();
      }}
    >
      {open && (
        <form
          noValidate={noValidate}
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm();
          }}
        >
          <h2 id={titleId}>{title}</h2>
          <div className="dialog-body">{children}</div>
          <div className="dialog-actions">
            <Button variant="secondary" onClick={onClose} disabled={loading}>Quay lại</Button>
            <Button type="submit" variant={danger ? 'danger' : 'primary'} loading={loading}>{confirmLabel}</Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
