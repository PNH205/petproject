// Việt Nam luôn là UTC+7 nên cộng thẳng, không phụ thuộc múi giờ của điện thoại hay Intl trên máy cũ.
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const EMPTY = '–';

const toVietnamTime = (value) => new Date(new Date(value).getTime() + VIETNAM_OFFSET_MS);
const twoDigits = (number) => String(number).padStart(2, '0');

// 2500000 → 2.500.000đ
export const formatMoney = (amount) =>
  amount == null ? EMPTY : `${String(amount).replace(/\B(?=(\d{3})+$)/g, '.')}đ`;

// 90 → 1 giờ 30 phút
export function formatDuration(minutes) {
  if (minutes == null) return EMPTY;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} giờ`, rest && `${rest} phút`].filter(Boolean).join(' ') || '0 phút';
}

// Nhận thời điểm UTC, hoặc ngày YYYY-MM-DD như preferredDate. Trả dd/mm/yyyy theo giờ Việt Nam.
export function formatDate(value) {
  if (!value) return EMPTY;
  const date = toVietnamTime(value);
  return `${twoDigits(date.getUTCDate())}/${twoDigits(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

// Hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD.
export const today = () => toVietnamTime(new Date()).toISOString().slice(0, 10);

export function formatTime(value) {
  if (!value) return EMPTY;
  const date = toVietnamTime(value);
  return `${twoDigits(date.getUTCHours())}:${twoDigits(date.getUTCMinutes())}`;
}

export const formatDateTime = (value) => (value ? `${formatDate(value)} ${formatTime(value)}` : EMPTY);

// 15/01/2027, 08:30 đến 11:30; khác ngày thì ghi đủ cả hai đầu.
export function formatRange(startAt, endAt) {
  if (!startAt || !endAt) return EMPTY;
  const sameDay = formatDate(startAt) === formatDate(endAt);
  return `${formatDate(startAt)}, ${formatTime(startAt)} đến ${sameDay ? '' : `${formatDate(endAt)}, `}${formatTime(endAt)}`;
}
