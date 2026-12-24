import Button from './Button';

const className = (fullPage) => (fullPage ? 'state state-full' : 'state');

export function Loading({ label = 'Đang tải', fullPage }) {
  return (
    <div className={className(fullPage)} role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className={className(false)}>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

// children là nút phụ, đặt cạnh nút thử lại.
export function ErrorState({ error, onRetry, fullPage, children }) {
  return (
    <div className={className(fullPage)} role="alert">
      <h2>Không tải được dữ liệu</h2>
      <p>{error.message}</p>
      <div className="state-actions">
        <Button onClick={() => onRetry()}>Thử lại</Button>
        {children}
      </div>
    </div>
  );
}
