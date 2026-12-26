import { useNavigation } from '@react-navigation/native';
import Button from '../components/Button';
import { ErrorState, Loading, MessageState } from '../components/States';
import { useAuth } from './AuthProvider';

// Bọc nội dung chỉ dành cho khách đã đăng nhập. prompt là lý do nên đăng nhập, hiện khi chưa có phiên.
export default function SignedIn({ prompt, children }) {
  const { user, isRestoring, restoreError, reloadUser, endedBy, logout } = useAuth();
  const navigation = useNavigation();

  if (user) return children;
  if (isRestoring) return <Loading />;
  if (restoreError) {
    return (
      <ErrorState error={restoreError} onRetry={reloadUser}>
        <Button variant="secondary" onPress={logout}>Đăng xuất</Button>
      </ErrorState>
    );
  }
  const expired = endedBy === 'expired';
  return (
    <MessageState title={expired ? 'Phiên đăng nhập đã hết' : 'Bạn chưa đăng nhập'} message={prompt}>
      <Button onPress={() => navigation.navigate('Login')}>Đăng nhập</Button>
      <Button variant="secondary" onPress={() => navigation.navigate('Register')}>Tạo tài khoản</Button>
    </MessageState>
  );
}
