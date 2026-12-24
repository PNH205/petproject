// Thử kho ảnh Cloudinary thật: tải một ảnh lên thư mục riêng, kiểm tra việc bảo vệ ảnh rồi xóa đúng ảnh đó.
// Không in URL vì URL tải chứa khóa API và chữ ký. Thêm tham số là đường dẫn file để lưu ảnh xem trước và tự xem dấu mờ.
const fs = require('fs');
const zlib = require('zlib');
const env = require('../src/config/env');
const storage = require('../src/config/storage');

const FOLDER = 'photo-studio/storage-check';
const [WIDTH, HEIGHT] = [2000, 1500];

// Ảnh PNG một màu xám: mọi chi tiết trong ảnh xem trước đều là dấu mờ.
function grayPng() {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(zlib.crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(HEIGHT, 4);
  header[8] = 8; // 8 bit mỗi điểm, thang xám.
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(WIDTH, 110)]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(HEIGHT).fill(row)))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Kích thước ghi trong khối SOF của JPEG.
function jpegSize(buffer) {
  for (let i = 2; i < buffer.length - 9; i += 2 + buffer.readUInt16BE(i + 2)) {
    if (buffer[i] !== 0xff) return null;
    if (buffer[i + 1] >= 0xc0 && buffer[i + 1] <= 0xc2) return [buffer.readUInt16BE(i + 7), buffer.readUInt16BE(i + 5)];
  }
  return null;
}

async function fetchImage(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
}

let failed = 0;
function check(label, ok, detail) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ĐẠT ' : 'LỖI '} ${label} (${detail})`);
}

async function checkPreview(publicId, saveTo) {
  for (const [size, expected] of [['thumb', [400, 300]], ['large', [1600, 1200]]]) {
    const { status, body } = await fetchImage(storage.previewUrl(publicId, size));
    check(`Xem trước ${size} mở được, đúng kích thước`, status === 200 && String(jpegSize(body)) === String(expected), `HTTP ${status}, ${jpegSize(body)}`);
    if (size === 'large' && saveTo) fs.writeFileSync(saveTo, body);
  }
  // Cùng ảnh, cùng cỡ nhưng không có lớp chữ; chỉ người giữ khóa bí mật mới ký được URL này.
  const plainUrl = require('cloudinary').v2.url(publicId, {
    resource_type: 'image', type: 'authenticated', secure: true, sign_url: true, format: 'jpg',
    transformation: [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto' }],
  });
  const [plain, marked] = [await fetchImage(plainUrl), await fetchImage(storage.previewUrl(publicId, 'large'))];
  check('Xem trước có dấu mờ', plain.status === 200 && marked.body.length > plain.body.length * 1.5, `${marked.body.length} byte, không dấu mờ ${plain.body.length} byte`);
}

async function checkTampering(publicId) {
  const url = storage.previewUrl(publicId, 'large');
  const signature = /\/s--[\w-]+--/;
  const base = url.split('/image/')[0];
  const cases = {
    'Bỏ chữ ký': url.replace(signature, ''),
    'Bỏ lớp dấu mờ': url.replace(/\/[^/]*l_text[^/]*\/[^/]*\/[^/]*layer_apply[^/]*/, ''),
    'Đổi kích thước': url.replaceAll('1600', '1900'),
    'Mở thẳng ảnh gốc, giữ chữ ký': `${base}/image/authenticated${url.match(signature)[0]}/v1/${publicId}.png`,
    'Mở thẳng ảnh gốc, không chữ ký': `${base}/image/authenticated/v1/${publicId}.png`,
    'Mở như ảnh công khai': `${base}/image/upload/v1/${publicId}.png`,
  };
  for (const [label, tampered] of Object.entries(cases)) {
    if (tampered === url) throw new Error(`Script chưa sửa được URL: ${label}`);
    const { status } = await fetchImage(tampered);
    check(`${label} bị từ chối`, status >= 400 && status < 500, `HTTP ${status}`);
  }
}

async function checkDownload(image, original) {
  const url = storage.downloadUrl(image);
  const valid = await fetchImage(url);
  check('URL tải trả đúng file gốc', valid.status === 200 && valid.body.equals(original), `HTTP ${valid.status}, ${valid.body.length} byte`);

  // Tạo URL như thể đang ở 10 phút trước, nên đã quá hạn 5 phút.
  const realNow = Date.now;
  Date.now = () => realNow() - 10 * 60 * 1000;
  const expired = storage.downloadUrl(image);
  Date.now = realNow;
  const late = await fetchImage(expired);
  check('URL tải quá hạn bị từ chối', late.status >= 400 && late.status < 500, `HTTP ${late.status}`);

  const extended = new URL(expired);
  extended.searchParams.set('expires_at', Math.floor(realNow() / 1000) + 3600);
  const forged = await fetchImage(extended);
  check('Tự sửa hạn của URL tải bị từ chối', forged.status >= 400 && forged.status < 500, `HTTP ${forged.status}`);
}

async function main() {
  env.required('CLOUDINARY_URL');
  const original = grayPng();
  const image = await storage.uploadPrivate(original, FOLDER);
  try {
    await checkPreview(image.publicId, process.argv[2]);
    await checkTampering(image.publicId);
    await checkDownload(image, original);
  } finally {
    await storage.removePrivate(image.publicId);
  }
  const { status } = await fetchImage(storage.downloadUrl(image));
  check('Đã xóa ảnh thử', status === 404, `HTTP ${status}`);
  if (failed) throw new Error(`${failed} kiểm tra không đạt`);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
