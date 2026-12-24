import { useAuth } from '../auth/AuthProvider';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import Button from '../components/Button';
import ErrorNotice from '../components/ErrorNotice';
import { formatDate, formatDateTime, formatDuration, formatMoney, formatRange } from '../utils/format';
import { CREW_POSITIONS, LOCATION_LABEL, POSITION_LABEL, SLOT_LABEL } from '../utils/labels';
import { useFocusInvalid } from '../utils/useFocusInvalid';
import ScheduleFields, { useScheduleForm } from './ScheduleFields';

const EDITOR_STATUSES = ['confirmed', 'shot', 'selecting', 'editing', 'reviewing'];

const crewNames = (crew, position) =>
  crew.filter((m) => m.position === position).map((m) => m.staff.fullName).join(', ');

// items: [nhãn, nội dung]
function Facts({ items }) {
  return (
    <dl className="facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || '–'}</dd>
        </div>
      ))}
    </dl>
  );
}

function ConfirmPanel({ booking, onOpenDialog }) {
  const form = useScheduleForm(booking);
  const confirm = useBookingAction({
    mutationFn: async () => api.post(`/bookings/${booking._id}/confirm`, form.toPayload()),
    success: `Đã duyệt đơn ${booking.code}`,
  });
  const formRef = useFocusInvalid(confirm.error);
  const fieldErrors = confirm.error?.fieldErrors ?? {};
  return (
    <section className="panel">
      <h2>Xếp lịch</h2>
      <form ref={formRef} className="panel-form" noValidate
        onSubmit={(event) => {
          event.preventDefault();
          confirm.mutate();
        }}
      >
        <ScheduleFields form={form} fieldErrors={fieldErrors} />
        {confirm.error && !Object.keys(fieldErrors).length && <ErrorNotice error={confirm.error} />}
        <div className="panel-actions">
          <Button variant="secondary" disabled={confirm.isPending} onClick={() => onOpenDialog('reject')}>Từ chối</Button>
          <Button type="submit" loading={confirm.isPending}>Duyệt đơn</Button>
        </div>
      </form>
    </section>
  );
}

function SchedulePanel({ booking, isAdmin, onOpenDialog }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Lịch chụp</h2>
        {isAdmin && booking.status === 'confirmed' && (
          <Button variant="secondary" onClick={() => onOpenDialog('reschedule')}>Đổi lịch</Button>
        )}
      </div>
      <Facts
        items={[
          ['Thời gian', formatRange(booking.startAt, booking.endAt)],
          ...CREW_POSITIONS.map((position) => [POSITION_LABEL[position], crewNames(booking.crew, position)]).filter(([, names]) => names),
          ['Chỉnh ảnh', booking.editor?.fullName],
        ]}
      />
      {isAdmin && EDITOR_STATUSES.includes(booking.status) && (
        <div><Button variant="secondary" onClick={() => onOpenDialog('editor')}>Đổi người chỉnh ảnh</Button></div>
      )}
    </section>
  );
}

export default function BookingInfoTab({ booking, onOpenDialog }) {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const pkg = booking.packageSnapshot;
  return (
    <div className="panels">
      <div className="panel-stack">
        <section className="panel">
          <h2>Khách mong muốn</h2>
          <Facts
            items={[
              ['Ngày', formatDate(booking.preferredDate)],
              ['Buổi', SLOT_LABEL[booking.preferredSlot]],
              ['Địa điểm', LOCATION_LABEL[booking.locationType]],
              ...(booking.address ? [['Địa chỉ', booking.address]] : []),
              ['Số người', booking.peopleCount],
              ['Ghi chú', booking.customerNote],
              ['Gửi lúc', formatDateTime(booking.createdAt)],
            ]}
          />
        </section>
        <section className="panel">
          <h2>Gói chụp</h2>
          <Facts
            items={[
              ['Tên gói', pkg.name],
              ['Giá gói', formatMoney(pkg.price)],
              ['Thời lượng', formatDuration(pkg.durationMinutes)],
              ['Ảnh đi kèm', `${pkg.includedPhotos} ảnh, thêm ${formatMoney(pkg.extraPhotoPrice)}/ảnh`],
              ['Lượt sửa', `Đã dùng ${booking.revisionCount}/${pkg.maxRevisions}`],
            ]}
          />
        </section>
      </div>
      {isAdmin && booking.status === 'pending' && <ConfirmPanel booking={booking} onOpenDialog={onOpenDialog} />}
      {booking.startAt && <SchedulePanel booking={booking} isAdmin={isAdmin} onOpenDialog={onOpenDialog} />}
    </div>
  );
}
