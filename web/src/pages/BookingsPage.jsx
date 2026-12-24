import { Link, useLocation, useSearchParams } from 'react-router';
import { useBookings } from '../api/bookings';
import Button from '../components/Button';
import Pagination from '../components/Pagination';
import { EmptyState, QueryState } from '../components/States';
import StatusBadge, { PaymentBadge } from '../components/StatusBadge';
import Table from '../components/Table';
import { formatDate, formatMoney, formatTime } from '../utils/format';
import { BOOKING_STATUS, SLOT_LABEL } from '../utils/labels';
import { readPage } from '../utils/pageParam';

export default function BookingsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = Object.hasOwn(BOOKING_STATUS, searchParams.get('status') ?? '') ? searchParams.get('status') : '';
  const q = searchParams.get('q')?.trim().slice(0, 100) ?? '';
  const page = readPage(searchParams);
  const bookings = useBookings({ status, q, page });

  // Đổi bộ lọc thì về trang 1; giá trị trống không ghi lên URL.
  function setFilters(next) {
    setSearchParams(Object.fromEntries(Object.entries({ status, q, ...next }).filter(([, value]) => value)));
  }

  const columns = [
    {
      key: 'code',
      header: 'Mã đơn',
      render: (b) => (
        <Link className="cell-title nowrap" to={`/bookings/${b._id}`} state={{ from: location.pathname + location.search }}>{b.code}</Link>
      ),
    },
    {
      key: 'customer',
      header: 'Khách hàng',
      render: (b) => (
        <>
          <p>{b.customer.fullName}</p>
          <p className="cell-note">{b.customer.phone}</p>
        </>
      ),
    },
    {
      key: 'package',
      header: 'Gói chụp',
      render: (b) => (
        <>
          <p>{b.packageSnapshot.name}</p>
          <p className="cell-note">{formatMoney(b.totalAmount)}</p>
        </>
      ),
    },
    {
      key: 'time',
      header: 'Ngày chụp',
      render: (b) => (
        <div className="nowrap">
          <p>{formatDate(b.startAt ?? b.preferredDate)}</p>
          <p className="cell-note">{b.startAt ? `${formatTime(b.startAt)} đến ${formatTime(b.endAt)}` : `Mong muốn, ${SLOT_LABEL[b.preferredSlot].toLowerCase()}`}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Trạng thái', render: (b) => <div className="badges"><StatusBadge status={b.status} /><PaymentBadge payment={b.payment} /></div> },
  ];

  const empty =
    status || q ? (
      <EmptyState title="Không có đơn phù hợp"><Link to="/bookings">Xóa bộ lọc</Link></EmptyState>
    ) : (
      <EmptyState title="Không có đơn nào" />
    );

  return (
    <>
      <h1>Đơn đặt lịch</h1>
      <form className="search search-wide" role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters({ q: new FormData(event.currentTarget).get('q').trim() });
        }}
      >
        <select className="control" aria-label="Lọc theo trạng thái" value={status} onChange={(event) => setFilters({ status: event.target.value })}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(BOOKING_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input key={q} className="control" type="search" name="q" defaultValue={q} maxLength={100}
          aria-label="Tìm theo mã đơn, tên hoặc số điện thoại khách" placeholder="Mã đơn, tên hoặc số điện thoại" />
        <Button type="submit" variant="secondary">Tìm</Button>
      </form>
      <QueryState query={bookings} empty={empty}>
        {({ data, meta }) => (
          <>
            <Table caption="Danh sách đơn" columns={columns} rows={data} />
            <Pagination meta={meta} onChange={(next) => setFilters({ page: next })} />
          </>
        )}
      </QueryState>
    </>
  );
}
