import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { useBooking } from '../api/bookings';
import { useAuth } from '../auth/AuthProvider';
import Button from '../components/Button';
import { EmptyState, QueryState } from '../components/States';
import StatusBadge from '../components/StatusBadge';
import { formatMoney } from '../utils/format';
import { ChangeEditorDialog, CloseBookingDialog, RescheduleDialog } from './BookingDialogs';
import BookingInfoTab from './BookingInfoTab';

// Tab Ảnh làm ở task 2.5, Thanh toán ở 2.6, Nhật ký ở 2.7.
const TABS = [
  { key: 'info', label: 'Thông tin', roles: ['admin', 'staff'] },
  { key: 'photos', label: 'Ảnh', roles: ['admin', 'staff'] },
  { key: 'payments', label: 'Thanh toán', roles: ['admin'] },
];
const CANCELLABLE = ['pending', 'confirmed'];

function BookingDetail({ booking }) {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [dialog, setDialog] = useState(null); // 'reject', 'cancel', 'reschedule' hoặc 'editor'
  const closeDialog = () => setDialog(null);
  const tabs = TABS.filter((t) => t.roles.includes(user.role));
  const tab = tabs.find((t) => t.key === searchParams.get('tab')) ?? tabs[0];
  const { customer } = booking;

  return (
    <>
      <header className="booking-head">
        <div>
          <div className="booking-title">
            <h1>{booking.code}</h1>
            <StatusBadge status={booking.status} />
          </div>
          <p>{customer.fullName}, <a href={`tel:${customer.phone}`}>{customer.phone}</a>, <a href={`mailto:${customer.email}`}>{customer.email}</a></p>
          <p>Gói {booking.packageSnapshot.name}, tổng tiền {formatMoney(booking.totalAmount)}</p>
        </div>
        {user.role === 'admin' && CANCELLABLE.includes(booking.status) && (
          <Button variant="secondary" onClick={() => setDialog('cancel')}>Hủy đơn</Button>
        )}
      </header>
      {booking.closeReason && <p className="notice">Lý do: {booking.closeReason}</p>}
      <nav className="tabs" aria-label="Nội dung đơn">
        {tabs.map((t) => (
          <Link key={t.key} to={`?tab=${t.key}`} replace state={location.state} aria-current={t === tab ? 'page' : undefined}>{t.label}</Link>
        ))}
      </nav>
      {tab.key === 'info' ? (
        <BookingInfoTab booking={booking} onOpenDialog={setDialog} />
      ) : (
        <EmptyState title="Phần này đang được xây dựng" />
      )}
      {(dialog === 'reject' || dialog === 'cancel') && <CloseBookingDialog booking={booking} action={dialog} onClose={closeDialog} />}
      {dialog === 'reschedule' && <RescheduleDialog booking={booking} onClose={closeDialog} />}
      {dialog === 'editor' && <ChangeEditorDialog booking={booking} onClose={closeDialog} />}
    </>
  );
}

export default function BookingDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const query = useBooking(id);
  return (
    <>
      {/* Trang danh sách gửi kèm địa chỉ của nó để quay lại đúng bộ lọc. */}
      <Link className="back-link" to={location.state?.from ?? '/bookings'}>Quay lại</Link>
      <QueryState query={query}>{({ data }) => <BookingDetail key={data._id} booking={data} />}</QueryState>
    </>
  );
}
