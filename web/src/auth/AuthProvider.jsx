import { createContext, useContext, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { endSession, getSession, startSession, subscribe } from '../api/session';

const ME_KEY = ['me'];
const WEB_ROLES = ['admin', 'staff'];
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { token, endedBy } = useSyncExternalStore(subscribe, getSession);
  const me = useQuery({
    queryKey: ME_KEY,
    queryFn: async ({ signal }) => (await api.get('/auth/me', { signal })).data,
    enabled: Boolean(token),
  });

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials, { auth: false });
    if (!WEB_ROLES.includes(data.user.role)) {
      throw new Error('Tài khoản khách hàng vui lòng dùng ứng dụng Photo Studio trên điện thoại.');
    }
    queryClient.clear(); // Không để người sau thấy dữ liệu của người trước.
    queryClient.setQueryData(ME_KEY, data.user);
    startSession(data.token);
  }

  const value = {
    user: token ? (me.data ?? null) : null,
    isRestoring: Boolean(token) && !me.data && !me.isError,
    restoreError: token && !me.data ? me.error : null,
    retryRestore: me.refetch,
    endedBy,
    login,
    logout: () => endSession('logout'),
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
