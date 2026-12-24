// Cùng quy tắc với backend: xem nội dung file vì đuôi và kiểu do hệ điều hành báo có thể sai.
const MAX_BYTES = 10 * 1024 * 1024;
const SIGNATURES = [
  [0xff, 0xd8, 0xff], // JPEG
  [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], // PNG
];

// Trả thông báo lỗi, hoặc null khi file dùng được.
export async function checkImage(file) {
  if (file.size > MAX_BYTES) return 'Ảnh vượt quá 10 MB';
  try {
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (SIGNATURES.some((signature) => signature.every((byte, i) => head[i] === byte))) return null;
  } catch {
    // Thư mục hoặc file không đọc được.
  }
  return 'Chỉ nhận ảnh JPEG hoặc PNG';
}
