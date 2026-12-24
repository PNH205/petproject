# Giai đoạn 4 – Phát hành

**Mục tiêu:** người khác cài ứng dụng, mở website và dùng thử được mà không cần máy của bạn.

## Thứ tự

- 4.1 ngay sau 1.7
- 4.2 ngay sau 2.6
- 4.3 ngay sau 3.1, để thử việc tạo APK từ sớm
- 4.4 → 4.5 vào ngày cuối

## Quyết định chung

- Triển khai cần tài khoản của người dùng. Claude chuẩn bị cấu hình và hướng dẫn; người dùng tự đăng ký, đăng nhập và nhập khóa bí mật trên trang của nhà cung cấp.
- Hỏi trước khi đưa mã nguồn hoặc dữ liệu lên dịch vụ mới.
- Môi trường thật dùng `JWT_SECRET` và mật khẩu admin riêng, khác với máy phát triển.
- **Chốt mã nguồn:** từ khi bắt đầu 4.5 chỉ sửa lỗi chặn luồng chính.

## Hoàn thành giai đoạn khi

Có địa chỉ website, địa chỉ API, file APK và hướng dẫn; TC01 đạt trên bản đã triển khai.
