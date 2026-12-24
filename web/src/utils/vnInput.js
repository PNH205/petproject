// Ô datetime-local không mang múi giờ. Ở đây giá trị của nó luôn là giờ Việt Nam (UTC+7), bất kể múi giờ của máy.
const OFFSET_MS = 7 * 60 * 60 * 1000;

// Date → "2027-01-15T08:30"
export const toVnInput = (date) => new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 16);

// "2027-01-15T08:30" → Date; null khi ô trống hoặc đang gõ dở.
export function fromVnInput(value) {
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}
