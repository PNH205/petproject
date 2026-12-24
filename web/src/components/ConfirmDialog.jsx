import { useEffect, useId, useRef } from 'react';
import Button from './Button';

// children là phần giải thích, có thể chứa ô nhập lý do. Đang xử lý thì không đóng được.
export default function ConfirmDialog({ open, title, children, confirmLabel = 'Xác nhận', danger = false, loading = false, onConfirm, onClose }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (open) ref.current.showModal();
    else ref.current.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Để `open` của component cha quyết định việc đóng, kể cả khi bấm Esc.
        event.preventDefault();
        if (!loading) onClose();
      }}
      onClose={() => {
        // Chrome vẫn tự đóng khi bấm Esc nhiều lần liên tiếp.
        if (open) onClose();
      }}
    >
      {open && (
        <form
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
