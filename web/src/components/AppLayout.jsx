import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { menuFor } from '../routes';
import { ROLE_LABEL } from '../utils/labels';

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="layout">
      <aside className="sidebar">
        <p className="brand">Photo Studio</p>
        <nav aria-label="Menu chính">
          {menuFor(user.role).map(({ path, menu }) => <NavLink key={path} to={path}>{menu}</NavLink>)}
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
