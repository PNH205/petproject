# Giai đoạn 1 – Backend nghiệp vụ

**Mục tiêu:** một đơn đi từ `pending` đến `delivered` hoàn toàn qua API, đúng vai trò và đúng quy tắc.

**Đọc trước:** DOC.md mục 3.3, 3.4, 5, 6.1 và 8.4.

## Thứ tự

1.1 đơn → 1.2 lịch ekip → 1.3 ảnh nháp → 1.4 chọn ảnh → 1.5 ảnh hoàn thiện → 1.6 thanh toán, bàn giao → 1.7 kiểm thử trọn luồng. Task 1.8 là P2.

Các task nối tiếp nhau vì mỗi task cần trạng thái do task trước tạo ra.

## Quyết định chung

- **Chuyển trạng thái:** mọi task dùng chung hàm `transition` tạo ở 1.1. Hàm này cập nhật có điều kiện, ghi `bookingLogs` và tạo `notifications` trong cùng transaction.
- **Quyền xem đơn:** mọi API theo đơn hoặc theo ảnh dùng chung hàm `getAccessibleBooking` ở 1.1. Người không liên quan nhận `404`.
- **Index:** model mới phải được thêm vào `connectDb` để index tạo xong trước khi nhận request.
- **Kiểm thử:** mỗi task thêm file riêng trong `backend/tests/`. Hàm dựng dữ liệu dùng chung đặt ở `tests/helper.js`.

## Hoàn thành giai đoạn khi

TC01 đến TC17 ở DOC.md mục 9.1 đều có ca kiểm thử tự động và đều đạt.
