# Kịch bản trình diễn

Thời lượng 5 đến 7 phút. Cần một máy tính mở website và một điện thoại Android cài APK.

## Chuẩn bị

**Trước một ngày**, dùng website và ứng dụng tạo sẵn bốn đơn của tài khoản khách trình diễn:

| Đơn | Trạng thái | Dùng để trình diễn |
|---|---|---|
| A | Chờ chọn ảnh, đã có ảnh nháp nhiều hơn số ảnh của gói | Chọn ảnh, tính phí vượt gói |
| B | Chờ duyệt album, còn lượt sửa | So sánh trước và sau, yêu cầu sửa |
| C | Đã duyệt, còn thiếu tiền | Trả nốt, đối soát, bàn giao |
| D | Đã bàn giao | Tải ảnh |

**Trước 5 phút:** mở `/api/v1/health` để máy chủ thức dậy; đăng nhập sẵn admin trên website và khách trên điện thoại; tắt thông báo riêng tư của điện thoại.

## Các bước

| Phút | Người | Thao tác | Điều cần nói |
|---|---|---|---|
| 0–1 | – | Giới thiệu bài toán | Yêu cầu nằm rải rác trong tin nhắn; mọi việc nay nằm trên một đơn |
| 1–2 | Khách | Chọn gói, đặt lịch | Giá được sao chép vào đơn, đổi gói sau này không ảnh hưởng |
| 2–3 | Admin | Duyệt đơn; thử chọn thợ chụp đã bận | Danh sách chỉ hiện người rảnh; máy chủ vẫn kiểm tra lại |
| 3–4 | Khách | Đơn A: chọn vượt gói, ghi chú | Phí tính ngay; số tiền cuối do máy chủ tính |
| 4–5 | Khách | Đơn B: xem bản gốc và bản chỉnh, yêu cầu sửa một ảnh | Số lượt sửa có giới hạn, có bằng chứng xác nhận |
| 5–6 | Khách, Admin | Đơn C: báo chuyển khoản; admin xác nhận rồi bàn giao | Chưa đủ tiền thì không bàn giao được |
| 6–7 | Khách | Đơn D: tải ảnh. Mở tab Nhật ký trên website | Ảnh gốc chỉ tải được sau bàn giao; mọi việc đều có nhật ký |

## Dự phòng

- **Mất mạng ở nơi trình bày:** phát 4G từ điện thoại khác. Nếu vẫn không được, chiếu video đã quay sẵn.
- **Máy chủ chưa thức:** nói phần giới thiệu trước, bấm "Thử lại" sau khoảng một phút.
- **Điện thoại hỏng:** chiếu video phần của khách, vẫn làm phần admin trên website.

Quay video trọn luồng ngay sau khi hoàn thành [phần 3 của báo cáo kiểm thử](TEST-REPORT.md).

## Câu hỏi có thể gặp

| Câu hỏi | Ý chính để trả lời | Mã nguồn |
|---|---|---|
| Hai admin cùng xếp một thợ chụp vào một giờ thì sao? | Transaction tăng `scheduleVersion` của nhân viên trước khi kiểm tra. Hai bên xung đột, bên thua chạy lại và thấy ca vừa thêm | `reserve` trong [scheduleService.js](../backend/src/services/scheduleService.js) |
| Khách bấm hai lần hoặc hai người cùng đổi trạng thái? | Cập nhật có điều kiện trên trạng thái cũ; không khớp thì trả `409` | `transition` trong [bookingService.js](../backend/src/services/bookingService.js) |
| Khách có tự sửa số tiền được không? | Máy chủ không nhận số tiền từ khách; tự đếm ảnh và tính từ giá đã sao chép vào đơn | `submitSelection`, `summarizeSelection` trong [bookingService.js](../backend/src/services/bookingService.js) |
| Làm sao khách không lấy được ảnh gốc khi chưa trả tiền? | Ảnh lưu ở chế độ cần chữ ký; bản xem trước nhỏ và có dấu mờ; URL tải chỉ cấp sau bàn giao và hết hạn sau 5 phút | [storage.js](../backend/src/config/storage.js), [photoService.js](../backend/src/services/photoService.js) |
| Vì sao không có collection `albums`? | Mỗi đơn có đúng một album. Ảnh gắn thẳng với đơn; bản nháp và bản chỉnh là hai trường của cùng một ảnh nên không bị lệch nhau | [Photo.js](../backend/src/models/Photo.js) |
| Khách A xem đơn của khách B được không? | Điều kiện quyền nằm ngay trong câu truy vấn; không thấy thì trả `404` để không lộ đơn có tồn tại | `accessFilter` trong [bookingService.js](../backend/src/services/bookingService.js) |
| Tài khoản bị khóa có dùng tiếp token cũ không? | Không, mỗi request đều đọc lại người dùng | [auth.js](../backend/src/middlewares/auth.js) |
| Vì sao admin phải tự đối soát? | Mã VietQR chỉ điền sẵn thông tin, không báo kết quả. Tự động hóa cần cổng thanh toán, nằm ngoài phạm vi | [paymentService.js](../backend/src/services/paymentService.js) |
