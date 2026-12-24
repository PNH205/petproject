import { BOOKING_STATUS } from '../utils/labels';

// Dùng cho gói chụp và tài khoản, vốn chỉ có hai trạng thái.
export function ActiveBadge({ active, on, off }) {
  return <span className={`badge badge-${active ? 'green' : 'gray'}`}>{active ? on : off}</span>;
}

export default function StatusBadge({ status }) {
  const { label, tone } = BOOKING_STATUS[status] ?? { label: status, tone: 'gray' };
  return <span className={`badge badge-${tone}`}>{label}</span>;
}
