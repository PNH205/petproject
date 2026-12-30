import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { useBooking } from '../api/bookings';
import { usePhotoUploads } from '../api/photos';
import { useAuth } from '../auth/AuthProvider';
import Button from '../components/Button';
import LeaveGuard from '../components/LeaveGuard';
import { QueryState } from '../components/States';
import StatusBadge, { PaymentBadge } from '../components/StatusBadge';
import { formatMoney } from '../utils/format';
import { BookingReasonDialog, ChangeEditorDialog, RescheduleDialog, StepDialog } from './BookingDialogs';
import BookingInfoTab from './BookingInfoTab';
import BookingLogsTab from './BookingLogsTab';
import BookingPaymentsTab from './BookingPaymentsTab';
import BookingPhotosTab from './BookingPhotosTab';

const TABS = [
  { key: 'info', label: 'Thông tin', roles: ['admin', 'staff'] },
  { key: 'photos', label: 'Ảnh', roles: ['admin', 'staff'] },
  { key: 'payments', label: 'Thanh toán', roles: ['admin'] },
  { key: 'logs', label: 'Nhật ký', roles: ['admin', 'staff'] },
];
const CANCELLABLE = ['pending', 'confirmed'];
const REASON_DIALOGS = ['reject', 'cancel', 'reopen-selection'];
const STEP_DIALOGS = ['mark-shot', 'publish-draft', 'publish-final', 'deliver'];

function BookingDetail({ booking }) {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [dialog, setDialog] = useState(null); // REASON_DIALOGS, STEP_DIALOGS, 'reschedule' hoặc 'editor'
  const uploads = usePhotoUploads(booking._id);
  const closeDialog = () => setDialog(null);
  const tabs = TABS.filter((t) => t.roles.includes(user.role));
  const tab = tabs.find((t) => t.key === searchParams.get('tab')) ?? tabs[0];
  const { customer } = booking;
  const isAdmin = user.role === 'admin';
  const canMarkShot = booking.status === 'confirmed' && (isAdmin || booking.crew.some((m) => m.staffId === user._id));

  return (
    <>
      <header className="booking-head">
        <div>
          <div className="booking-title">
            <h1>{booking.code}</h1>
            <StatusBadge status={booking.status} />
            <PaymentBadge payment={booking.payment} />
          </div>
          <p>{customer.fullName}, <a href={`tel:${customer.phone}`}>{customer.phone}</a>, <a href={`mailto:${customer.email}`}>{customer.email}</a></p>
          <p>Gói {booking.packageSnapshot.name}, tổng tiền {formatMoney(booking.totalAmount)}</p>
        </div>
        <div className="row-actions">
          {isAdmin && CANCELLABLE.includes(booking.status) && (
            <Button variant="secondary" onClick={() => setDialog('cancel')}>Hủy đơn</Button>
          )}
          {canMarkShot && <Button onClick={() => setDialog('mark-shot')}>Đã chụp xong</Button>}
          {isAdmin && booking.status === 'approved' && (
            <>
              {booking.payment.remaining > 0 && <span>Còn thiếu {formatMoney(booking.payment.remaining)}</span>}
              <Button disabled={booking.payment.remaining > 0} onClick={() => setDialog('deliver')}>Bàn giao</Button>
            </>
          )}
        </div>
      </header>
      {booking.closeReason && <p className="notice">Lý do: {booking.closeReason}</p>}
      <nav className="tabs" aria-label="Nội dung đơn">
        {tabs.map((t) => (
          <Link key={t.key} to={`?tab=${t.key}`} replace state={location.state} aria-current={t === tab ? 'page' : undefined}>{t.label}</Link>
        ))}
      </nav>
      {tab.key === 'info' && <BookingInfoTab booking={booking} onOpenDialog={setDialog} />}
      {tab.key === 'photos' && <BookingPhotosTab booking={booking} uploads={uploads} onOpenDialog={setDialog} />}
      {tab.key === 'payments' && <BookingPaymentsTab booking={booking} />}
      {tab.key === 'logs' && <BookingLogsTab booking={booking} />}
      <LeaveGuard active={uploads.busy} title="Rời trang khi đang tải ảnh?">
        <p>Các ảnh chưa tải xong sẽ bị hủy. Ảnh đã tải xong vẫn được giữ.</p>
      </LeaveGuard>
      {STEP_DIALOGS.includes(dialog) && <StepDialog booking={booking} action={dialog} onClose={closeDialog} />}
      {REASON_DIALOGS.includes(dialog) && <BookingReasonDialog booking={booking} action={dialog} onClose={closeDialog} />}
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
