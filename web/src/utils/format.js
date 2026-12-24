const TIME_ZONE = 'Asia/Ho_Chi_Minh';
const numberFormat = new Intl.NumberFormat('vi-VN');
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const EMPTY = '–';

// 2500000 → 2.500.000đ
export const formatMoney = (amount) => (amount == null ? EMPTY : `${numberFormat.format(amount)}đ`);

// 90 → 1 giờ 30 phút
export function formatDuration(minutes) {
  if (minutes == null) return EMPTY;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} giờ`, rest && `${rest} phút`].filter(Boolean).join(' ') || '0 phút';
}

// Nhận thời điểm UTC, hoặc ngày YYYY-MM-DD như preferredDate. Trả dd/mm/yyyy theo giờ Việt Nam.
export const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : EMPTY);

export const formatTime = (value) => (value ? timeFormat.format(new Date(value)) : EMPTY);

export const formatDateTime = (value) => (value ? `${formatDate(value)} ${formatTime(value)}` : EMPTY);

// 15/01/2027, 08:30 đến 11:30; khác ngày thì ghi đủ cả hai đầu.
export function formatRange(startAt, endAt) {
  if (!startAt || !endAt) return EMPTY;
  const sameDay = formatDate(startAt) === formatDate(endAt);
  return `${formatDate(startAt)}, ${formatTime(startAt)} đến ${sameDay ? '' : `${formatDate(endAt)}, `}${formatTime(endAt)}`;
}
