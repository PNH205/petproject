# Báo cáo kiểm thử

Cập nhật: 30/12/2026. Mã ca kiểm thử TC và mã chức năng theo [DOC.md](DOC.md).

## 1. Kiểm thử tự động

| Phần | Cách kiểm tra | Kết quả |
|---|---|---|
| Backend | `npm test`, MongoDB tạm, Cloudinary giả lập; gồm TC01 đến TC17 | 126/126 đạt |
| Ứng dụng | Chạy bản web của ứng dụng trong Chrome với backend tạm: đặt lịch, sửa và hủy đơn, trả tiền QR, chọn ảnh, duyệt album, tải ảnh, thông báo, hồ sơ | 85/85 bước đạt |
| Ứng dụng | `npx expo-doctor`; `npx expo export --platform android` | 20/20 đạt; đóng gói không lỗi |
| Website | `npm run build` | Không lỗi |
| Cấu hình | `render.yaml` đối chiếu với schema của Render | Hợp lệ |

Khi chạy ứng dụng trong Chrome, thư viện ảnh, file, chụp mã QR và bộ chọn ngày được giả lập. Những phần này phải thử trên điện thoại.

## 2. Thử trên điện thoại

| Ngày | Máy | Môi trường | Kết quả |
|---|---|---|---|
| 30/12/2026 | iPhone, Expo Go | Backend tạm trên máy tính, phần việc của studio chạy tự động | Một đơn đi từ đặt lịch đến bàn giao, có cọc, một lượt sửa và trả nốt. Phóng to, vuốt, lưu mã QR và lưu ảnh chạy ổn |
| | Android, APK | Bản đã triển khai | Chưa thử |

## 3. Luồng chính trên bản đã triển khai

Chuẩn bị: ảnh có quyền sử dụng, thông tin khách giả, số ảnh nháp nhiều hơn số ảnh đi kèm gói ít nhất 2.

| # | Người thực hiện | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|---|
| 1 | Khách | Đăng ký, chọn gói, đặt lịch | Đơn "Chờ duyệt"; admin có thông báo | Chưa chạy |
| 2 | Admin | Duyệt đơn, xếp ekip và người chỉnh ảnh, giờ bắt đầu sau vài phút | Đơn "Đã xác nhận"; khách và nhân viên có thông báo | Chưa chạy |
| 3 | Khách | Mở Thanh toán, quét thử mã QR, bấm "Tôi đã chuyển khoản" | Số tiền bằng cọc, nội dung là mã đơn; khoản "Chờ đối soát" | Chưa chạy |
| 4 | Admin | Xác nhận đã nhận tiền | Tiền đã thu tăng đúng số cọc | Chưa chạy |
| 5 | Thợ chụp | Đến giờ, đánh dấu đã chụp, tải ảnh nháp, gửi album | Khách thấy ảnh có dấu mờ | Chưa chạy |
| 6 | Khách | Chọn vượt gói 2 ảnh, ghi chú một ảnh, gửi danh sách | Phí = 2 × giá ảnh thêm, tổng tiền tăng đúng | Chưa chạy |
| 7 | Người chỉnh ảnh | Nộp bản chỉnh cho mọi ảnh, gửi album | Khách được mời duyệt | Chưa chạy |
| 8 | Khách | Đánh dấu một ảnh cần sửa, gửi yêu cầu | Lượt sửa còn lại giảm 1 | Chưa chạy |
| 9 | Người chỉnh ảnh | Nộp bản sửa, gửi lại | Khách được mời duyệt lại | Chưa chạy |
| 10 | Khách | Xác nhận album, trả nốt | Đơn "Đã duyệt"; khoản "Chờ đối soát" | Chưa chạy |
| 11 | Admin | Thử bàn giao khi chưa xác nhận khoản cuối; sau đó xác nhận và bàn giao | Lần đầu bị chặn, lần sau thành công | Chưa chạy |
| 12 | Khách | Tải tất cả ảnh | Ảnh không dấu mờ, đúng kích thước gốc, nằm trong album `Photo Studio` | Chưa chạy |

## 4. Luồng phụ trên bản đã triển khai

| # | Tình huống | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 1 | Admin từ chối đơn, nhập lý do | Khách thấy lý do | Chưa chạy |
| 2 | Khách hủy đơn chờ duyệt | Đơn "Đã hủy" | Chưa chạy |
| 3 | Khách hủy đơn còn dưới 48 giờ | Bị chặn, hiện số điện thoại studio | Chưa chạy |
| 4 | Duyệt hai đơn trùng giờ cho cùng thợ chụp | Đơn thứ hai bị chặn, nêu tên người trùng | Chưa chạy |
| 5 | Admin từ chối khoản chuyển tiền | Khách thấy lý do và báo lại được | Chưa chạy |

## 5. Hạn chế đã biết

- Đăng ký ngày nghỉ (W10) mới có API, website chưa có giao diện.
- Thông báo không đẩy: ứng dụng tự tải lại mỗi phút khi đang mở.
- Hệ thống không nhận tín hiệu từ ngân hàng nên admin phải tự đối soát.
- Ảnh xem trước có dấu mờ không tự hết hạn: ai có đường dẫn vẫn xem được.
- Đổi mật khẩu không làm hết hạn các phiên đang đăng nhập ở máy khác; phiên tự hết sau 7 ngày.
