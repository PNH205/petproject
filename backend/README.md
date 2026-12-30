# Photo Studio – Backend

REST API dùng chung cho website và ứng dụng di động. Thiết kế đầy đủ: [document/DOC.md](../document/DOC.md).

## Chạy thử ngay, chưa cần tài khoản nào

```bash
npm install
npm run dev:memory
```

Lệnh này tạo cơ sở dữ liệu tạm kèm tài khoản mẫu và in thông tin đăng nhập. Dữ liệu mất khi tắt (Ctrl + C). Lần chạy đầu tải MongoDB khoảng 600 MB.

## Chạy với dữ liệu thật

1. Sao chép `.env.example` thành `.env`.
2. Điền `JWT_SECRET` bằng chuỗi tạo từ lệnh ghi trong file.
3. Điền `MONGODB_URI` và `CLOUDINARY_URL` theo hai phần dưới.
4. Điền `BANK_ID`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME` để khách nhận được mã QR. `BANK_ID` là mã BIN hoặc tên ngắn của ngân hàng, tra tại <https://api.vietqr.io/v2/banks>. Bỏ trống thì API mã QR trả `503`, phần còn lại vẫn chạy.
5. Điền `SEED_PASSWORD`, chạy `npm run seed` để tạo tài khoản và gói mẫu.
6. Chạy `npm run dev`.

### Đăng ký Cloudinary

1. Mở <https://cloudinary.com>, chọn đăng ký miễn phí và xác nhận email.
2. Trong trang quản trị, mở mục API Keys.
3. Sao chép dòng `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>`, thay hai phần đầu bằng khóa thật.
4. Dán vào `.env`.

### Đăng ký MongoDB Atlas

1. Mở <https://www.mongodb.com/atlas>, đăng ký và tạo cluster miễn phí.
2. Tạo database user với mật khẩu riêng.
3. Trong Network Access, thêm địa chỉ IP của máy đang dùng.
4. Chọn Connect, Drivers, sao chép chuỗi kết nối, thêm tên cơ sở dữ liệu `photo-studio` trước dấu `?`.
5. Dán vào `MONGODB_URI` trong `.env`.

`.env` chứa khóa bí mật: không commit, không gửi cho người khác và không chụp màn hình đưa vào báo cáo.

## Kiểm thử

```bash
npm test
```

Kiểm thử dùng cơ sở dữ liệu tạm, không đụng đến Atlas hay Cloudinary.

Mỗi file kiểm thử mở một MongoDB tạm, chiếm khoảng 300 MB trong thư mục tạm của Windows. Gặp lỗi `fassert` thì kiểm tra dung lượng ổ đĩa trước.

Thử việc bảo vệ ảnh với Cloudinary thật (cần `CLOUDINARY_URL` trong `.env`):

```bash
node scripts/check-storage.js
```

Script tải một ảnh lên thư mục `photo-studio/storage-check`, kiểm tra dấu mờ, chữ ký, hạn tải, rồi xóa đúng ảnh đó. Thêm đường dẫn file ở cuối lệnh để lưu ảnh xem trước.

## Triển khai

Cấu hình cho [Render](https://render.com) nằm ở `render.yaml` tại thư mục gốc của repository. Gói miễn phí tạm ngủ sau 15 phút không có truy cập và mất khoảng một phút để chạy lại: **mở `/api/v1/health` vài phút trước khi trình diễn**.

1. **Tạo file `backend/.env.production`** (git đã bỏ qua) gồm hai dòng, không dùng lại mật khẩu của máy phát triển:
   - `MONGODB_URI`: như trong `.env`, nhưng đổi tên cơ sở dữ liệu thành `photo-studio-prod` để tách khỏi dữ liệu thử.
   - `SEED_PASSWORD`: mật khẩu mới, ít nhất 8 ký tự.
2. **Tạo dữ liệu mẫu:** `node --env-file=.env.production scripts/seed.js`
3. **Đẩy mã nguồn lên GitHub.** Trên Render chọn New, Blueprint, rồi chọn repository này.
4. **Điền các biến Render hỏi:**
   - `MONGODB_URI`: giống `.env.production`
   - `CLOUDINARY_URL`, `BANK_ID`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME`

   `JWT_SECRET` do Render tự tạo. Blueprint tạo cả API lẫn website, địa chỉ của hai bên đã khai báo sẵn trong `render.yaml`. Nếu Render thêm đuôi vào tên vì trùng, sửa địa chỉ ở `render.yaml` và `mobile/eas.json`.
5. **Cho phép Render vào Atlas:** trong trang dịch vụ trên Render, mở Connect, Outbound và sao chép các dải IP; thêm từng dải vào Network Access của Atlas. Sau đó chọn Manual Deploy nếu lần đầu chưa kết nối được.
6. **Kiểm tra:** `node --env-file=.env.production scripts/check-deploy.js https://pstudio-booking-api.onrender.com https://pstudio-booking-web.onrender.com`

Nếu script báo tăng hoặc giảm `TRUST_PROXY`, sửa giá trị trong `render.yaml`, đẩy lên và chạy lại đến khi cả hai kiểm tra về IP đều đạt.

## Đã có

- Đăng ký, đăng nhập, hồ sơ, đổi mật khẩu
- Quản lý tài khoản nhân viên và khách hàng
- Quản lý gói chụp, ảnh bìa
- Đơn đặt lịch: tạo, xem, tìm, sửa, nhật ký
- Duyệt, từ chối, hủy đơn; xếp ekip, đổi lịch, đổi người chỉnh ảnh
- Lịch ekip, nhân viên rảnh, ca nghỉ
- Album nháp: đánh dấu đã chụp, tải, xem, xóa ảnh, gửi album cho khách
- Chọn ảnh: chọn và ghi chú, gửi danh sách, tính phí vượt gói, mở lại chọn ảnh
- Album hoàn thiện: nộp bản chỉnh, gửi album, yêu cầu sửa, xác nhận, tải ảnh bằng URL có hạn
- Thanh toán: mã QR, khách báo chuyển khoản, admin đối soát, ghi tiền mặt, hoàn tiền, hủy khoản; bàn giao
- Thông báo, thống kê
