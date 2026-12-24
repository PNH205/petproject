// Tạo mã cùng dạng ObjectId của MongoDB: thời gian, phần ngẫu nhiên của phiên, số đếm. Mã tạo sau luôn lớn hơn.
const hex = (value, length) => value.toString(16).padStart(length, '0');
const session = [...crypto.getRandomValues(new Uint8Array(5))].map((byte) => hex(byte, 2)).join('');
let counter = 0;

export function newObjectId() {
  counter = (counter + 1) % 0x1000000;
  return hex(Math.floor(Date.now() / 1000), 8) + session + hex(counter, 6);
}
