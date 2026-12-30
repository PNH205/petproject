import { matchPath } from 'react-router';
import BookingDetailPage from './pages/BookingDetailPage';
import BookingsPage from './pages/BookingsPage';
import DashboardPage from './pages/DashboardPage';
import MyWorkPage from './pages/MyWorkPage';
import PackagesPage from './pages/PackagesPage';
import SchedulePage from './pages/SchedulePage';
import UsersPage from './pages/UsersPage';

// Nguồn duy nhất cho đường dẫn, quyền xem và thanh bên. Route không có `menu` thì không hiện trên thanh bên.
export const appRoutes = [
  { path: '/', roles: ['admin'], menu: 'Tổng quan', element: <DashboardPage /> },
  { path: '/my-work', roles: ['staff'], menu: 'Việc của tôi', element: <MyWorkPage /> },
  { path: '/bookings', roles: ['admin', 'staff'], menu: 'Đơn', element: <BookingsPage /> },
  { path: '/bookings/:id', roles: ['admin', 'staff'], element: <BookingDetailPage /> },
  { path: '/schedule', roles: ['admin', 'staff'], menu: 'Lịch', element: <SchedulePage /> },
  { path: '/packages', roles: ['admin'], menu: 'Gói chụp', element: <PackagesPage /> },
  { path: '/users', roles: ['admin'], menu: 'Tài khoản', element: <UsersPage /> },
];

export const homePath = (role) => (role === 'admin' ? '/' : '/my-work');

export const menuFor = (role) => appRoutes.filter((r) => r.menu && r.roles.includes(role));

// Trang mở sau khi đăng nhập: trang đang định vào nếu vai trò này xem được, ngược lại là trang chính.
export function landingPath(role, from) {
  const pathname = from?.split('?')[0];
  const allowed =
    pathname && appRoutes.some((r) => r.roles.includes(role) && matchPath(r.path, pathname));
  return allowed ? from : homePath(role);
}
