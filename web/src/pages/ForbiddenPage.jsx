import { Link } from 'react-router';
import { EmptyState } from '../components/States';

export default function ForbiddenPage() {
  return (
    <EmptyState title="Bạn không có quyền xem trang này">
      <Link to="/">Về trang chính</Link>
    </EmptyState>
  );
}
