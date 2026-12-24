# Giai đoạn 2 – Website

**Mục tiêu:** admin và nhân viên hoàn thành mọi phần việc của mình trên trình duyệt.

**Đọc trước:** DOC.md mục 2, 4.2 (W1 đến W12), 4.5 và 7.1.

## Thứ tự

2.1 khung → 2.2 gói và tài khoản → 2.3 đơn → 2.4 lịch → 2.5 ảnh → 2.6 thanh toán. Task 2.7 là P2.

2.1 và 2.2 chỉ cần backend nền tảng nên làm được song song với giai đoạn 1.

## Quyết định chung

- React, Vite, React Router, TanStack Query; JavaScript như backend.
- Mọi lời gọi API đi qua một client duy nhất, tự gắn token và chuyển lỗi `{ error }` thành thông báo tiếng Việt.
- Mỗi trang có đủ bốn trạng thái: đang tải, trống, lỗi kèm nút thử lại, có dữ liệu.
- Sau thao tác đổi trạng thái đơn, tải lại đơn từ backend. Gặp `409` thì báo và tải lại, không tự đoán trạng thái.
- Ẩn nút theo vai trò chỉ để giao diện gọn; backend mới là nơi chặn quyền.
- Nhãn và màu trạng thái, hàm định dạng tiền và ngày đặt ở một nơi.

## Hoàn thành giai đoạn khi

Đi hết luồng của admin và nhân viên trên trình duyệt; phần của khách tạm gọi bằng API.
