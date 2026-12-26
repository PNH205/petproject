import SignedIn from '../auth/SignedIn';
import { MessageState } from '../components/States';

// Danh sách đơn được làm ở task 3.3.
export default function BookingsScreen() {
  return (
    <SignedIn prompt="Đăng nhập để theo dõi các đơn đặt lịch của bạn.">
      <MessageState title="Đơn của tôi" message="Các đơn đặt lịch sẽ hiển thị tại đây." />
    </SignedIn>
  );
}
