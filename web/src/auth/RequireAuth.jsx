import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import Button from '../components/Button';
import { ErrorState, Loading } from '../components/States';

export default function RequireAuth() {
  const { user, isRestoring, restoreError, retryRestore, endedBy, logout } = useAuth();
  const location = useLocation();

  if (isRestoring) return <Loading label="Đang mở phiên đăng nhập" fullPage />;
  if (restoreError) {
    return (
      <ErrorState error={restoreError} onRetry={retryRestore} fullPage>
        <Button variant="secondary" onClick={logout}>Đăng xuất</Button>
      </ErrorState>
    );
  }
  if (!user) {
    // Tự đăng xuất thì lần đăng nhập sau bắt đầu từ trang chính, không quay lại trang cũ.
    const from = endedBy === 'logout' ? undefined : location.pathname + location.search;
    return <Navigate to="/login" state={{ from }} replace />;
  }
  return <Outlet />;
}
