# Photo Studio

Hệ thống quản lý dịch vụ nhiếp ảnh: website cho admin và nhân viên, ứng dụng Android cho khách, dùng chung một backend. Dự án một người, hạn nộp 28/12/2026.

## Tài liệu

- `document/DOC.md`: đặc tả gốc (nghiệp vụ, dữ liệu, API, giao diện). File dài, tìm theo mã (`UC05`, `BR-05`, `T6`, `TC07`) hoặc tiêu đề mục rồi đọc đúng đoạn.
- `document/TEST-REPORT.md`, `document/DEMO.md`: kết quả kiểm thử, kịch bản trình diễn.
- `.claude/plans/README.md`: kế hoạch và trạng thái từng task. Thực hiện task bằng `/run-task <mã>`.

Khi mã nguồn cần khác đặc tả, sửa `document/DOC.md` trong cùng lần thay đổi và nói rõ với người dùng.

## Cấu trúc

- `backend/`: Node.js, Express 5, Mongoose, CommonJS
- `web/`: React, Vite, React Router, TanStack Query
- `mobile/`: React Native, Expo SDK 58, React Navigation, TanStack Query

## Lệnh backend (chạy trong `backend/`)

- `npm test`: toàn bộ kiểm thử; một file: `node --test tests/auth.test.js`
- `npm run dev:memory`: API với DB tạm và tài khoản mẫu, chỉ truy cập được từ máy này
- `npm run dev`: API với `.env` thật

## Lệnh website (chạy trong `web/`)

- Lần đầu: `npm install`, sao chép `.env.example` thành `.env`
- `npm run dev`: website tại http://localhost:5173, cần backend đang chạy và `CORS_ORIGINS` có địa chỉ này
- `npm run build`: tạo bản phát hành vào `web/dist/`

Trang mới khai báo trong `web/src/routes.jsx` (đường dẫn, vai trò, menu). Gọi API qua `web/src/api/client.js`; nhãn và định dạng nằm trong `web/src/utils/`.

## Lệnh ứng dụng (chạy trong `mobile/`)

- Lần đầu: `npm install`, sao chép `.env.example` thành `.env` rồi sửa địa chỉ API
- `npm start`: quét mã QR bằng Expo Go trên điện thoại cùng mạng Wi-Fi. Điện thoại cần API đã triển khai hoặc `npm run dev`; không gọi được `localhost` và `dev:memory`
- `npx expo-doctor` và `npx expo export --platform android`: kiểm tra cấu hình và mã nguồn
- Tạo APK: `npx eas-cli build -p android --profile preview` (cần đăng nhập Expo; địa chỉ API nằm trong `eas.json`)
- Cài thư viện bằng `npx expo install`, chỉ chọn thư viện chạy được trong Expo Go

Màn hình khai báo trong `mobile/src/navigation/RootNavigator.jsx`. Nội dung cần đăng nhập bọc trong `SignedIn`. Truy vấn không thuộc riêng khách nào thì khai báo `meta: { public: true }`, còn lại bị xóa khi đăng xuất.

## Quy ước

- Luồng backend: route → authenticate → authorize → validate → controller → service → model. Quy tắc nghiệp vụ chỉ nằm trong `services/`.
- Đọc dữ liệu đầu vào từ `req.valid`, không đọc thẳng `req.body` hay `req.query`.
- Báo lỗi bằng `ApiError(status, code, message, details)`. Thông báo cho người dùng viết tiếng Việt; tên biến, hàm và mã lỗi viết tiếng Anh.
- Không nhận `status`, `role`, số tiền phải trả từ client.
- Đổi trạng thái đơn bằng cập nhật có điều kiện trên trạng thái cũ; không khớp thì trả `409`.
- Đơn không thuộc người gọi trả `404`, không trả `403`.
- Tiền là số nguyên VND. Thời gian lưu UTC, hiển thị `Asia/Ho_Chi_Minh`.
- Kiểm thử không gọi Cloudinary thật: giả lập `src/config/storage.js`.
- MongoDB kiểm thử cố định bản 7.0.24, vì bản 8.3 không chạy trên máy này. Không nâng.
- Không đọc, in hay commit `.env`. Chỉ commit khi người dùng yêu cầu.
