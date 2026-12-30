# Photo Studio

Hệ thống quản lý dịch vụ nhiếp ảnh, theo dõi trọn vòng đời một buổi chụp trên một đơn: đặt lịch, xếp ekip, chụp, khách chọn ảnh, chỉnh ảnh, duyệt album, thanh toán và bàn giao.

| Phần | Người dùng | Công nghệ |
|---|---|---|
| [`backend/`](backend/README.md) | Dùng chung | Node.js, Express 5, MongoDB, Cloudinary |
| `web/` | Quản trị viên, nhân viên | React, Vite, TanStack Query |
| `mobile/` | Khách hàng (Android) | React Native, Expo SDK 58 |

## Địa chỉ triển khai

| | Địa chỉ |
|---|---|
| Website | <https://pstudio-booking-web.onrender.com> |
| API | <https://pstudio-booking-api.onrender.com/api/v1/health> |
| APK | Cập nhật sau khi tạo bản cài đặt |

Đang triển khai, các địa chỉ trên chưa mở được. Máy chủ miễn phí tạm ngủ khi vắng khách. Lần mở đầu có thể mất khoảng một phút.

## Chạy trên máy

Cần Node.js 22.22 trở lên. Không cần tài khoản dịch vụ nào; lần đầu tải thêm MongoDB khoảng 600 MB.

**1. API với dữ liệu tạm**, trong một cửa sổ dòng lệnh:

```bash
cd backend
npm install
cp .env.example .env
npm run dev:memory
```

`CORS_ORIGINS` có sẵn trong `.env.example` cho phép website ở bước 2 gọi API; các dòng khác để trống được. Lệnh in ra các tài khoản mẫu và mật khẩu chung. Dữ liệu mất khi tắt. Ở chế độ này chưa tải ảnh lên được và chưa có mã QR, vì cần `CLOUDINARY_URL` và thông tin ngân hàng.

**2. Website**, trong cửa sổ thứ hai:

```bash
cd web
npm install
cp .env.example .env
npm run dev
```

Mở <http://localhost:5173> và đăng nhập bằng tài khoản quản trị viên hoặc nhân viên.

**3. Ứng dụng di động.** Điện thoại không gọi được `localhost`, nên trỏ ứng dụng vào API đã triển khai:

```bash
cd mobile
npm install
cp .env.example .env
```

Sửa `EXPO_PUBLIC_API_URL` trong `mobile/.env` thành `https://pstudio-booking-api.onrender.com/api/v1`, chạy `npm start`, rồi quét mã QR bằng Expo Go.

Chạy với MongoDB Atlas và Cloudinary thật, và triển khai: xem [backend/README.md](backend/README.md).

## Kiểm thử

```bash
cd backend
npm test
```

Kết quả kiểm thử của cả ba phần: [document/TEST-REPORT.md](document/TEST-REPORT.md).

## Tài liệu

- [document/DOC.md](document/DOC.md): nghiệp vụ, dữ liệu, API, giao diện
- [document/TEST-REPORT.md](document/TEST-REPORT.md): kịch bản và kết quả kiểm thử
- [document/DEMO.md](document/DEMO.md): kịch bản trình diễn và câu hỏi phản biện
