# Kế hoạch tổng – Photo Studio

Kế hoạch có ba tầng: file này (toàn dự án) → `PLAN.md` của từng giai đoạn → từng file task. Đặc tả hệ thống nằm ở [DOC.md](../../document/DOC.md); file task chỉ nêu việc phải làm và trỏ về mã trong đặc tả.

**Cách dùng:** gõ `/run-task 1.1` để làm một task, hoặc `/run-task` để làm task kế tiếp. Nên mở phiên mới cho mỗi task.

**Trạng thái:** `todo`, `doing`, `blocked`, `done`. Trạng thái chỉ ghi ở bảng dưới, không ghi trong file task.

## Các giai đoạn

| Giai đoạn | Ngày | Kết quả |
|---|---|---|
| 0. Nền tảng | 24/12 | Đặc tả, tài khoản, phân quyền, gói chụp |
| [1. Backend nghiệp vụ](phase-1-backend/PLAN.md) | 25/12 | Một đơn đi hết luồng qua API |
| [2. Website](phase-2-website/PLAN.md) | 26/12 | Admin và nhân viên làm việc trên trình duyệt |
| [3. Ứng dụng di động](phase-3-mobile/PLAN.md) | 27/12 | Khách làm việc trên điện thoại |
| [4. Phát hành](phase-4-release/PLAN.md) | 28/12 | Bản triển khai, APK, hướng dẫn |

## Danh sách task

| Mã | Task | Phụ thuộc | Ưu tiên | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| 0.1 | Đặc tả và backend nền tảng | – | P1 | done | 20 ca kiểm thử đạt |
| 1.1 | [Đơn đặt lịch](phase-1-backend/1.1-bookings.md) | 0.1 | P1 | done | 34 ca kiểm thử đạt (14 ca mới) |
| 1.2 | [Duyệt đơn và lịch ekip](phase-1-backend/1.2-crew-schedule.md) | 1.1 | P1 | done | 52 ca kiểm thử đạt (18 ca mới) |
| 1.3 | [Album bản nháp](phase-1-backend/1.3-draft-album.md) | 1.2 | P1 | done | 65 ca kiểm thử đạt (13 ca mới); chưa thử với Cloudinary thật (1.7) |
| 1.4 | [Khách chọn ảnh](phase-1-backend/1.4-photo-selection.md) | 1.3 | P1 | done | 75 ca kiểm thử đạt (10 ca mới) |
| 1.5 | [Album hoàn thiện](phase-1-backend/1.5-final-album.md) | 1.4 | P1 | done | 88 ca kiểm thử đạt (13 ca mới); chưa thử với Cloudinary thật (1.7) |
| 1.6 | [Thanh toán QR và bàn giao](phase-1-backend/1.6-payment-delivery.md) | 1.5 | P1 | done | 104 ca kiểm thử đạt (16 ca mới); chưa quét thử mã QR bằng ứng dụng ngân hàng |
| 1.7 | [Kiểm thử trọn luồng](phase-1-backend/1.7-e2e-tests.md) | 1.6 | P1 | done | 110 ca kiểm thử đạt, đủ TC01 đến TC17; 13 kiểm tra với Cloudinary thật đạt; API chạy được với Atlas |
| 1.8 | [Thông báo và thống kê](phase-1-backend/1.8-notifications-stats.md) | 1.7 | P2 | done | 125 ca kiểm thử đạt (13 ca mới); API chạy đúng với Atlas |
| 2.1 | [Khung website và đăng nhập](phase-2-website/2.1-scaffold-auth.md) | 0.1 | P1 | done | 45 kiểm tra trên Chrome đạt |
| 2.2 | [Gói chụp và tài khoản](phase-2-website/2.2-packages-users.md) | 2.1 | P1 | done | 59 kiểm tra trên Chrome đạt |
| 2.3 | [Danh sách, chi tiết và duyệt đơn](phase-2-website/2.3-bookings.md) | 2.1, 1.2 | P1 | done | 56 kiểm tra trên Chrome đạt; cảnh báo chưa cọc (BR-08) để 2.6 vì chưa có API thanh toán |
| 2.4 | [Lịch ekip](phase-2-website/2.4-schedule.md) | 2.3 | P1 | done | 25 kiểm tra trên Chrome đạt; đăng ký và xóa ngày nghỉ (W10, P2) chưa làm |
| 2.5 | [Quản lý ảnh của đơn](phase-2-website/2.5-photos.md) | 2.3, 1.5 | P1 | done | 46 kiểm tra trên Chrome với Cloudinary thật đạt; thêm `photoIds` ở backend để không lưu trùng ảnh (2 ca kiểm thử mới) |
| 2.6 | [Thanh toán và bàn giao](phase-2-website/2.6-payment-delivery.md) | 2.3, 1.6 | P1 | done | |
| 2.7 | [Tổng quan, nhật ký, thông báo](phase-2-website/2.7-dashboard.md) | 2.6, 1.8 | P2 | done | 30 kiểm tra trên Chrome đạt; thêm bộ lọc `pendingPayment` ở backend (126 ca kiểm thử đạt) |
| 3.1 | [Khung ứng dụng và đăng nhập](phase-3-mobile/3.1-scaffold-auth.md) | 0.1 | P1 | blocked | expo-doctor 20/20, xuất bản Android đạt; luồng đăng nhập đã thử trên trình duyệt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.2 | [Gói chụp và đặt lịch](phase-3-mobile/3.2-packages-booking.md) | 3.1, 1.1 | P1 | blocked | Đã thử trên trình duyệt với backend tạm, xuất bản Android đạt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.3 | [Đơn của tôi](phase-3-mobile/3.3-my-bookings.md) | 3.2, 1.2 | P1 | blocked | Đã thử trên trình duyệt với backend tạm, xuất bản Android đạt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.4 | [Thanh toán QR](phase-3-mobile/3.4-qr-payment.md) | 3.3, 1.6 | P1 | blocked | Đã thử trên trình duyệt với backend tạm, xuất bản Android đạt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.5 | [Chọn ảnh](phase-3-mobile/3.5-photo-selection.md) | 3.3, 1.4 | P1 | blocked | Đã thử trên trình duyệt với backend tạm, xuất bản Android đạt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.6 | [Duyệt album](phase-3-mobile/3.6-album-review.md) | 3.5, 1.5 | P1 | blocked | Đã thử trên trình duyệt với backend tạm, xuất bản Android đạt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.7 | [Tải ảnh bàn giao](phase-3-mobile/3.7-download.md) | 3.6, 1.6 | P1 | blocked | Đã thử trên trình duyệt với backend tạm, xuất bản Android đạt; chạy ổn trên iPhone thật (30/12); chờ thử các bước còn lại trên máy Android |
| 3.8 | [Thông báo và hồ sơ](phase-3-mobile/3.8-notifications-profile.md) | 3.7, 1.8 | P2 | blocked | 17 bước thử trên trình duyệt đạt, xuất bản Android đạt; chờ người dùng thử trên điện thoại |
| 4.1 | [Triển khai backend](phase-4-release/4.1-deploy-backend.md) | 1.7 | P1 | doing | Cấu hình Render xong, 126 ca kiểm thử đạt; chờ người dùng điền khóa và bấm Deploy Blueprint |
| 4.2 | [Triển khai website](phase-4-release/4.2-deploy-website.md) | 4.1, 2.6 | P1 | doing | Cấu hình nằm chung `render.yaml`, deploy cùng lúc với 4.1; chờ kiểm tra trên địa chỉ thật |
| 4.3 | [Tạo APK](phase-4-release/4.3-build-apk.md) | 4.1, 3.1 | P1 | blocked | Đã có `eas.json`, biểu tượng, màn hình khởi động; cần API đã triển khai và tài khoản Expo |
| 4.4 | [Chạy trọn luồng và sửa lỗi](phase-4-release/4.4-integration.md) | 4.2, 4.3, 3.7 | P1 | doing | Đã có kịch bản và kết quả kiểm thử tự động ở `document/TEST-REPORT.md`; chờ bản đã triển khai |
| 4.5 | [Hướng dẫn và nộp bài](phase-4-release/4.5-handover.md) | 4.4 | P1 | doing | Đã viết README, kịch bản trình diễn, câu hỏi phản biện; còn ảnh màn hình, link APK, chạy thử trình diễn |

## Thứ tự thực hiện

1.1 → 1.2 → 1.3 → 1.4 → 1.5 → 1.6 → 1.7 → 4.1 → 2.1 → 2.2 → 2.3 → 2.4 → 2.5 → 2.6 → 4.2 → 3.1 → 4.3 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.7 → 4.4 → 4.5

Task P2, chỉ khi còn thời gian: 1.8 → 2.7 → 3.8

Hai task phát hành được kéo lên sớm có chủ đích:

- **4.1 ngay sau backend:** ứng dụng Android bản phát hành cần API dùng HTTPS.
- **4.3 ngay sau 3.1:** tạo thử APK khi ứng dụng còn nhỏ để lộ lỗi cấu hình sớm. Bản nộp được tạo lại ở 4.4.

## Việc bạn phải tự làm

| Việc | Cần trước task |
|---|---|
| Đăng ký Cloudinary và MongoDB Atlas, điền `backend/.env` | 1.7 |
| Chọn tài khoản ngân hàng hiển thị trên mã QR | 1.7 |
| Đăng ký nơi chạy backend và website | 4.1 |
| Cài Expo Go trên điện thoại Android | 3.1 |
| Đăng ký tài khoản Expo | 4.3 |
