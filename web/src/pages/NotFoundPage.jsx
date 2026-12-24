import { Link } from 'react-router';
import { EmptyState } from '../components/States';

export default function NotFoundPage() {
  return (
    <EmptyState title="Không tìm thấy trang">
      <Link to="/">Về trang chính</Link>
    </EmptyState>
  );
}
