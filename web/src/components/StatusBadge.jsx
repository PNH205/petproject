import { BOOKING_STATUS } from '../utils/labels';

// Dùng cho gói chụp và tài khoản, vốn chỉ có hai trạng thái.
export function ActiveBadge({ active, on, off }) {
  return <span className={`badge badge-${active ? 'green' : 'gray'}`}>{active ? on : off}</span>;
}

// Nhãn về tiền của đơn. Backend không trả payment cho nhân viên nên họ không thấy nhãn này.
export function PaymentBadge({ payment }) {
  if (payment?.hasPending) return <span className="badge badge-amber">Chờ đối soát</span>;
  if (payment?.due?.type === 'deposit') return <span className="badge badge-red">Chưa cọc</span>;
  return null;
}

// statuses: bảng nhãn trong labels.js, mặc định là trạng thái đơn.
export default function StatusBadge({ status, statuses = BOOKING_STATUS }) {
  const { label, tone } = statuses[status] ?? { label: status, tone: 'gray' };
  return <span className={`badge badge-${tone}`}>{label}</span>;
}
