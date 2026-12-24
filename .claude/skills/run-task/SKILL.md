---
name: run-task
description: Thực hiện một task trong kế hoạch dự án Photo Studio theo file đặc tả ở .claude/plans. Dùng khi người dùng gõ /run-task, nói "làm task 1.2", "làm task tiếp theo" hoặc "tiếp tục kế hoạch".
argument-hint: "[mã task, ví dụ 1.2; bỏ trống để làm task kế tiếp]"
---

# Thực hiện một task

Mã task được yêu cầu: `$ARGUMENTS`

1. Đọc `.claude/plans/README.md`. Nếu không có mã, chọn task đầu tiên theo "Thứ tự thực hiện" đang `todo` hoặc `doing`, bỏ qua task P2 trừ khi mọi task P1 đã xong.
2. Kiểm tra các task phụ thuộc đều `done`. Nếu chưa, nói rõ task nào còn thiếu và dừng.
3. Đọc file task, `PLAN.md` của giai đoạn đó và những đoạn `document/DOC.md` được nêu tên. Xem mã nguồn hiện có trước khi viết để theo đúng khuôn mẫu.
4. Đổi trạng thái task thành `doing` trong `README.md`.
5. Làm đúng phần "Việc cần làm". Không làm phần "Ngoài phạm vi" và không làm lấn sang task khác.
6. Chạy phần "Kiểm chứng". Với backend, chạy cả bộ kiểm thử để phát hiện lỗi lan sang phần cũ.
7. Đánh dấu các mục "Hoàn thành khi" đã kiểm chứng thật. Chỉ đổi trạng thái thành `done` khi mọi mục đều đạt; nếu không, giữ `doing` hoặc chuyển `blocked` và ghi lý do vào cột Ghi chú.
8. Báo lại: đã làm gì, kết quả kiểm chứng, điều gì chưa kiểm chứng được, task kế tiếp. Không tự làm task kế tiếp và không commit nếu chưa được yêu cầu.

Nếu đặc tả mâu thuẫn hoặc thiếu, chọn cách đơn giản nhất phù hợp với quy tắc nghiệp vụ, cập nhật `DOC.md` và nêu trong báo cáo. Chỉ hỏi khi lựa chọn làm thay đổi trải nghiệm hoặc phạm vi.
