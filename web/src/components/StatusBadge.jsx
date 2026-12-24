import { BOOKING_STATUS } from '../utils/labels';

export default function StatusBadge({ status }) {
  const { label, tone } = BOOKING_STATUS[status] ?? { label: status, tone: 'gray' };
  return <span className={`badge badge-${tone}`}>{label}</span>;
}
