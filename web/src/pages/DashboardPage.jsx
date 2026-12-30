import { Link, useSearchParams } from 'react-router';
import { useBookings, useStats } from '../api/bookings';
import Button from '../components/Button';
import Field from '../components/Field';
import { QueryState } from '../components/States';
import StatusBadge from '../components/StatusBadge';
import Table from '../components/Table';
import { formatDate, formatMoney, formatTime } from '../utils/format';
import { BOOKING_STATUS, LOCATION_LABEL, SLOT_LABEL } from '../utils/labels';
import { today } from '../utils/week';

const PREVIEW = 6;
const CLOSED = ['cancelled', 'rejected']; // Đơn đã hủy vẫn giữ giờ chụp cũ.

// Một nhóm việc cần admin xử lý. describe: hai dòng đầu của thẻ; tab: tab mở sẵn trong chi tiết đơn.
function TaskGroup({ title, empty, query, describe, tab, allLink }) {
  const { data = [], meta } = query.data ?? {};
  return (
    <section>
      <div className="group-head">
        <h2>{title}{meta?.total ? ` (${meta.total})` : ''}</h2>
        {allLink && meta?.total > data.length && <Link to={allLink}>Xem tất cả</Link>}
      </div>
      <QueryState query={query} empty={<p className="work-empty">{empty}</p>}>
        {({ data: bookings }) => (
          <ul className="work-list">
            {bookings.map((b) => {
              const [heading, detail] = describe(b);
              return (
                <li key={b._id}>
                  <Link to={`/bookings/${b._id}${tab ? `?tab=${tab}` : ''}`} state={{ from: '/' }}>
                    <span className="cell-title">{heading}</span>
                    <span>{detail}</span>
                    <span className="cell-note">{b.code}, {b.packageSnapshot.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
    </section>
  );
}

function TodayShoots() {
  const day = today();
  const query = useBookings(
    { from: day, to: day, limit: 100 },
    {
      select: ({ data }) => {
        const shoots = data.filter((b) => !CLOSED.includes(b.status)).sort((a, b) => a.startAt.localeCompare(b.startAt));
        return { data: shoots, meta: { total: shoots.length } };
      },
    }
  );
  return (
    <TaskGroup title="Buổi chụp hôm nay" empty="Hôm nay không có buổi chụp nào." query={query}
      describe={(b) => [
        `${formatTime(b.startAt)} đến ${formatTime(b.endAt)}, ${b.customer.fullName}`, b.address || LOCATION_LABEL[b.locationType],
      ]} />
  );
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && !Number.isNaN(Date.parse(value));

// Mặc định từ đầu tháng đến hôm nay; giá trị lạ trên thanh địa chỉ cũng về mặc định.
function readRange(searchParams) {
  const [from, to] = [searchParams.get('from'), searchParams.get('to')];
  return isDate(from) && isDate(to) ? { from, to } : { from: `${today().slice(0, 8)}01`, to: today() };
}

function Stats() {
  const [searchParams, setSearchParams] = useSearchParams();
  const range = readRange(searchParams);
  const query = useStats(range);
  const fieldErrors = query.error?.fieldErrors ?? {};
  const invalidRange = Object.keys(fieldErrors).length > 0;

  function submit(event) {
    event.preventDefault();
    setSearchParams(Object.fromEntries(new FormData(event.currentTarget)), { replace: true });
  }

  return (
    <section>
      <h2>Thống kê</h2>
      <form key={`${range.from}${range.to}`} className="range" onSubmit={submit}>
        <Field label="Từ ngày" type="date" name="from" required defaultValue={range.from} error={fieldErrors.from} />
        <Field label="Đến ngày" type="date" name="to" required defaultValue={range.to} error={fieldErrors.to} />
        <Button type="submit" variant="secondary">Xem</Button>
      </form>
      {!invalidRange && <QueryState query={query}>{({ data }) => <Overview {...data} />}</QueryState>}
    </section>
  );
}

function Overview({ bookings, revenue, topPackages }) {
  const totals = [
    ['Đơn mới', bookings.total],
    ['Đã thu', formatMoney(revenue.collected)],
    ['Đã hoàn', formatMoney(revenue.refunded)],
    ['Doanh thu', formatMoney(revenue.net)],
  ];
  const statuses = Object.keys(BOOKING_STATUS)
    .map((status) => ({ status, count: bookings.byStatus[status] }))
    .filter(({ count }) => count > 0);
  return (
    <div className="panel-stack">
      <div className="panel">
        <dl className="totals">
          {totals.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className="field-hint">Đơn tính theo ngày khách gửi. Tiền tính theo ngày xác nhận.</p>
      </div>
      {bookings.total > 0 && (
        <div className="panels">
          <Table caption="Số đơn theo trạng thái hiện tại" rows={statuses} rowKey={(row) => row.status}
            columns={[
              { key: 'status', header: 'Trạng thái hiện tại', render: (row) => <StatusBadge status={row.status} /> },
              { key: 'count', header: 'Số đơn', align: 'right' },
            ]} />
          <Table caption="Gói được đặt nhiều nhất" rows={topPackages} rowKey={(row) => row.packageId}
            columns={[
              { key: 'name', header: 'Gói được đặt nhiều nhất' },
              { key: 'bookingCount', header: 'Số đơn', align: 'right' },
            ]} />
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const pending = useBookings({ status: 'pending', limit: PREVIEW });
  const payments = useBookings({ pendingPayment: true, limit: 100 });
  const approved = useBookings({ status: 'approved', limit: PREVIEW });
  return (
    <>
      <h1>Tổng quan</h1>
      <div className="work">
        <TodayShoots />
        <TaskGroup title="Đơn chờ duyệt" empty="Không có đơn nào chờ duyệt." query={pending} allLink="/bookings?status=pending"
          describe={(b) => [b.customer.fullName, `Mong muốn ${formatDate(b.preferredDate)}, buổi ${SLOT_LABEL[b.preferredSlot].toLowerCase()}`]} />
        <TaskGroup title="Khoản chờ đối soát" empty="Không có khoản nào chờ đối soát." query={payments} tab="payments"
          describe={(b) => [b.customer.fullName, 'Khách báo đã chuyển khoản']} />
        <TaskGroup title="Đơn chờ bàn giao" empty="Không có đơn nào chờ bàn giao." query={approved} allLink="/bookings?status=approved"
          describe={(b) => [
            b.customer.fullName, b.payment.remaining > 0 ? `Còn thiếu ${formatMoney(b.payment.remaining)}` : 'Đã trả đủ, có thể bàn giao',
          ]} />
        <Stats />
      </div>
    </>
  );
}
