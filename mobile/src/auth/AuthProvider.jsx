import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { api } from '../api/client';
import { endSession, getSession, startSession, subscribe } from '../api/session';

const ME_KEY = ['me'];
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

  // Hết phiên thì xóa mọi dữ liệu đã lưu đệm, để người đăng nhập sau không thấy đơn của người trước.
  // Truy vấn công khai như danh sách gói khai báo meta: { public: true } để được giữ lại.
  useEffect(() => {
    if (token) return;
    queryClient.removeQueries({ predicate: (query) => !query.meta?.public });
    queryClient.getMutationCache().clear();
    if (!endedBy) return; // Vừa mở ứng dụng và chưa đăng nhập: giữ ảnh bìa các gói.
    Image.clearMemoryCache();
    Image.clearDiskCache();
  }, [token, endedBy, queryClient]);

  async function enter({ token: newToken, user }) {
    queryClient.setQueryData(ME_KEY, user);
    await startSession(newToken);
  }

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials, { auth: false });
    if (data.user.role !== 'customer') {
      throw new Error('Tài khoản nhân viên và quản trị viên vui lòng dùng website Photo Studio.');
    }
    await enter(data);
  }

  async function register(form) {
    const { data } = await api.post('/auth/register', form, { auth: false });
    await enter(data);
  }

  async function updateProfile(form) {
    const { token: sentWith } = getSession();
    const { data } = await api.put('/auth/me', form);
    if (getSession().token === sentWith) queryClient.setQueryData(ME_KEY, data);
  }

  const value = {
    user: token ? (me.data ?? null) : null,
    isRestoring: Boolean(token) && !me.data && !me.isError,
    restoreError: token && !me.data ? me.error : null,
    reloadUser: me.refetch,
    endedBy,
    login,
    register,
    updateProfile,
    logout: () => endSession('logout'),
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
