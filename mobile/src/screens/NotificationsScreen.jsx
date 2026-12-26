import SignedIn from '../auth/SignedIn';
import { MessageState } from '../components/States';

// Danh sách thông báo được làm ở task 3.7.
export default function NotificationsScreen() {
  return (
    <SignedIn prompt="Đăng nhập để nhận thông báo về đơn của bạn.">
      <MessageState title="Thông báo" message="Thông báo về đơn của bạn sẽ hiển thị tại đây." />
    </SignedIn>
  );
}
