import { Link, useLocation, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useSchedules } from '../api/bookings';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import Button from '../components/Button';
import { EmptyState, QueryState } from '../components/States';
import { formatDate, formatRange, formatTime } from '../utils/format';
import { LOCATION_LABEL, POSITION_LABEL } from '../utils/labels';
import { addDays, daysOfWeek, readWeek, today } from '../utils/week';

const isOnDay = (shift, day) => new Date(shift.startAt) < day.endAt && new Date(shift.endAt) > day.startAt;

// Giờ của ca trong một ngày; ca kéo qua nửa đêm chỉ ghi phần thuộc ngày đó.
function timeOnDay({ startAt, endAt }, day) {
  const startsBefore = new Date(startAt) < day.startAt;
  const endsAfter = new Date(endAt) > day.endAt;
  if (new Date(startAt) <= day.startAt && new Date(endAt) >= day.endAt) return 'Cả ngày';
  if (startsBefore) return `Đến ${formatTime(endAt)}`;
  if (endsAfter) return `Từ ${formatTime(startAt)}`;
  return `${formatTime(startAt)}–${formatTime(endAt)}`;
}

function Shift({ shift, day }) {
  const location = useLocation();
  const time = <span className="shift-time">{timeOnDay(shift, day)}</span>;
  const range = formatRange(shift.startAt, shift.endAt);
  if (shift.type === 'day_off') {
    return (
      <div className="shift shift-off" title={range}>
        {time}
        <span>Nghỉ</span>
        {shift.note && <span>{shift.note}</span>}
      </div>
    );
  }
  const { booking } = shift;
  return (
    <Link className="shift" to={`/bookings/${shift.bookingId}`} state={{ from: location.pathname + location.search }}
      title={`${range}, ${booking.address || LOCATION_LABEL[booking.locationType]}`}>
      {time}
      <span>{booking.code}</span>
      <span>{POSITION_LABEL[shift.position]}</span>
    </Link>
  );
}

// own: lịch của một mình người đang xem, trên điện thoại chuyển thành danh sách theo ngày.
function WeekGrid({ staff, shifts, days, own }) {
  const current = today();
  const dayClass = (day) => (day.ymd === current ? 'is-today' : undefined);
  return (
    <div className="table-wrap" role="region" aria-label="Lịch tuần" tabIndex={0}>
      <table className={own ? 'week week-own' : 'week'}>
        <caption className="sr-only">Lịch từ {formatDate(days[0].ymd)} đến {formatDate(days[6].ymd)}</caption>
        <thead>
          <tr>
            <th scope="col">Nhân viên</th>
            {days.map((day) => (
              <th key={day.ymd} scope="col" className={dayClass(day)} aria-current={day.ymd === current ? 'date' : undefined}>
                {day.label}<br />{formatDate(day.ymd).slice(0, 5)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {staff.map((person) => (
            <tr key={person._id}>
              <th scope="row">{person.fullName}{!person.isActive && ' (đã khóa)'}</th>
              {days.map((day) => (
                <td key={day.ymd} className={dayClass(day)} data-day={`${day.label}, ${formatDate(day.ymd)}`}>
                  {/* Backend đã xếp ca theo giờ bắt đầu. */}
                  {shifts
                    .filter((shift) => shift.staffId === person._id && isOnDay(shift, day))
                    .map((shift) => <Shift key={shift._id} shift={shift} day={day} />)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Tuần không có ca nào vẫn hiện lưới, vì ô trống nghĩa là rảnh.
function WeekShifts({ days, children }) {
  const shifts = useSchedules({ from: days[0].ymd, to: days[6].ymd });
  return <QueryState query={shifts} empty={children([])}>{({ data }) => children(data)}</QueryState>;
}

export default function SchedulePage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const monday = readWeek(searchParams.get('week'));
  const days = daysOfWeek(monday);
  const staffId = searchParams.get('staffId') ?? '';

  const staff = useQuery({
    queryKey: ['users', 'schedule-rows'],
    queryFn: ({ signal }) => api.get('/users', { params: { role: 'staff', limit: 100 }, signal }),
    select: (payload) => ({ ...payload, data: payload.data.toSorted((a, b) => a.fullName.localeCompare(b.fullName, 'vi')) }),
    enabled: isAdmin,
  });
  const selected = staff.data?.data.find((person) => person._id === staffId);

  // Tuần này và "mọi nhân viên" là mặc định nên không ghi lên URL.
  function show(next) {
    const { week, staffId: person } = { week: monday, staffId: selected?._id, ...next };
    setSearchParams({ ...(week !== readWeek() && { week }), ...(person && { staffId: person }) });
  }

  // Nhân viên đã khóa chỉ hiện khi còn ca trong tuần hoặc được chọn đích danh.
  const rowsFor = (people, shifts) =>
    selected ? [selected] : people.filter((p) => p.isActive || shifts.some((shift) => shift.staffId === p._id));

  return (
    <>
      <h1>Lịch ekip</h1>
      <div className="week-bar">
        <Button variant="secondary" onClick={() => show({ week: addDays(monday, -7) })}>Tuần trước</Button>
        <Button variant="secondary" onClick={() => show({ week: readWeek() })}>Tuần này</Button>
        <Button variant="secondary" onClick={() => show({ week: addDays(monday, 7) })}>Tuần sau</Button>
        <h2 aria-live="polite">{formatDate(days[0].ymd)} đến {formatDate(days[6].ymd)}</h2>
        {isAdmin && (
          <select className="control" aria-label="Lọc theo nhân viên" value={selected?._id ?? ''} onChange={(event) => show({ staffId: event.target.value })}>
            <option value="">Mọi nhân viên</option>
            {staff.data?.data.map((p) => <option key={p._id} value={p._id}>{p.fullName}{!p.isActive && ' (đã khóa)'}</option>)}
          </select>
        )}
      </div>
      {isAdmin ? (
        <QueryState query={staff} empty={<EmptyState title="Không có nhân viên nào"><Link to="/users">Thêm nhân viên</Link></EmptyState>}>
          {({ data }) => (
            <WeekShifts days={days}>{(shifts) => <WeekGrid staff={rowsFor(data, shifts)} shifts={shifts} days={days} />}</WeekShifts>
          )}
        </QueryState>
      ) : (
        <WeekShifts days={days}>{(shifts) => <WeekGrid staff={[user]} shifts={shifts} days={days} own />}</WeekShifts>
      )}
    </>
  );
}
