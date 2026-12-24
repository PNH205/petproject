import { formatRange } from '../utils/format';

// Lỗi chung của biểu mẫu. Trùng lịch thì liệt kê thêm từng ca bị trùng.
export default function ErrorNotice({ error }) {
  const conflicts = error.code === 'SCHEDULE_CONFLICT' ? error.details : [];
  return (
    <div className="notice notice-error" role="alert">
      <p>{error.message}</p>
      {conflicts.length > 0 && (
        <ul>
          {conflicts.map((shift) => (
            <li key={`${shift.staffId}-${shift.startAt}`}>
              {shift.fullName}: {shift.type === 'day_off' ? 'nghỉ' : 'ca chụp'} {formatRange(shift.startAt, shift.endAt)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
