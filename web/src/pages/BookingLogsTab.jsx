import { useBookingLogs } from '../api/bookings';
import { QueryState } from '../components/States';
import StatusBadge from '../components/StatusBadge';
import Table from '../components/Table';
import { formatDateTime } from '../utils/format';
import { LOG_ACTION, ROLE_LABEL } from '../utils/labels';

const COLUMNS = [
  { key: 'createdAt', header: 'Thời gian', render: (log) => <span className="nowrap">{formatDateTime(log.createdAt)}</span> },
  {
    key: 'actor',
    header: 'Người thực hiện',
    render: ({ actor }) => (
      <>
        <p>{actor?.fullName ?? 'Tài khoản đã xóa'}</p>
        {actor && <p className="cell-note">{ROLE_LABEL[actor.role]}</p>}
      </>
    ),
  },
  {
    key: 'action',
    header: 'Việc',
    render: (log) => (
      <>
        <p>{LOG_ACTION[log.action] ?? log.action}</p>
        {log.note && <p className="cell-note log-note">{log.note}</p>}
      </>
    ),
  },
  { key: 'toStatus', header: 'Trạng thái mới', render: (log) => log.toStatus && <StatusBadge status={log.toStatus} /> },
];

export default function BookingLogsTab({ booking }) {
  const query = useBookingLogs(booking._id);
  return (
    <QueryState query={query} empty={<p className="work-empty">Chưa có nhật ký nào.</p>}>
      {({ data }) => <Table caption="Nhật ký của đơn, cũ nhất ở đầu" columns={COLUMNS} rows={data} />}
    </QueryState>
  );
}
