import Button from './Button';

export default function Pagination({ meta, onChange }) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.limit));
  if (pages === 1) return null;
  return (
    <nav className="pagination" aria-label="Phân trang">
      <span>Trang {meta.page}/{pages}</span>
      <Button variant="secondary" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>Trước</Button>
      <Button variant="secondary" disabled={meta.page >= pages} onClick={() => onChange(meta.page + 1)}>Sau</Button>
    </nav>
  );
}
