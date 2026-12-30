import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { menuFor } from '../routes';
import { ROLE_LABEL } from '../utils/labels';
import NotificationBell from './NotificationBell';

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-head">
          <p className="brand">Photo Studio</p>
          <NotificationBell />
        </div>
        <nav aria-label="Menu chính">
          {menuFor(user.role).map(({ path, menu }) => <NavLink key={path} to={path} end={path === '/'}>{menu}</NavLink>)}
        </nav>
        <div className="account">
          <p className="account-name">{user.fullName}</p>
          <p className="account-role">{ROLE_LABEL[user.role]}</p>
          <button type="button" className="logout" onClick={logout}>Đăng xuất</button>
        </div>
      </aside>
      <main className="content"><Outlet /></main>
    </div>
  );
}
