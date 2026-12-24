import { toVnInput } from './vnInput';

// Ngày ở đây là chuỗi YYYY-MM-DD theo lịch Việt Nam; cộng trừ bằng UTC nên không phụ thuộc múi giờ của máy.
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];

export const today = () => toVnInput(new Date()).slice(0, 10);

export const addDays = (ymd, count) => new Date(Date.parse(ymd) + count * DAY_MS).toISOString().slice(0, 10);

export const mondayOf = (ymd) => addDays(ymd, -((new Date(ymd).getUTCDay() + 6) % 7));

// Tuần trên thanh địa chỉ do người dùng sửa được nên giá trị lạ thì về tuần này.
export function readWeek(value) {
  const valid = /^20\d{2}-\d{2}-\d{2}$/.test(value ?? '') && !Number.isNaN(Date.parse(value));
  return mondayOf(valid ? value : today());
}

// Bảy ngày của tuần, mỗi ngày kèm hai mốc đầu và cuối; mốc cuối không thuộc ngày đó.
export const daysOfWeek = (monday) =>
  WEEKDAYS.map((label, index) => {
    const ymd = addDays(monday, index);
    const startAt = new Date(`${ymd}T00:00:00+07:00`);
    return { ymd, label, startAt, endAt: new Date(startAt.getTime() + DAY_MS) };
  });
