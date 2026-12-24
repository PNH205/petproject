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

// Chọn trạng thái theo kết quả của useQuery: đang tải, lỗi, trống hoặc có dữ liệu.
// empty là phần hiện khi danh sách rỗng; children là hàm nhận dữ liệu.
export function QueryState({ query, empty, children }) {
  const { data, error, isFetching, refetch } = query;
  // Dữ liệu cũ không còn giá trị khi backend báo không tìm thấy, ví dụ nhân viên vừa bị rút khỏi đơn.
  if (data && error?.status !== 404) return data.data.length === 0 ? empty : children(data);
  if (error && !isFetching) return <ErrorState error={error} onRetry={refetch} />;
  return <Loading />;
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
