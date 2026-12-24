# Giai đoạn 3 – Ứng dụng di động

**Mục tiêu:** khách hoàn thành mọi phần việc trên điện thoại Android.

**Đọc trước:** DOC.md mục 4.2 (A1 đến A11), 4.5 và 7.2.

## Thứ tự

3.1 khung → 3.2 đặt lịch → 3.3 đơn của tôi → 3.4 thanh toán → 3.5 chọn ảnh → 3.6 duyệt album → 3.7 tải ảnh. Task 3.8 là P2.

3.4 và 3.5 độc lập với nhau, làm trước task nào cũng được.

## Quyết định chung

- React Native với Expo, JavaScript, React Navigation, TanStack Query, `expo-image`, `expo-secure-store`.
- Tra tài liệu của đúng phiên bản Expo được cài. Cài thư viện bằng `npx expo install` để khớp phiên bản. Ưu tiên thư viện chạy được trong Expo Go.
- Màn hình chi tiết đơn là trung tâm: mỗi trạng thái có đúng một hành động chính.
- Mỗi màn hình có trạng thái đang tải, trống, lỗi kèm nút thử lại, và kéo để làm mới.
- Gặp `409` thì báo đơn đã thay đổi và tải lại.
- `EXPO_PUBLIC_API_URL` chỉ chứa địa chỉ API. Mọi biến `EXPO_PUBLIC_` đều nằm lộ trong ứng dụng, không đặt khóa bí mật.

## Chạy trên điện thoại thật

Điện thoại không gọi được `localhost` của máy tính. Dùng địa chỉ API đã triển khai ở 4.1, hoặc chạy `npm run dev` và dùng địa chỉ IP trong mạng nội bộ. Lệnh `dev:memory` chỉ mở cho máy đang chạy nên điện thoại không gọi được.

Máy này chưa có trình giả lập Android. Việc kiểm chứng trên điện thoại cần người dùng thao tác; mỗi task phải liệt kê rõ các bước cần thử và chỉ đánh dấu hoàn thành sau khi người dùng xác nhận.

## Hoàn thành giai đoạn khi

Khách đi hết luồng trên điện thoại; phần của studio thao tác trên website.
