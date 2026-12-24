const OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Ho_Chi_Minh luôn là UTC+7.
const DAY_MS = 24 * 60 * 60 * 1000;

// Ngày YYYY-MM-DD theo giờ Việt Nam của một thời điểm.
const toVnDate = (date) => new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);

const startOfVnDay = (ymd) => new Date(`${ymd}T00:00:00+07:00`);
const endOfVnDay = (ymd) => new Date(startOfVnDay(ymd).getTime() + DAY_MS); // Không bao gồm mốc này.

// Dạng "08:30 15/01/2027" theo giờ Việt Nam, dùng trong thông báo và nhật ký.
function formatVn(date) {
  const [ymd, time] = new Date(date.getTime() + OFFSET_MS).toISOString().split('T');
  return `${time.slice(0, 5)} ${ymd.split('-').reverse().join('/')}`;
}

module.exports = { formatVn, toVnDate, startOfVnDay, endOfVnDay };
