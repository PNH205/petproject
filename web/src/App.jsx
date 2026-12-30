import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './auth/AuthProvider';
import RequireAuth from './auth/RequireAuth';
import AppLayout from './components/AppLayout';
import ForbiddenPage from './pages/ForbiddenPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import { appRoutes, homePath } from './routes';

function RoleRoute({ roles, children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (roles.includes(user.role)) return children;
  // "/" là trang chính của admin; vai trò khác mở "/" thì về trang chính của mình.
  return pathname === '/' ? <Navigate to={homePath(user.role)} replace /> : <ForbiddenPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          {appRoutes.map(({ path, roles, element }) => (
            <Route key={path} path={path} element={<RoleRoute roles={roles}>{element}</RoleRoute>} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
