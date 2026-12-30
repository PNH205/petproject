# Photo Studio – Tài liệu phân tích và thiết kế hệ thống

**Đề tài 08:** Photo Studio – Dịch vụ nhiếp ảnh

| Ứng dụng | Người dùng | Vai trò trong hệ thống |
|---|---|---|
| Website | Quản trị viên, nhân viên | Quản lý gói chụp, lịch ekip, album bản nháp, ảnh khách chọn và bàn giao |
| Android (React Native) | Khách hàng | Chọn gói, gửi yêu cầu, thanh toán bằng mã QR, chọn ảnh cần chỉnh và xác nhận album |

**Trạng thái tài liệu:** backend, website và ứng dụng đã làm xong các chức năng P1 và P2, trừ giao diện đăng ký ngày nghỉ (W10); đang triển khai. Các quyết định nằm ở [mục 10](#10-các-quyết-định-thiết-kế).

## Mục lục

1. [Mô tả bài toán](#1-mô-tả-bài-toán)
2. [Vai trò người dùng](#2-vai-trò-người-dùng)
3. [Luồng hoạt động của hệ thống](#3-luồng-hoạt-động-của-hệ-thống)
4. [Chức năng và use case](#4-chức-năng-và-use-case)
5. [Tổ chức dữ liệu](#5-tổ-chức-dữ-liệu)
6. [Thiết kế REST API](#6-thiết-kế-rest-api)
7. [Thiết kế giao diện](#7-thiết-kế-giao-diện)
8. [Kiến trúc hệ thống](#8-kiến-trúc-hệ-thống)
9. [Kế hoạch thực hiện](#9-kế-hoạch-thực-hiện)
10. [Các quyết định thiết kế](#10-các-quyết-định-thiết-kế)

---

## 1. Mô tả bài toán

### 1.1. Vấn đề thực tế

Tài liệu giả định một studio quy mô nhỏ hoặc vừa, đang nhận lịch qua tin nhắn, ghi lịch vào sổ hoặc bảng tính và gửi ảnh qua các dịch vụ lưu trữ. Cách làm này dễ phát sinh các vấn đề:

| Vấn đề | Hậu quả |
|---|---|
| Yêu cầu của khách nằm rải rác trong tin nhắn | Bỏ sót yêu cầu, nhầm gói hoặc nhầm giá |
| Lịch ekip xếp thủ công | Một thợ chụp bị xếp hai buổi trùng giờ |
| Khách chọn ảnh bằng cách nhắn tên file | Sai ảnh, thiếu ghi chú, khó đếm số ảnh vượt gói |
| Không theo dõi được tiến độ | Khách phải hỏi nhiều lần, studio phải trả lời thủ công |
| Không có bằng chứng xác nhận | Tranh cãi về số lần chỉnh sửa hoặc việc đã nhận ảnh |

> Các vấn đề trên là giả định, cần hỏi ít nhất một studio thật để kiểm chứng rồi cập nhật lại bảng.

### 1.2. Giải pháp

Hệ thống quản lý trọn vòng đời của một buổi chụp trên cùng một đơn đặt lịch: gửi yêu cầu, xếp ekip, chụp, chọn ảnh, chỉnh ảnh, xác nhận và bàn giao.

### 1.3. Lợi ích

- **Khách hàng:** biết rõ giá và quyền lợi của gói, chọn ảnh ngay trên điện thoại, luôn thấy đơn đang ở bước nào.
- **Nhân viên:** biết lịch của mình, biết chính xác ảnh nào cần chỉnh và chỉnh thế nào.
- **Quản trị viên:** tránh trùng lịch, kiểm soát tiến độ, công nợ và lịch sử xử lý.

### 1.4. Phạm vi

**Có trong phiên bản đầu:** tài khoản và phân quyền, gói chụp, đơn đặt lịch, lịch ekip, album bản nháp, chọn ảnh, album hoàn thiện, yêu cầu sửa, xác nhận, bàn giao, thanh toán chuyển khoản bằng mã QR do admin đối soát, thông báo trong ứng dụng, thống kê cơ bản.

**Chưa làm:** cổng thanh toán và tự động đối soát giao dịch, chat, chỉnh ảnh trong ứng dụng, quản lý phòng và thiết bị, nhiều chi nhánh, ứng dụng iOS, thông báo đẩy.

### 1.5. Thuật ngữ

| Thuật ngữ | Ý nghĩa |
|---|---|
| Gói chụp | Dịch vụ có giá, thời lượng, số ảnh chỉnh sửa đi kèm và số lần yêu cầu sửa |
| Đơn (booking) | Một yêu cầu chụp của khách và toàn bộ quá trình xử lý |
| Ekip | Các nhân viên tham gia buổi chụp: thợ chụp, trợ lý, trang điểm |
| Album bản nháp | Ảnh gốc đã nén và đóng dấu mờ để khách xem và chọn |
| Album hoàn thiện | Phiên bản đã chỉnh của những ảnh khách chọn |
| Ảnh vượt gói | Số ảnh được chọn nhiều hơn số ảnh đi kèm gói, tính thêm phí |

---

## 2. Vai trò người dùng

| Vai trò | Mã | Ứng dụng | Mô tả |
|---|---|---|---|
| Quản trị viên | `admin` | Website | Chủ hoặc quản lý studio, điều phối toàn bộ công việc |
| Nhân viên | `staff` | Website | Có một hoặc nhiều vị trí: `photographer`, `assistant`, `makeup`, `editor` |
| Khách hàng | `customer` | Android | Người đặt dịch vụ, tự đăng ký tài khoản |

Tài khoản nhân viên do quản trị viên tạo. API đăng ký công khai luôn tạo tài khoản `customer`, không nhận vai trò từ phía client.

### Ma trận quyền

"Được phân công" nghĩa là nhân viên nằm trong ekip của đơn hoặc là người chỉnh ảnh của đơn đó.

| Chức năng | Admin | Staff | Customer |
|---|---|---|---|
| Xem gói chụp đang bán | Có | Có | Có (không cần đăng nhập) |
| Thêm, sửa, ngừng bán gói | Có | – | – |
| Quản lý tài khoản | Có | – | Chỉ hồ sơ của mình |
| Tạo đơn, sửa đơn khi chờ duyệt | – | – | Đơn của mình |
| Xem đơn | Tất cả | Đơn được phân công | Đơn của mình |
| Duyệt, từ chối, xếp ekip, đổi lịch | Có | – | – |
| Hủy đơn | Có | – | Đơn của mình, theo quy tắc BR-04 |
| Xem lịch | Tất cả | Lịch của mình | – |
| Đăng ký ngày nghỉ | Cho mọi nhân viên | Cho mình | – |
| Đánh dấu đã chụp | Có | Ekip của đơn | – |
| Tải ảnh nháp, gửi album nháp | Có | Đơn được phân công | – |
| Chọn ảnh, gửi danh sách | – | – | Đơn của mình |
| Tải ảnh đã chỉnh, gửi album hoàn thiện | Có | Người chỉnh ảnh của đơn | – |
| Yêu cầu sửa, xác nhận album | – | – | Đơn của mình |
| Lấy mã QR, báo đã chuyển khoản | – | – | Đơn của mình |
| Đối soát, ghi nhận thanh toán, bàn giao | Có | – | Chỉ xem thanh toán của mình |
| Tải ảnh chất lượng cao | Có | Người chỉnh ảnh của đơn | Đơn của mình, sau bàn giao |
| Thống kê | Có | – | – |

---

## 3. Luồng hoạt động của hệ thống

### 3.1. Luồng tổng quát

```mermaid
sequenceDiagram
    actor KH as Khách hàng (Android)
    participant API as Backend
    actor AD as Quản trị viên (Web)
    actor NV as Nhân viên (Web)

    KH->>API: Chọn gói, gửi yêu cầu chụp
    API-->>AD: Thông báo có đơn mới
    AD->>API: Duyệt đơn, chốt giờ, xếp ekip
    API-->>KH: Thông báo lịch đã xác nhận
    API-->>NV: Thông báo được phân công
    KH->>API: Quét mã QR đặt cọc, báo đã chuyển khoản
    AD->>API: Đối soát, xác nhận tiền cọc
    NV->>API: Đánh dấu đã chụp, tải ảnh nháp
    NV->>API: Gửi album bản nháp
    API-->>KH: Thông báo mời chọn ảnh
    KH->>API: Chọn ảnh, ghi chú, gửi danh sách
    API-->>NV: Thông báo ảnh cần chỉnh
    NV->>API: Tải ảnh đã chỉnh, gửi album hoàn thiện
    API-->>KH: Thông báo mời duyệt album
    opt Khách chưa hài lòng và còn lượt sửa
        KH->>API: Đánh dấu ảnh, gửi yêu cầu sửa
        NV->>API: Tải bản sửa, gửi lại album
    end
    KH->>API: Xác nhận album
    KH->>API: Quét mã QR trả phần còn lại, báo đã chuyển khoản
    AD->>API: Đối soát, xác nhận đủ tiền, bàn giao
    API-->>KH: Mở quyền tải ảnh chất lượng cao
```

### 3.2. Dữ liệu đi từ đâu đến đâu

| Bước | Tạo ra bởi | Backend xử lý | Kết quả trả về cho |
|---|---|---|---|
| Gửi yêu cầu | Khách, Android | Kiểm tra gói, sao chép giá tại thời điểm đặt, tạo đơn | Admin, Website |
| Xếp lịch | Admin, Website | Kiểm tra trùng lịch, lưu ca làm | Khách và nhân viên |
| Thanh toán | Khách, Android | Tính số tiền, tạo mã QR, lưu khoản chờ đối soát | Admin, Website |
| Ảnh nháp | Nhân viên, Website | Lưu ảnh, tạo bản xem trước có dấu mờ | Khách, Android |
| Chọn ảnh | Khách, Android | Đếm ảnh, tính phí vượt gói, khóa danh sách | Người chỉnh ảnh, Website |
| Ảnh hoàn thiện | Người chỉnh ảnh, Website | Gắn bản chỉnh vào đúng ảnh gốc | Khách, Android |
| Xác nhận | Khách, Android | Ghi thời điểm xác nhận | Admin, Website |
| Bàn giao | Admin, Website | Kiểm tra công nợ, mở quyền tải | Khách, Android |

### 3.3. Trạng thái của đơn

```mermaid
stateDiagram-v2
    [*] --> pending: Khách gửi yêu cầu
    pending --> confirmed: Duyệt và xếp ekip
    pending --> rejected: Từ chối
    pending --> cancelled: Hủy
    confirmed --> cancelled: Hủy
    confirmed --> shot: Đã chụp
    shot --> selecting: Gửi album nháp
    selecting --> editing: Khách gửi danh sách ảnh
    editing --> selecting: Admin mở lại chọn ảnh
    editing --> reviewing: Gửi album hoàn thiện
    reviewing --> editing: Khách yêu cầu sửa
    reviewing --> approved: Khách xác nhận
    approved --> delivered: Bàn giao
    rejected --> [*]
    cancelled --> [*]
    delivered --> [*]
```

| Mã chuyển | Từ → đến | Người thực hiện | Điều kiện |
|---|---|---|---|
| T1 | `pending` → `confirmed` | Admin | Có giờ bắt đầu và kết thúc, ít nhất một thợ chụp, một người chỉnh ảnh, không ai trong ekip trùng lịch |
| T2 | `pending` → `rejected` | Admin | Có lý do |
| T3 | `pending`, `confirmed` → `cancelled` | Khách, Admin | Có lý do, thỏa BR-04; xóa ca làm của ekip |
| T4 | `confirmed` → `shot` | Ekip được phân công, Admin | Đã đến giờ bắt đầu buổi chụp |
| T5 | `shot` → `selecting` | Nhân viên được phân công, Admin | Số ảnh nháp không ít hơn số ảnh đi kèm gói |
| T6 | `selecting` → `editing` | Khách | Đã chọn ít nhất một ảnh |
| T7 | `editing` → `selecting` | Admin | Chưa có ảnh nào được tải bản chỉnh |
| T8 | `editing` → `reviewing` | Người chỉnh ảnh, Admin | Mọi ảnh được chọn đều có bản chỉnh, không còn yêu cầu sửa chưa xử lý |
| T9 | `reviewing` → `editing` | Khách | Còn lượt sửa, đã đánh dấu ít nhất một ảnh kèm ghi chú |
| T10 | `reviewing` → `approved` | Khách | Không còn ảnh đang đánh dấu cần sửa |
| T11 | `approved` → `delivered` | Admin | Số tiền còn thiếu bằng 0 |

Mọi chuyển trạng thái ngoài bảng này đều bị backend từ chối với mã `409`.

### 3.4. Quy tắc nghiệp vụ

| Mã | Quy tắc |
|---|---|
| BR-01 | Thông tin và giá gói được sao chép vào đơn khi đặt. Studio đổi giá sau đó không ảnh hưởng đơn cũ. |
| BR-02 | Hai ca của cùng một nhân viên bị coi là trùng khi `A.startAt < B.endAt` và `A.endAt > B.startAt`. Ngày nghỉ cũng được tính là một ca. |
| BR-03 | Khách chỉ đề xuất ngày và buổi. Giờ chính thức do admin chốt khi duyệt. |
| BR-04 | Khách tự hủy được khi đơn `pending`, hoặc khi `confirmed` và còn ít nhất 48 giờ trước giờ chụp. Sau mốc đó khách phải liên hệ studio để admin hủy. |
| BR-05 | Phí vượt gói = `max(0, số ảnh chọn − số ảnh đi kèm) × đơn giá ảnh thêm`. Ứng dụng phải hiển thị phí này trước khi khách gửi danh sách. |
| BR-06 | Chọn ít hơn số ảnh đi kèm vẫn hợp lệ nhưng không được giảm giá; ứng dụng cảnh báo trước khi gửi. |
| BR-07 | Tổng tiền = giá gói + phí vượt gói. Còn thiếu = tổng tiền − (cọc + thanh toán) + hoàn tiền. Chỉ tính các khoản `confirmed`. |
| BR-08 | Tiền cọc đề nghị là 30% giá gói. Chưa cọc thì đơn hiện cảnh báo trên website; hệ thống không tự hủy đơn. |
| BR-09 | Mỗi lần gửi yêu cầu sửa (T9) dùng một lượt, bất kể số ảnh trong lần đó. |
| BR-10 | Trước khi bàn giao, khách chỉ nhận bản xem trước có dấu mờ. Bản chất lượng cao chỉ mở sau khi đơn `delivered`. |
| BR-11 | Mỗi lần đổi trạng thái, đổi lịch hoặc ghi nhận tiền đều ghi vào nhật ký, không sửa hay xóa được. |
| BR-12 | Số tiền trong mã QR do backend tính, client không được gửi số tiền. Khoản cọc trả được từ khi đơn `confirmed` và chưa có khoản nào; phần còn lại trả được khi đơn ở `editing`, `reviewing` hoặc `approved`. |
| BR-13 | Khách báo đã chuyển khoản chỉ tạo khoản `pending`. Tiền chỉ được tính sau khi admin đối soát và xác nhận. Mỗi đơn có tối đa một khoản `pending`. |

---

## 4. Chức năng và use case

### 4.1. Sơ đồ use case

```mermaid
flowchart LR
    KH([Khách hàng])
    NV([Nhân viên])
    AD([Quản trị viên])

    subgraph Android
        UC01(UC01 Đăng ký, đăng nhập)
        UC02(UC02 Xem gói chụp)
        UC03(UC03 Gửi yêu cầu chụp)
        UC04(UC04 Theo dõi, sửa, hủy đơn)
        UC05(UC05 Chọn ảnh cần chỉnh)
        UC06(UC06 Duyệt album hoàn thiện)
        UC07(UC07 Tải ảnh bàn giao)
        UC17(UC17 Thanh toán bằng mã QR)
    end

    subgraph Website
        UC08(UC08 Quản lý gói chụp)
        UC09(UC09 Duyệt đơn và xếp ekip)
        UC10(UC10 Quản lý lịch ekip)
        UC11(UC11 Tạo album bản nháp)
        UC12(UC12 Chỉnh ảnh theo lựa chọn)
        UC13(UC13 Đối soát thanh toán)
        UC14(UC14 Bàn giao album)
        UC15(UC15 Quản lý tài khoản)
        UC16(UC16 Xem thống kê)
    end

    KH --- UC01 & UC02 & UC03 & UC04 & UC05 & UC06 & UC07 & UC17
    UC10 & UC11 & UC12 --- NV
    UC08 & UC09 & UC10 & UC11 & UC12 & UC13 & UC14 & UC15 & UC16 --- AD
```

Nhân viên và quản trị viên đăng nhập trên website bằng cùng cơ chế với UC01, nhưng không tự đăng ký.

### 4.2. Danh sách chức năng

Mức ưu tiên: **P1** là bắt buộc để chạy trọn luồng chính, **P2** làm sau khi luồng chính ổn định.

| Mã | Chức năng Android | Ưu tiên |
|---|---|---|
| A1 | Đăng ký, đăng nhập, đăng xuất | P1 |
| A2 | Xem danh sách và chi tiết gói chụp | P1 |
| A3 | Gửi yêu cầu chụp | P1 |
| A4 | Xem danh sách đơn, chi tiết và dòng thời gian tiến độ | P1 |
| A5 | Sửa đơn chờ duyệt, hủy đơn | P1 |
| A6 | Xem album nháp, chọn ảnh, ghi chú, gửi danh sách | P1 |
| A7 | Xem album hoàn thiện, yêu cầu sửa, xác nhận | P1 |
| A8 | Tải ảnh sau bàn giao | P1 |
| A11 | Thanh toán bằng mã QR, xem các khoản đã trả | P1 |
| A9 | Danh sách thông báo | P2 |
| A10 | Sửa hồ sơ, đổi mật khẩu | P2 |

| Mã | Chức năng Website | Ưu tiên |
|---|---|---|
| W1 | Đăng nhập, điều hướng theo vai trò | P1 |
| W2 | Quản lý gói chụp | P1 |
| W3 | Danh sách đơn, lọc và tìm kiếm | P1 |
| W4 | Duyệt, từ chối, hủy đơn, xếp ekip, đổi lịch | P1 |
| W5 | Xem lịch ekip theo tuần | P1 |
| W6 | Tải ảnh nháp, gửi album nháp | P1 |
| W7 | Xem ảnh khách chọn, tải ảnh đã chỉnh, gửi album hoàn thiện | P1 |
| W8 | Đối soát khoản chuyển khoản, ghi nhận tiền mặt, bàn giao | P1 |
| W9 | Quản lý tài khoản nhân viên và khách hàng | P1 |
| W10 | Đăng ký ngày nghỉ (đã có API, chưa có giao diện) | P2 |
| W11 | Bảng thống kê | P2 |
| W12 | Danh sách thông báo, nhật ký đơn | P2 |

### 4.3. Đặc tả use case chi tiết

#### UC01 – Đăng ký, đăng nhập

| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng; nhân viên và admin chỉ đăng nhập |
| Tiền điều kiện | Có kết nối mạng |
| Luồng chính | 1. Khách nhập họ tên, email, số điện thoại, mật khẩu.<br>2. Backend kiểm tra dữ liệu, băm mật khẩu, tạo tài khoản `customer`.<br>3. Backend trả token và thông tin người dùng.<br>4. Ứng dụng lưu token và mở trang chủ; nếu khách đang làm dở, ví dụ xem một gói, thì quay lại màn hình đó. |
| Ngoại lệ | Email đã tồn tại: báo lỗi tại ô email.<br>Sai email hoặc mật khẩu: báo chung "Email hoặc mật khẩu không đúng".<br>Tài khoản bị khóa: từ chối đăng nhập.<br>Nhân viên hoặc admin đăng nhập trên ứng dụng: báo dùng website, không giữ phiên. |
| Kết quả | Người dùng có phiên đăng nhập hợp lệ |

#### UC03 – Gửi yêu cầu chụp

| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Tiền điều kiện | Đã đăng nhập; gói đang được bán |
| Luồng chính | 1. Khách mở chi tiết gói, bấm "Đặt lịch".<br>2. Khách chọn ngày, buổi (sáng, chiều, tối), địa điểm (studio hoặc bên ngoài), số người và ghi chú.<br>3. Ứng dụng hiển thị tóm tắt, giá gói và tiền cọc đề nghị.<br>4. Khách xác nhận gửi.<br>5. Backend sao chép thông tin gói, tạo đơn `pending`, thông báo cho admin.<br>6. Ứng dụng mở chi tiết đơn vừa tạo. |
| Ngoại lệ | Ngày trong quá khứ: báo lỗi tại ô ngày.<br>Chụp bên ngoài nhưng thiếu địa chỉ: yêu cầu nhập.<br>Gói vừa ngừng bán: báo lỗi, quay lại danh sách gói.<br>Mất mạng: giữ nguyên biểu mẫu để gửi lại. |
| Kết quả | Đơn ở trạng thái `pending` |

#### UC04 – Theo dõi, sửa, hủy đơn

| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Tiền điều kiện | Có ít nhất một đơn |
| Luồng chính | 1. Khách mở "Đơn của tôi", chọn một đơn.<br>2. Ứng dụng hiển thị dòng thời gian, lịch, ekip, chi phí và hành động phù hợp với trạng thái. |
| Luồng phụ | **Sửa:** chỉ khi `pending`, sửa được ngày, buổi, địa điểm, số người, ghi chú.<br>**Hủy:** khách nhập lý do và xác nhận; backend kiểm tra BR-04. |
| Ngoại lệ | Admin vừa duyệt khi khách đang sửa: báo đơn đã thay đổi và tải lại.<br>Quá hạn tự hủy: hiển thị số điện thoại studio. |
| Kết quả | Đơn được cập nhật hoặc chuyển sang `cancelled` |

#### UC05 – Chọn ảnh cần chỉnh

| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Tiền điều kiện | Đơn ở trạng thái `selecting` |
| Luồng chính | 1. Khách mở album nháp dạng lưới.<br>2. Khách chạm để phóng to, đánh dấu chọn và nhập ghi chú chỉnh sửa cho từng ảnh.<br>3. Mỗi thay đổi được lưu ngay lên backend.<br>4. Thanh dưới hiển thị số ảnh đã chọn, số ảnh đi kèm và phí vượt gói.<br>5. Khách bấm "Gửi danh sách", xem tóm tắt và xác nhận.<br>6. Backend đếm lại, tính phí, chuyển đơn sang `editing`, thông báo cho người chỉnh ảnh. |
| Ngoại lệ | Chưa chọn ảnh nào: khóa nút gửi.<br>Vượt hoặc thiếu so với gói: hiển thị cảnh báo theo BR-05, BR-06.<br>Lưu một ảnh thất bại: trả ảnh về trạng thái cũ và báo lỗi. |
| Kết quả | Danh sách bị khóa; muốn đổi phải nhờ admin mở lại (T7) |

#### UC06 – Duyệt album hoàn thiện

| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Tiền điều kiện | Đơn ở trạng thái `reviewing` |
| Luồng chính | 1. Khách xem từng ảnh đã chỉnh và so sánh với bản nháp.<br>2. Khách bấm "Xác nhận album" và đồng ý trong hộp thoại.<br>3. Backend ghi thời điểm, chuyển đơn sang `approved`, thông báo cho admin.<br>4. Ứng dụng hiển thị số tiền còn thiếu nếu có. |
| Luồng phụ | **Yêu cầu sửa:** khách đánh dấu ảnh, nhập ghi chú bắt buộc, bấm "Gửi yêu cầu sửa". Backend tăng số lượt đã dùng và chuyển đơn về `editing`. |
| Ngoại lệ | Hết lượt sửa: ẩn nút yêu cầu sửa, hướng dẫn liên hệ studio.<br>Còn ảnh đánh dấu mà bấm xác nhận: yêu cầu bỏ đánh dấu hoặc gửi yêu cầu sửa. |
| Kết quả | Đơn `approved` hoặc quay lại `editing` |

#### UC09 – Duyệt đơn và xếp ekip

| Mục | Nội dung |
|---|---|
| Tác nhân | Quản trị viên |
| Tiền điều kiện | Đơn ở trạng thái `pending` |
| Luồng chính | 1. Admin mở đơn và xem mong muốn của khách.<br>2. Admin nhập giờ bắt đầu; giờ kết thúc được gợi ý theo thời lượng gói.<br>3. Website hiển thị nhân viên rảnh trong khung giờ, theo từng vị trí.<br>4. Admin chọn ekip và người chỉnh ảnh, bấm "Duyệt đơn".<br>5. Backend kiểm tra trùng lịch lần nữa, lưu ca làm, chuyển đơn sang `confirmed`.<br>6. Khách và nhân viên nhận thông báo. |
| Luồng phụ | **Từ chối:** nhập lý do, đơn sang `rejected`.<br>**Đổi lịch:** với đơn `confirmed`, admin đổi giờ hoặc ekip; hệ thống kiểm tra lại và thông báo cho người liên quan. |
| Ngoại lệ | Nhân viên vừa bị xếp ca khác: trả `409` kèm tên người bị trùng, không lưu phần nào.<br>Khách vừa hủy đơn: báo trạng thái mới. |
| Kết quả | Đơn `confirmed`, ca làm xuất hiện trên lịch |

#### UC10 – Quản lý lịch ekip

| Mục | Nội dung |
|---|---|
| Tác nhân | Quản trị viên, nhân viên |
| Tiền điều kiện | Đã đăng nhập website |
| Luồng chính | 1. Người dùng mở lịch tuần.<br>2. Admin thấy mọi nhân viên và lọc theo người; nhân viên chỉ thấy lịch của mình.<br>3. Bấm vào một ca để mở chi tiết đơn. |
| Luồng phụ | **Đăng ký nghỉ:** chọn khoảng thời gian và lý do. |
| Ngoại lệ | Khoảng nghỉ trùng ca chụp đã xếp: từ chối và hiển thị ca bị trùng. |
| Kết quả | Lịch hiển thị đúng tình trạng bận và rảnh |

#### UC11 – Tạo album bản nháp

| Mục | Nội dung |
|---|---|
| Tác nhân | Nhân viên được phân công, quản trị viên |
| Tiền điều kiện | Đơn ở trạng thái `shot` (nhân viên đã bấm "Đã chụp xong") |
| Luồng chính | 1. Người dùng kéo thả nhiều ảnh vào trang album.<br>2. Website tải theo từng lô và hiển thị tiến độ từng ảnh.<br>3. Backend kiểm tra định dạng, dung lượng, lưu ảnh và thông tin ảnh.<br>4. Người dùng xóa ảnh không đạt.<br>5. Người dùng bấm "Gửi album cho khách"; đơn sang `selecting`. |
| Ngoại lệ | Một số ảnh lỗi: giữ ảnh thành công, cho thử lại ảnh lỗi.<br>Chưa đủ số ảnh tối thiểu: không cho gửi, hiển thị số ảnh còn thiếu. |
| Kết quả | Khách xem được album nháp trên Android |

#### UC12 – Chỉnh ảnh theo lựa chọn

| Mục | Nội dung |
|---|---|
| Tác nhân | Người chỉnh ảnh của đơn, quản trị viên |
| Tiền điều kiện | Đơn ở trạng thái `editing` |
| Luồng chính | 1. Người chỉnh ảnh mở danh sách ảnh khách chọn kèm ghi chú.<br>2. Tải ảnh gốc về và chỉnh bằng phần mềm bên ngoài.<br>3. Tải bản chỉnh lên đúng ảnh tương ứng.<br>4. Website hiển thị tiến độ, ví dụ 12/20 ảnh.<br>5. Khi đủ ảnh, bấm "Gửi album hoàn thiện"; đơn sang `reviewing`. |
| Luồng phụ | Khi khách yêu cầu sửa, chỉ các ảnh bị đánh dấu được đưa lên đầu danh sách; tải bản mới sẽ xóa dấu cần sửa của ảnh đó. |
| Ngoại lệ | Còn ảnh thiếu bản chỉnh hoặc chưa sửa: không cho gửi, liệt kê các ảnh đó. |
| Kết quả | Khách nhận được album hoàn thiện để duyệt |

#### UC14 – Bàn giao album

| Mục | Nội dung |
|---|---|
| Tác nhân | Quản trị viên |
| Tiền điều kiện | Đơn ở trạng thái `approved` |
| Luồng chính | 1. Admin xem tổng tiền, đã thu và còn thiếu.<br>2. Admin xác nhận khoản thanh toán cuối (UC13).<br>3. Khi còn thiếu bằng 0, admin bấm "Bàn giao".<br>4. Backend chuyển đơn sang `delivered`, mở quyền tải và thông báo cho khách. |
| Ngoại lệ | Chưa thu đủ: khóa nút bàn giao và hiển thị số còn thiếu.<br>Ghi nhầm khoản tiền: admin hủy khoản đó kèm lý do rồi ghi lại. |
| Kết quả | Khách tải được ảnh chất lượng cao |

#### UC17 – Thanh toán bằng mã QR

| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng; quản trị viên đối soát ở UC13 |
| Tiền điều kiện | Đơn ở trạng thái cho phép thanh toán theo BR-12 |
| Luồng chính | 1. Khách bấm "Thanh toán" trong chi tiết đơn.<br>2. Backend tính số tiền cọc hoặc số còn thiếu, trả mã QR và thông tin chuyển khoản.<br>3. Ứng dụng hiển thị mã QR, ngân hàng, số tài khoản, số tiền và nội dung chuyển khoản là mã đơn bỏ dấu gạch.<br>4. Khách quét mã bằng ứng dụng ngân hàng, hoặc lưu ảnh mã nếu dùng cùng một điện thoại.<br>5. Khách bấm "Tôi đã chuyển khoản".<br>6. Backend tạo khoản `pending`, thông báo cho admin.<br>7. Admin kiểm tra tài khoản ngân hàng và xác nhận; khách nhận thông báo. |
| Ngoại lệ | Đã có khoản chờ đối soát: hiển thị "Đang chờ studio xác nhận", không tạo khoản mới.<br>Admin không thấy tiền: từ chối kèm lý do, khách có thể báo lại.<br>Không tải được ảnh mã QR: khách vẫn sao chép được số tài khoản và nội dung. |
| Kết quả | Khoản tiền `confirmed` và số còn thiếu giảm tương ứng |

> Khi trình diễn không cần chuyển tiền thật: bấm "Tôi đã chuyển khoản" rồi xác nhận trên website.

### 4.4. Các use case đơn giản

| Mã | Use case | Luồng tóm tắt | Ràng buộc |
|---|---|---|---|
| UC02 | Xem gói chụp | Xem danh sách, lọc theo loại, mở chi tiết | Chỉ hiện gói đang bán |
| UC07 | Tải ảnh bàn giao | Mở đơn đã bàn giao, tải từng ảnh hoặc tất cả về máy | Chỉ khi `delivered` |
| UC08 | Quản lý gói chụp | Thêm, sửa, ngừng bán | Không xóa hẳn gói; không ảnh hưởng đơn cũ |
| UC13 | Đối soát thanh toán | Xác nhận hoặc từ chối khoản khách báo; ghi trực tiếp khoản tiền mặt hoặc hoàn tiền | Từ chối phải có lý do; số tiền là số nguyên dương |
| UC15 | Quản lý tài khoản | Tạo nhân viên, sửa vị trí, khóa hoặc mở khóa | Không tự khóa mình; không khóa nhân viên còn ca chụp sắp tới |
| UC16 | Xem thống kê | Chọn khoảng thời gian, xem số đơn theo trạng thái, doanh thu, gói được đặt nhiều | Doanh thu tính từ khoản đã thu trừ hoàn tiền |

### 4.5. Yêu cầu phi chức năng

| Nhóm | Yêu cầu |
|---|---|
| Bảo mật | Mật khẩu băm bằng bcrypt; kiểm tra vai trò và quyền sở hữu đơn ở backend, không chỉ ẩn nút trên giao diện; giới hạn số lần thử đăng nhập |
| Riêng tư | Ảnh khách không truy cập được bằng đường dẫn công khai cố định; đường dẫn xem trước có chữ ký, đường dẫn tải bản đầy đủ có hạn dùng |
| Hiệu năng | Lưới ảnh dùng ảnh thu nhỏ và phân trang 30 ảnh mỗi lần |
| Toàn vẹn | Duyệt đơn và xếp ca nằm trong một transaction; bấm hai lần không tạo hai lần chuyển trạng thái |
| Khả dụng | Mỗi màn hình có đủ trạng thái đang tải, trống, lỗi và nút thử lại |
| Định dạng | Tiền lưu bằng số nguyên VND; thời gian lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh` |

---

## 5. Tổ chức dữ liệu

### 5.1. Quan hệ giữa các collection

```mermaid
erDiagram
    users ||--o{ bookings : "đặt"
    users |o--o{ bookings : "chỉnh ảnh"
    packages ||--o{ bookings : "được chọn"
    users ||--o{ crewSchedules : "có ca"
    bookings |o--o{ crewSchedules : "xếp ekip"
    bookings ||--o{ photos : "chứa"
    bookings ||--o{ payments : "thu tiền"
    bookings ||--o{ bookingLogs : "ghi nhật ký"
    users ||--o{ notifications : "nhận"
```

**Vì sao không có collection `albums`?** Mỗi đơn có đúng một album nháp và một album hoàn thiện, còn trạng thái của chúng trùng với trạng thái đơn. Vì vậy mỗi bản ghi `photos` chứa cả bản nháp lẫn bản chỉnh của cùng một ảnh. Album nháp là toàn bộ ảnh của đơn, album hoàn thiện là các ảnh có `selected = true`. Cách này luôn giữ đúng cặp ảnh gốc và ảnh đã chỉnh.

### 5.2. Chi tiết collection

Mọi collection có `_id`, `createdAt`. Các collection có dữ liệu thay đổi còn có `updatedAt`.

#### `users`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `fullName` | String | Bắt buộc |
| `email` | String | Bắt buộc, duy nhất, lưu chữ thường |
| `phone` | String | Bắt buộc |
| `passwordHash` | String | Không bao giờ trả về qua API |
| `role` | String | `admin`, `staff`, `customer` |
| `positions` | [String] | Chỉ với `staff`: `photographer`, `assistant`, `makeup`, `editor` |
| `isActive` | Boolean | Mặc định `true` |
| `scheduleVersion` | Number | Tăng mỗi khi thêm hoặc đổi ca, dùng để chống trùng lịch đồng thời (mục 8.4) |

#### `packages`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `name`, `description` | String | Bắt buộc |
| `category` | String | `portrait`, `wedding`, `family`, `event`, `product` |
| `price` | Number | VND |
| `durationMinutes` | Number | Thời lượng dự kiến |
| `includedPhotos` | Number | Số ảnh chỉnh sửa đi kèm, ít nhất 1 |
| `extraPhotoPrice` | Number | Đơn giá mỗi ảnh vượt gói |
| `maxRevisions` | Number | Số lượt yêu cầu sửa |
| `coverImage` | Object | `publicId`, `url`; ảnh giới thiệu, được phép công khai |
| `isActive` | Boolean | `false` là ngừng bán |

#### `bookings`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `code` | String | Mã cho người đọc, ví dụ `PS-7K3F9Q`, duy nhất |
| `customerId` | ObjectId → users | Bắt buộc |
| `packageId` | ObjectId → packages | Bắt buộc |
| `packageSnapshot` | Object | Bản sao `name`, `price`, `durationMinutes`, `includedPhotos`, `extraPhotoPrice`, `maxRevisions` |
| `preferredDate` | String | `YYYY-MM-DD` |
| `preferredSlot` | String | `morning`, `afternoon`, `evening` |
| `locationType` | String | `studio`, `outdoor` |
| `address` | String | Bắt buộc khi `outdoor` |
| `peopleCount` | Number | Ít nhất 1 |
| `customerNote` | String | Không bắt buộc |
| `startAt`, `endAt` | Date | Có sau khi duyệt |
| `editorId` | ObjectId → users | Có sau khi duyệt |
| `status` | String | Theo mục 3.3 |
| `extraPhotoCount` | Number | Tính khi khách gửi danh sách |
| `totalAmount` | Number | Giá gói + phí vượt gói |
| `revisionCount` | Number | Số lượt sửa đã dùng |
| `closeReason` | String | Lý do từ chối hoặc hủy |
| `selectionSubmittedAt`, `approvedAt`, `deliveredAt` | Date | Mốc thời gian |
| `photoVersion` | Number | Tăng mỗi khi thêm, xóa hoặc sửa ảnh, dùng để chống xung đột với việc chuyển trạng thái (mục 8.4). Không trả qua API |
| `paymentVersion` | Number | Tăng mỗi khi thêm hoặc đổi khoản tiền, dùng như `photoVersion`. Không trả qua API |

#### `crewSchedules`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `staffId` | ObjectId → users | Bắt buộc |
| `type` | String | `shoot`, `day_off` |
| `bookingId` | ObjectId → bookings | Chỉ với `shoot` |
| `position` | String | Vị trí trong buổi chụp: `photographer`, `assistant`, `makeup`; chỉ với `shoot` |
| `startAt`, `endAt` | Date | Bắt buộc |
| `note` | String | Lý do nghỉ |

Ekip của một đơn chỉ được lưu ở đây, không lặp lại trong `bookings`. Người chỉnh ảnh không chiếm khung giờ chụp nên lưu ở `bookings.editorId`.

#### `photos`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `bookingId` | ObjectId → bookings | Bắt buộc |
| `fileName` | String | Tên file gốc, giúp đối chiếu khi chỉnh |
| `draft` | Object | `publicId`, `format`, `width`, `height`, `bytes`, `uploadedBy`, `uploadedAt` |
| `selected` | Boolean | Mặc định `false` |
| `selectionNote` | String | Ghi chú chỉnh sửa của khách |
| `final` | Object, có thể `null` | Như `draft`, thêm `version` |
| `revision` | Object | `requested` (Boolean), `note` (String) |

#### `payments`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `bookingId` | ObjectId → bookings | Bắt buộc |
| `type` | String | `deposit`, `payment`, `refund` |
| `method` | String | `cash`, `bank_transfer` |
| `amount` | Number | VND, luôn dương |
| `note` | String | Ví dụ mã giao dịch ngân hàng |
| `status` | String | `pending`, `confirmed`, `rejected`, `voided`; chỉ `confirmed` được tính vào tổng |
| `createdBy` | ObjectId → users | Khách báo chuyển khoản hoặc admin ghi trực tiếp |
| `reviewedBy`, `reviewedAt` | ObjectId, Date | Admin đối soát và thời điểm |
| `reason` | String | Lý do từ chối hoặc hủy khoản |

#### `bookingLogs`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `bookingId`, `actorId` | ObjectId | Đơn và người thực hiện |
| `action` | String | Ví dụ `confirm`, `reschedule`, `submit_selection` |
| `fromStatus`, `toStatus` | String | Có thể trống nếu không đổi trạng thái |
| `note` | String | Lý do hoặc mô tả |

#### `notifications`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `userId` | ObjectId → users | Người nhận |
| `bookingId` | ObjectId → bookings | Mở đúng đơn khi bấm |
| `title`, `body` | String | Nội dung hiển thị |
| `readAt` | Date | `null` là chưa đọc |

### 5.3. Index

| Collection | Index | Mục đích |
|---|---|---|
| `users` | `email` duy nhất | Đăng nhập, chống trùng |
| `bookings` | `code` duy nhất | Tra cứu |
| `bookings` | `customerId, createdAt` | Đơn của tôi |
| `bookings` | `status, createdAt` | Lọc trên website |
| `bookings` | `editorId, status` | Việc của người chỉnh ảnh |
| `crewSchedules` | `staffId, startAt, endAt` | Kiểm tra trùng lịch |
| `crewSchedules` | `bookingId` | Lấy ekip của đơn |
| `photos` | `bookingId, selected` | Tải album |
| `payments`, `bookingLogs` | `bookingId, createdAt` | Chi tiết đơn |
| `payments` | `bookingId` duy nhất khi `status = "pending"` | Mỗi đơn chỉ có một khoản chờ đối soát |
| `notifications` | `userId, createdAt` | Danh sách thông báo |

---

## 6. Thiết kế REST API

### 6.1. Quy ước chung

- Địa chỉ gốc: `/api/v1`. Dữ liệu dạng JSON; tải ảnh dùng `multipart/form-data`.
- Xác thực: header `Authorization: Bearer <token>`.
- Danh sách nhận `page`, `limit` và trả kèm `meta`.
- `PUT` dùng để cập nhật dữ liệu. `POST /bookings/:id/<hành-động>` dùng để chuyển trạng thái, vì mỗi hành động có điều kiện và người thực hiện riêng. Client không được gửi trực tiếp trường `status`.

Thành công:

```json
{ "data": [], "meta": { "page": 1, "limit": 20, "total": 45 } }
```

Lỗi:

```json
{
  "error": {
    "code": "SCHEDULE_CONFLICT",
    "message": "Nhân viên đã có lịch trong khung giờ này: Nguyễn Văn A",
    "details": [{ "staffId": "665f...", "fullName": "Nguyễn Văn A", "type": "shoot", "startAt": "2027-01-15T01:30:00Z", "endAt": "2027-01-15T04:30:00Z" }]
  }
}
```

| Mã HTTP | Ý nghĩa |
|---|---|
| 200, 201 | Thành công, đã tạo |
| 400 | Dữ liệu đầu vào không hợp lệ |
| 401 | Chưa đăng nhập hoặc token hết hạn |
| 403 | Không đủ quyền theo vai trò |
| 404 | Không tồn tại, hoặc đơn không thuộc người gọi |
| 409 | Sai trạng thái, trùng lịch hoặc trùng email |
| 413 | Ảnh vượt dung lượng cho phép |
| 429 | Thử đăng nhập quá nhiều lần |

### 6.2. Tài khoản

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Quyền |
|---|---|---|---|---|
| POST | `/auth/register` | `fullName, email, phone, password` | `token, user` | Công khai |
| POST | `/auth/login` | `email, password` | `token, user` | Công khai |
| GET | `/auth/me` | – | `user` | Đã đăng nhập |
| PUT | `/auth/me` | `fullName, phone` | `user` | Đã đăng nhập |
| PUT | `/auth/password` | `currentPassword, newPassword` | Thông báo | Đã đăng nhập |
| GET | `/users` | `?role&position&q&page` | Danh sách `user` | Admin |
| POST | `/users` | `fullName, email, phone, password, positions` | `user` có vai trò `staff` | Admin |
| PUT | `/users/:id` | `fullName, phone, positions` | `user` | Admin |
| PUT | `/users/:id/status` | `isActive` | `user` | Admin |

### 6.3. Gói chụp

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Quyền |
|---|---|---|---|---|
| GET | `/packages` | `?category&page`; admin thêm `includeInactive` | Danh sách gói | Công khai |
| GET | `/packages/:id` | – | Gói | Công khai |
| POST | `/packages` | Các trường của gói, file `cover` | Gói | Admin |
| PUT | `/packages/:id` | Các trường cần sửa | Gói | Admin |
| DELETE | `/packages/:id` | – | Gói với `isActive = false` | Admin |

Gói trả về có thêm `depositAmount`, tiền cọc tính theo BR-08, để ứng dụng hiển thị trước khi khách đặt.

### 6.4. Đơn đặt lịch

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Quyền |
|---|---|---|---|---|
| POST | `/bookings` | `packageId, preferredDate, preferredSlot, locationType, address, peopleCount, customerNote` | Đơn | Customer |
| GET | `/bookings` | `?status&q&from&to&pendingPayment&page` | Danh sách, tự giới hạn theo vai trò; `pendingPayment=true` chỉ lấy đơn có khoản chờ đối soát, không có tác dụng với Staff | Đã đăng nhập |
| GET | `/bookings/:id` | – | Đơn, ekip, tổng hợp thanh toán | Người liên quan |
| PUT | `/bookings/:id` | Các trường khách đã nhập, trừ gói | Đơn | Chủ đơn, khi `pending` |
| POST | `/bookings/:id/confirm` | `startAt, endAt, crew[{staffId, position}], editorId` | Đơn | Admin (T1) |
| POST | `/bookings/:id/reject` | `reason` | Đơn | Admin (T2) |
| POST | `/bookings/:id/cancel` | `reason` | Đơn | Chủ đơn, Admin (T3) |
| PUT | `/bookings/:id/schedule` | Như `confirm` | Đơn | Admin, khi `confirmed` |
| PUT | `/bookings/:id/editor` | `editorId` | Đơn | Admin, từ `confirmed` đến `reviewing` |
| POST | `/bookings/:id/mark-shot` | – | Đơn | Ekip, Admin (T4) |
| POST | `/bookings/:id/publish-draft` | – | Đơn | Nhân viên được phân công, Admin (T5) |
| POST | `/bookings/:id/submit-selection` | – | Đơn có phí vượt gói | Chủ đơn (T6) |
| POST | `/bookings/:id/reopen-selection` | `reason` | Đơn | Admin (T7) |
| POST | `/bookings/:id/publish-final` | – | Đơn | Người chỉnh ảnh, Admin (T8) |
| POST | `/bookings/:id/request-revision` | – | Đơn | Chủ đơn (T9) |
| POST | `/bookings/:id/approve` | – | Đơn | Chủ đơn (T10) |
| POST | `/bookings/:id/deliver` | – | Đơn | Admin (T11) |
| GET | `/bookings/:id/logs` | – | Nhật ký | Người liên quan |

Chi tiết của các API trên:

- Đơn trong danh sách và trang chi tiết có thêm `customer` gồm `fullName, phone, email`; `editor` gồm `fullName`; `crew` là mảng `{ staffId, position, staff: { fullName } }`.
- Nhân viên không hợp lệ (không tồn tại, bị khóa, sai vị trí), ekip thiếu thợ chụp hoặc lặp người, `endAt` không sau `startAt`, `startAt` không ở tương lai đều trả `400 VALIDATION_ERROR`.
- Trùng lịch trả `409 SCHEDULE_CONFLICT`, `details` liệt kê từng ca bị trùng. Khách hủy muộn hơn mốc ở BR-04 trả `409 CANCEL_TOO_LATE`.
- Đánh dấu đã chụp trước `startAt` trả `409 SHOOT_NOT_STARTED`. Người chỉnh ảnh không thuộc ekip xem được đơn nhưng không đánh dấu được, trả `403`.
- Gửi album nháp khi chưa đủ ảnh trả `409 NOT_ENOUGH_PHOTOS`, `details` gồm `required, uploaded, missing`.
- `GET /bookings/:id` và các API chuyển trạng thái trả thêm `selection` gồm `selectedCount, includedPhotos, extraPhotoCount, extraAmount`, tính theo số ảnh đang được chọn. Khi `selecting` đây là phí tạm tính; `extraPhotoCount` và `totalAmount` của đơn chỉ đổi khi khách gửi danh sách.
- Gửi danh sách khi chưa chọn ảnh nào trả `409 NO_PHOTOS_SELECTED`. Mở lại chọn ảnh khi đã có bản chỉnh trả `409 FINAL_PHOTOS_EXIST`; mở lại thành công thì báo cho khách và người chỉnh ảnh.
- Các API này cũng trả `review` gồm `editedCount` (số ảnh được chọn đã có bản chỉnh và không chờ sửa) và `remainingRevisions` (số lượt sửa còn lại).
- Gửi album hoàn thiện khi còn ảnh chưa xong trả `409 PHOTOS_NOT_READY`, `details` là mảng `{ photoId, fileName }`.
- Gửi yêu cầu sửa khi hết lượt trả `409 NO_REVISIONS_LEFT`, khi chưa đánh dấu ảnh nào trả `409 NO_PHOTOS_FLAGGED`. Xác nhận khi còn ảnh đánh dấu trả `409 PHOTOS_FLAGGED`.
- Admin và chủ đơn nhận thêm `payment`, cả trong danh sách lẫn chi tiết đơn, gồm `total, paid, remaining, overpaid, hasPending, due`. `due` là khoản được phép trả lúc này `{ type, amount }`, hoặc `null`. Nhân viên không nhận `payment`, và nhật ký trả cho nhân viên không có các dòng về tiền.
- Bàn giao khi chưa thu đủ trả `409 NOT_FULLY_PAID`, `details` gồm `remaining`. Khách trả dư vẫn bàn giao được.
- Khi đơn bị hủy, ca làm bị xóa nên ekip không còn mở được đơn; người chỉnh ảnh vẫn xem được.
- `q` tìm theo mã đơn, tên hoặc số điện thoại khách. `from`, `to` có dạng `YYYY-MM-DD`, tính trọn ngày theo giờ Việt Nam và lọc theo `startAt`, nên đơn chưa duyệt không xuất hiện khi dùng hai tham số này.
- Đặt gói đã ngừng bán hoặc không tồn tại trả `409 PACKAGE_UNAVAILABLE`.
- Đơn chụp tại `studio` không lưu `address`. Khi đổi từ `outdoor` sang `studio`, địa chỉ cũ bị xóa.

Khi mở lại chọn ảnh (T7), backend đặt lại `extraPhotoCount` về 0, `totalAmount` về giá gói và xóa `selectionSubmittedAt`; các ảnh đã chọn được giữ nguyên để khách sửa tiếp.

### 6.5. Ảnh

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Quyền |
|---|---|---|---|---|
| GET | `/bookings/:id/photos` | `?selected&page` | Ảnh kèm URL xem trước có chữ ký | Người liên quan; khách chỉ xem từ `selecting` |
| POST | `/bookings/:id/photos` | Các file cùng tên trường `photos`, tối đa 10 file mỗi lần; `photoIds` không bắt buộc | Ảnh thành công và ảnh lỗi | Nhân viên được phân công, Admin; khi `shot` |
| DELETE | `/photos/:id` | – | Thông báo | Như trên; khi `shot` |
| PUT | `/photos/:id/selection` | `selected, note` | Ảnh | Chủ đơn; khi `selecting` |
| PUT | `/photos/:id/final` | File `photo` | Ảnh | Người chỉnh ảnh, Admin; khi `editing` |
| PUT | `/photos/:id/revision` | `requested, note` | Ảnh | Chủ đơn; khi `reviewing` |
| GET | `/photos/:id/download` | `?type=draft` hoặc `final` | URL tải có hạn ngắn | Người chỉnh ảnh, Admin; chủ đơn chỉ `final` khi `delivered` |

Chi tiết của các API trên:

- Ảnh trả về gồm `_id, bookingId, fileName, draft, selected, selectionNote, revision, final`. `draft` gồm `width, height, bytes, uploadedAt, thumbUrl, largeUrl`; `final` như `draft`, thêm `version`, hoặc `null`.
- Danh sách mặc định 30 ảnh mỗi trang, theo thứ tự tải lên. Khách gọi trước `selecting` nhận `404`.
- Tải ảnh nháp trả `201` với `{ photos, errors }`; mỗi phần tử của `errors` gồm `fileName, code, message`. Từng ảnh sai định dạng, quá 10 MB hoặc lỗi kho nằm trong `errors`, kể cả khi mọi ảnh đều lỗi. Quá 10 file, không có file nào, hoặc có file trên 50 MB thì cả lô bị từ chối.
- `photoIds` là mã do client đặt cho từng file, dạng ObjectId, cùng số lượng và thứ tự với `photos`. Ảnh đã lưu với mã đó trong cùng đơn thì backend trả lại ảnh cũ, không lưu thêm. Nhờ vậy mất kết nối rồi gửi lại, kể cả khi trình duyệt tự gửi lại, không tạo ảnh trùng.
- Khi chọn ảnh, `note` tối đa 500 ký tự; không gửi `note` thì giữ ghi chú cũ, gửi chuỗi rỗng hoặc bỏ chọn thì xóa ghi chú.
- Nộp bản chỉnh hoặc đánh dấu cần sửa cho ảnh khách không chọn trả `409 PHOTO_NOT_SELECTED`. Nộp bản mới sẽ tăng `version`, xóa dấu cần sửa và xóa file bản cũ.
- Đánh dấu cần sửa phải kèm `note` (tối đa 500 ký tự); bỏ đánh dấu thì xóa `note`. Hết lượt sửa thì không đánh dấu được, trả `409 NO_REVISIONS_LEFT`.
- Tải ảnh trả `{ url, format }`; `format` là đuôi file của bản được tải, ví dụ `jpg`. Không đủ quyền trả `403`, gồm thợ chụp không phải người chỉnh ảnh và khách khi đơn chưa `delivered`; ảnh chưa có bản chỉnh trả `404`.

Bản chỉnh đang làm dở không được trả cho khách: trường `final` chỉ xuất hiện trong phản hồi cho khách khi đơn ở `reviewing`, `approved` hoặc `delivered`.

### 6.6. Lịch, thanh toán, thông báo, thống kê

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Quyền |
|---|---|---|---|---|
| GET | `/schedules` | `?from&to&staffId` | Danh sách ca | Admin; Staff chỉ của mình |
| GET | `/schedules/available-staff` | `?startAt&endAt&position&excludeBookingId` | Nhân viên rảnh | Admin |
| POST | `/schedules/day-offs` | `startAt, endAt, note`; admin thêm `staffId` | Ca nghỉ | Admin, Staff |
| DELETE | `/schedules/day-offs/:id` | – | Thông báo | Admin, chủ ca nghỉ |
| GET | `/bookings/:id/payments` | – | Các khoản, tổng, còn thiếu | Admin, chủ đơn |
| GET | `/bookings/:id/payment-qr` | – | `type, amount, transferContent, bank, qrUrl` | Chủ đơn |
| POST | `/bookings/:id/payments/claim` | – | Khoản `pending` | Chủ đơn |
| POST | `/bookings/:id/payments` | `type, method, amount, note` | Khoản `confirmed` | Admin |
| POST | `/payments/:id/confirm` | – | Khoản `confirmed` | Admin |
| POST | `/payments/:id/reject` | `reason` | Khoản `rejected` | Admin |
| POST | `/payments/:id/void` | `reason` | Khoản đã hủy | Admin; khoản `confirmed`, trước khi `delivered` |
| GET | `/notifications` | `?unread&page` | Danh sách, số chưa đọc | Đã đăng nhập |
| PUT | `/notifications/:id/read` | – | Thông báo | Người nhận |
| PUT | `/notifications/read-all` | – | Số bản ghi | Đã đăng nhập |
| GET | `/stats/overview` | `?from&to` | Số đơn, doanh thu, gói phổ biến | Admin |

Chi tiết của các API lịch:

- `GET /schedules` bắt buộc có `from`, `to` dạng `YYYY-MM-DD` theo giờ Việt Nam, tính trọn ngày; ca kéo qua nửa đêm xuất hiện ở cả hai ngày. Mỗi ca kèm `staff` và `booking` (`code, status, locationType, address`). Không phân trang.
- Nhân viên gửi `staffId` của người khác thì giá trị đó bị bỏ qua. Admin đăng ký nghỉ phải gửi `staffId`.
- Ca nghỉ cũng phải bắt đầu ở tương lai và không được trùng ca nào đã có, kể cả ca nghỉ khác.
- Khóa nhân viên còn ca chụp chưa kết thúc trả `409 STAFF_HAS_SHIFTS`; ca nghỉ không cản việc khóa.

Chi tiết của các API thanh toán:

- Tiền cọc là 30% giá gói, làm tròn lên hàng nghìn, trả được khi đơn ở `confirmed`, `shot` hoặc `selecting` và số đã trả bằng 0. Từ `editing` đến `approved`, khách trả toàn bộ số còn thiếu. Ngoài ra trả `409 NOTHING_TO_PAY`.
- Đang có khoản `pending` thì lấy mã QR và báo chuyển khoản đều trả `409 PAYMENT_PENDING`, để khách không chuyển hai lần.
- `transferContent` là mã đơn bỏ dấu gạch, ví dụ `PS7K3F9Q`, vì VietQR không nhận ký tự đặc biệt. `bank` gồm `id, accountNo, accountName`. `qrUrl` là ảnh SVG; VietQR chuyển hướng PNG và JPG về SVG. Chưa cấu hình tài khoản trả `503 BANK_NOT_CONFIGURED`.
- `GET /bookings/:id/payments` trả `{ payments, summary }`, khoản mới nhất ở đầu; `summary` giống `payment` trong chi tiết đơn.
- Admin ghi tiền cọc hoặc thanh toán khi đơn từ `confirmed` đến `approved`. Hoàn tiền ghi được cả khi `cancelled` và không vượt số đã trả; sau `delivered` chỉ hoàn được phần trả dư. Vượt mức trả `409 REFUND_TOO_LARGE`, `details` gồm `limit`.
- Khoản `pending` đối soát được ở mọi trạng thái đơn, kể cả `cancelled`.
- Không hủy được khoản đã thu nếu số đã trả thành âm vì còn khoản hoàn tiền: trả `409 REFUND_DEPENDS_ON_PAYMENT`.

Chi tiết của các API thông báo, thống kê:

- `GET /notifications` trả số chưa đọc ở `meta.unread`; số này luôn là tổng, không phụ thuộc bộ lọc và trang. `unread=true` chỉ lấy thông báo chưa đọc.
- Đánh dấu đọc lại giữ nguyên thời điểm đọc đầu tiên. Thông báo của người khác trả `404`. `PUT /notifications/read-all` trả `{ updatedCount }`.
- `GET /stats/overview` bắt buộc có `from`, `to` dạng `YYYY-MM-DD` theo giờ Việt Nam, tính trọn ngày. Trả `{ bookings: { total, byStatus }, revenue: { collected, refunded, net }, topPackages: [{ packageId, name, bookingCount }] }`.
- Số đơn và gói phổ biến tính theo ngày khách gửi đơn, gồm cả đơn bị từ chối hoặc đã hủy; `byStatus` là trạng thái hiện tại. Doanh thu tính theo ngày admin xác nhận khoản tiền.

### 6.7. Ví dụ: duyệt đơn

`POST /api/v1/bookings/665f1c.../confirm`

```json
{
  "startAt": "2027-01-15T01:30:00Z",
  "endAt": "2027-01-15T04:30:00Z",
  "crew": [
    { "staffId": "665a01...", "position": "photographer" },
    { "staffId": "665a02...", "position": "makeup" }
  ],
  "editorId": "665a03..."
}
```

Phản hồi `200` (rút gọn):

```json
{
  "data": {
    "_id": "665f1c...",
    "code": "PS-7K3F9Q",
    "status": "confirmed",
    "startAt": "2027-01-15T01:30:00Z",
    "endAt": "2027-01-15T04:30:00Z",
    "totalAmount": 2500000
  }
}
```

---

## 7. Thiết kế giao diện

### 7.1. Website

| Trang | Đường dẫn | Vai trò | Nội dung chính |
|---|---|---|---|
| Đăng nhập | `/login` | Tất cả | Email, mật khẩu |
| Tổng quan | `/` | Admin | Đơn chờ duyệt, buổi chụp hôm nay, đơn chờ bàn giao, thống kê |
| Việc của tôi | `/my-work` | Staff | Buổi chụp sắp tới, đơn cần tải ảnh, đơn cần chỉnh |
| Danh sách đơn | `/bookings` | Admin, Staff | Bảng, lọc trạng thái, tìm theo mã hoặc tên khách |
| Chi tiết đơn | `/bookings/:id` | Admin, Staff | Các tab: Thông tin, Ảnh, Thanh toán (chỉ Admin), Nhật ký |
| Lịch ekip | `/schedule` | Admin, Staff | Lịch tuần, đăng ký nghỉ |
| Gói chụp | `/packages` | Admin | Danh sách, thêm, sửa, ngừng bán |
| Tài khoản | `/users` | Admin | Nhân viên, khách hàng, khóa tài khoản |

Admin vào Tổng quan sau khi đăng nhập; nhân viên mở `/` thì được chuyển đến `/my-work`. Trang này gồm buổi chụp hôm nay, đơn chờ duyệt, khoản chờ đối soát, đơn chờ bàn giao và thống kê, mặc định từ đầu tháng đến hôm nay. Chuông thông báo có trên mọi trang, tự cập nhật mỗi phút; bấm một thông báo thì đánh dấu đã đọc và mở đúng đơn. Tài khoản `customer` đăng nhập website thì được báo dùng ứng dụng di động và không giữ phiên.

Xếp lịch trên website: giờ bắt đầu gợi ý theo buổi khách muốn (sáng 08:00, chiều 14:00, tối 18:00), giờ kết thúc cộng thêm thời lượng gói; admin sửa được cả hai. Mỗi vị trí trong ekip chọn được nhiều người. Người chỉnh ảnh không cần rảnh trong giờ chụp.

Trang Việc của tôi chia ba nhóm: Sắp chụp (`confirmed`, người trong ekip), Cần tải ảnh (`shot`, mọi người được phân công), Cần chỉnh (`editing`, người chỉnh ảnh).

Lịch ekip: admin thấy mọi nhân viên đang hoạt động, kể cả người không có ca, để biết ai rảnh; nhân viên đã khóa chỉ hiện khi còn ca trong tuần. Tuần và nhân viên đang lọc nằm trên URL. Phần đăng ký nghỉ (W10) thuộc P2.

Tab Ảnh: mọi người được phân công tải và xóa được ảnh nháp; khi đơn `editing`, chỉ người chỉnh ảnh và admin có nút tải ảnh gốc và nộp bản chỉnh, người khác chỉ xem. Ảnh gốc tải về giữ nguyên `fileName`. Các bước đã chụp xong, gửi album nháp và gửi album hoàn thiện đều hỏi xác nhận vì không quay lại được.

Nhãn về tiền, chỉ admin thấy, ở danh sách và đầu trang chi tiết đơn: "Chờ đối soát" khi `payment.hasPending`; "Chưa cọc" khi `payment.due.type` là `deposit`, tức đơn đã duyệt đến khi khách chọn xong ảnh mà chưa trả khoản nào. Nút "Bàn giao" nằm ở đầu trang chi tiết đơn.

```mermaid
flowchart LR
    L[Đăng nhập] -->|Admin| D[Tổng quan]
    L -->|Staff| M[Việc của tôi]
    D --> B[Danh sách đơn]
    M --> C[Chi tiết đơn]
    B --> C
    D --> S[Lịch ekip]
    M --> S
    S --> C
    D --> P[Gói chụp]
    D --> U[Tài khoản]
    C --> C1[Tab Ảnh]
    C --> C2[Tab Thanh toán]
```

**Chi tiết đơn, đang chờ duyệt:**

```text
+----------------------------------------------------------------+
| Photo Studio   Tổng quan  Đơn  Lịch  Gói chụp  Tài khoản       |
+----------------------------------------------------------------+
| PS-7K3F9Q                      [CHỜ DUYỆT]                     |
| Trần Thị B - 09xx xxx xxx      Gói Chân dung - 2.500.000đ      |
| [Thông tin] [Ảnh] [Thanh toán] [Nhật ký]                       |
|----------------------------------------------------------------|
| Khách mong muốn        | Xếp lịch                              |
| Ngày: 15/01/2027       | Bắt đầu  [15/01/2027 08:30]           |
| Buổi: Sáng             | Kết thúc [15/01/2027 11:30]           |
| Địa điểm: Studio       | Thợ chụp   [Nguyễn Văn A   v] rảnh    |
| Số người: 2            | Trang điểm [Lê Thị C       v] rảnh    |
| Ghi chú: Tông ấm       | Chỉnh ảnh  [Phạm Văn D     v]         |
|                        |        [Từ chối]  [Duyệt đơn]         |
+----------------------------------------------------------------+
```

**Tab Ảnh khi đang chỉnh:**

```text
+----------------------------------------------------------------+
| Ảnh khách chọn: 22 (gói 20, vượt 2)      Đã chỉnh: 12/22       |
| [Tất cả] [Chưa chỉnh] [Cần sửa]                                |
|----------------------------------------------------------------|
| [ảnh nháp] IMG_0012.jpg   "Làm mịn da nhẹ"                     |
|            [Tải ảnh gốc]  [Tải bản chỉnh lên]     Chưa chỉnh   |
| [ảnh nháp] IMG_0015.jpg   "Xóa người phía sau"                 |
|            [Tải ảnh gốc]  [Thay bản chỉnh]        Đã chỉnh     |
|----------------------------------------------------------------|
|                       [Gửi album hoàn thiện] (khóa, thiếu 10)  |
+----------------------------------------------------------------+
```

### 7.2. Android

Thanh điều hướng dưới có bốn mục: **Trang chủ, Đơn của tôi, Thông báo, Tài khoản**. Trang chủ xem được khi chưa đăng nhập; ba mục còn lại mời đăng nhập hoặc tạo tài khoản. Đăng xuất hoặc hết phiên thì xóa mọi dữ liệu riêng đã lưu đệm.

| Màn hình | Nội dung chính |
|---|---|
| Đăng nhập, Đăng ký | Biểu mẫu, lỗi hiển thị tại từng ô |
| Trang chủ | Danh sách gói, lọc theo loại |
| Chi tiết gói | Ảnh, giá, thời lượng, số ảnh, số lượt sửa, nút Đặt lịch |
| Đặt lịch | Biểu mẫu và bước xem lại |
| Đơn của tôi | Danh sách đơn đang xử lý và đã kết thúc |
| Chi tiết đơn | Dòng thời gian, lịch, chi phí, một nút hành động chính theo trạng thái |
| Thanh toán | Mã QR, thông tin chuyển khoản, nút sao chép, nút "Tôi đã chuyển khoản" |
| Chọn ảnh | Lưới ảnh, bộ đếm, phí vượt gói |
| Xem ảnh | Phóng to, vuốt chuyển ảnh, chọn, ghi chú |
| Duyệt album | So sánh trước và sau, đánh dấu cần sửa, xác nhận |
| Tải ảnh | Xem ảnh bàn giao, tải từng ảnh hoặc tất cả, tải lại phần lỗi |
| Thông báo | Danh sách, số chưa đọc trên tab, đánh dấu tất cả đã đọc; bấm để mở đúng đơn |
| Tài khoản | Hồ sơ, sửa họ tên và số điện thoại, đổi mật khẩu, đăng xuất |

Chi tiết các màn hình:

- Dòng thời gian của đơn bị từ chối hoặc đã hủy chỉ có bước gửi yêu cầu và bước kết thúc kèm lý do.
- Thông tin ảnh của một album được tải hết khi mở để lọc và đếm đúng; file ảnh chỉ tải khi cuộn tới.
- Phí ở thanh dưới màn hình Chọn ảnh được tính ngay trên điện thoại; màn hình xem lại dùng số của backend.
- Mã QR là ảnh SVG nên ứng dụng chụp lại thành PNG rồi mới lưu vào máy. Mã QR và ảnh bàn giao đều vào album `Photo Studio` của thư viện; ứng dụng chỉ xin quyền ghi.
- Tải tất cả chạy lần lượt khi màn hình đang mở; rời màn hình thì dừng sau ảnh đang tải.
- Số điện thoại studio lấy từ biến `EXPO_PUBLIC_STUDIO_PHONE` khi tạo bản cài đặt.

```mermaid
flowchart LR
    H[Trang chủ] --> G[Chi tiết gói]
    G --> DL{Đã đăng nhập?}
    DL -->|Chưa| LG[Đăng nhập]
    LG --> G
    DL -->|Rồi| F[Đặt lịch]
    F --> CT[Chi tiết đơn]
    O[Đơn của tôi] --> CT
    N[Thông báo] --> CT
    CT --> TT[Thanh toán QR]
    CT -->|selecting| CA[Chọn ảnh]
    CA --> XA[Xem ảnh]
    CT -->|reviewing| DA[Duyệt album]
    CT -->|delivered| TA[Tải ảnh]
```

```text
+------------------------+  +------------------------+
| < Đơn PS-7K3F9Q        |  | < Chọn ảnh             |
|------------------------|  |------------------------|
| (v) Đã gửi yêu cầu     |  | [ảnh v] [ảnh  ] [ảnh v]|
| (v) Đã xác nhận lịch   |  | [ảnh  ] [ảnh v] [ảnh  ]|
| (v) Đã chụp            |  | [ảnh v] [ảnh  ] [ảnh  ]|
| (o) Chọn ảnh           |  | [ảnh  ] [ảnh  ] [ảnh v]|
| ( ) Chỉnh sửa          |  |                        |
| ( ) Duyệt album        |  |------------------------|
| ( ) Bàn giao           |  | Đã chọn 22 / 20 ảnh    |
|------------------------|  | Vượt 2 ảnh: +100.000đ  |
| Tổng tiền  2.500.000đ  |  |                        |
| Đã trả       750.000đ  |  | [   Gửi danh sách    ] |
| [   Chọn ảnh ngay    ] |  |                        |
+------------------------+  +------------------------+
```

---

## 8. Kiến trúc hệ thống

### 8.1. Tổng quan

```mermaid
flowchart LR
    W[Website<br/>Admin, Staff] -->|HTTPS, JSON| API
    A[Ứng dụng Android<br/>React Native<br/>Customer] -->|HTTPS, JSON| API
    subgraph Backend
        API[REST API<br/>Node.js, Express]
    end
    API --> DB[(MongoDB)]
    API --> ST[(Kho lưu ảnh)]
    W -.->|URL có chữ ký| ST
    A -.->|URL có chữ ký| ST
```

Website và Android dùng chung một backend và một cơ sở dữ liệu. File ảnh không lưu trong MongoDB; cơ sở dữ liệu chỉ giữ mã định danh và thông tin ảnh.

### 8.2. Công nghệ đề xuất

| Phần | Công nghệ | Lý do |
|---|---|---|
| Backend | Node.js, Express, Mongoose | Theo yêu cầu dự án |
| Cơ sở dữ liệu | MongoDB Atlas | Chạy dạng replica set, điều kiện cần để dùng transaction |
| Kho ảnh | Cloudinary | Tạo sẵn ảnh thu nhỏ, dấu mờ và URL có chữ ký |
| Website | React, Vite, React Router, TanStack Query | Phù hợp giao diện quản trị nhiều trạng thái |
| Android | React Native với Expo, React Navigation | Dùng chung JavaScript và React với website; chạy thử ngay trên điện thoại, không cần cài Android Studio |
| Mã QR | VietQR (ảnh tạo qua `img.vietqr.io`) | Mã theo chuẩn chuyển khoản tại Việt Nam, điền sẵn số tiền và nội dung |
| Kiểm thử API | Bộ kiểm thử có sẵn của Node.js, Supertest, Postman | Tự động hóa luồng chính, thử tay các trường hợp còn lại |

### 8.3. Cấu trúc repository

```text
petproject/
├── CLAUDE.md              # Quy ước dự án cho Claude Code
├── .claude/
│   ├── plans/             # Kế hoạch theo giai đoạn và từng task
│   └── skills/run-task/   # Lệnh thực hiện một task
├── document/
│   └── DOC.md
├── backend/
│   ├── src/
│   │   ├── config/        # Biến môi trường, kết nối DB, kho ảnh
│   │   ├── models/        # Mongoose schema
│   │   ├── routes/        # Khai báo đường dẫn và quyền
│   │   ├── controllers/   # Đọc request, trả response
│   │   ├── services/      # Nghiệp vụ, chuyển trạng thái
│   │   ├── middlewares/   # Xác thực, phân quyền, upload, xử lý lỗi
│   │   └── validators/    # Kiểm tra dữ liệu đầu vào
│   ├── scripts/           # Dữ liệu mẫu, chạy thử với DB tạm
│   ├── tests/
│   └── .env.example
├── web/
│   └── src/               # api, components, pages, routes
└── mobile/                # Ứng dụng React Native (Expo)
    └── src/               # api, components, screens, navigation
```

Luồng xử lý trong backend: `route → xác thực → phân quyền → kiểm tra dữ liệu → controller → service → model`. Quy tắc nghiệp vụ chỉ nằm ở `services` để website và Android luôn nhận cùng một kết quả.

### 8.4. Các điểm kỹ thuật quan trọng

**Chuyển trạng thái an toàn.** Cập nhật có điều kiện, ví dụ `findOneAndUpdate({ _id, status: "selecting" }, { status: "editing" })`. Nếu không tìm thấy bản ghi thì trả `409`. Nhờ vậy bấm hai lần hoặc hai người cùng thao tác không tạo kết quả sai.

**Chống trùng lịch đồng thời.** Chỉ kiểm tra rồi thêm ca là chưa đủ: hai yêu cầu có thể cùng thấy nhân viên đang rảnh. Khi duyệt đơn, đổi lịch hoặc đăng ký nghỉ, backend mở transaction, tăng `scheduleVersion` của từng nhân viên trước, sau đó mới kiểm tra trùng và lưu ca. Hai transaction cùng sửa một nhân viên sẽ xung đột, một bên phải chạy lại và nhìn thấy ca vừa thêm.

**Ảnh và trạng thái đơn.** Tải một lô ảnh mất nhiều giây, trong lúc đó đơn có thể đã đổi trạng thái. Mỗi lần thêm, xóa hoặc sửa ảnh, backend mở transaction và tăng `photoVersion` của đơn với điều kiện đơn còn đúng trạng thái, rồi mới ghi ảnh. Khi gửi album, backend đổi trạng thái trước rồi mới đếm ảnh. Hai thao tác song song vì vậy xung đột trên cùng một đơn và không tạo album thiếu ảnh.

**Địa chỉ IP sau proxy.** Khi triển khai, API đứng sau proxy của nhà cung cấp. Biến `TRUST_PROXY` là số lớp proxy: quá thấp thì mọi người bị tính chung một IP khi giới hạn đăng nhập, quá cao thì khách giả mạo được IP. `GET /health` trả lại `ip` mà API nhìn thấy của chính người gọi để đo giá trị này.

**Bảo vệ ảnh.** Ảnh khách được lưu ở chế độ cần chữ ký. Backend kiểm tra quyền rồi mới tạo URL. Bản xem trước có kích thước giới hạn và dấu mờ. Chữ ký gắn với phép biến đổi nên không thể sửa URL để bỏ dấu mờ, nhưng URL xem trước không tự hết hạn: ai có được URL vẫn xem được bản có dấu mờ. Bản đầy đủ chỉ tải được qua URL riêng hết hạn sau 5 phút. API không trả `publicId` thành trường riêng.

**Phiên đăng nhập.** JWT có hạn 7 ngày. Mỗi request, backend đọc lại người dùng để tài khoản bị khóa mất quyền ngay. Ứng dụng di động lưu token bằng `expo-secure-store`, không dùng AsyncStorage vì AsyncStorage không mã hóa. Website lưu token trong `localStorage` để giữ phiên khi tải lại trang; gặp `401` thì xóa phiên và về trang đăng nhập.

**Thông báo.** Phiên bản đầu lưu trong MongoDB; ứng dụng tải lại mỗi phút khi đang mở, khi mở màn hình hoặc kéo để làm mới. Thông báo đẩy qua Firebase là hướng mở rộng.

**Mã QR.** Thông tin tài khoản nhận tiền đặt trong biến môi trường của backend. Backend tạo URL ảnh VietQR từ ngân hàng, số tài khoản, số tiền và mã đơn. Nội dung chuyển khoản chỉ chứa mã đơn bỏ dấu gạch, không chứa tên hay số điện thoại của khách. Hệ thống không nhận được tín hiệu từ ngân hàng nên bước đối soát của admin là bắt buộc.

**Giới hạn ảnh.** Chỉ nhận JPEG và PNG, tối đa 10 MB mỗi ảnh. Con số này cần đối chiếu với giới hạn của gói Cloudinary đang sử dụng.

---

## 9. Kế hoạch thực hiện

Dự án do một người thực hiện, hạn nộp ngày **28/12/2026**. Vì vậy chỉ cam kết các mục P1; mục P2 chỉ làm khi luồng chính đã chạy ổn định.

| Ngày | Công việc | Hoàn thành khi |
|---|---|---|
| 24/12 | Phân tích, thiết kế, chốt công nghệ; backend nền tảng: tài khoản, phân quyền, gói chụp | Đăng nhập được bằng cả ba vai trò, kiểm thử đạt |
| 25/12 | Backend nghiệp vụ: đơn, lịch ekip, ảnh, thanh toán QR, bàn giao; kiểm thử API | Một đơn đi từ `pending` đến `delivered` qua API; các ca ở mục 9.1 đạt |
| 26/12 | Website: W1 đến W9 | Admin và nhân viên làm trọn phần việc trên trình duyệt |
| 27/12 | Ứng dụng di động: A1 đến A8, A11 | Khách làm trọn phần việc trên điện thoại thật |
| 28/12 | Tích hợp, sửa lỗi, triển khai, tạo APK, viết hướng dẫn, nộp bài | Một đơn đi hết luồng trên bản đã triển khai |

Kế hoạch chi tiết đến từng task và trạng thái hiện tại nằm ở [.claude/plans/README.md](../.claude/plans/README.md).

**Thứ tự cắt giảm nếu chậm tiến độ:**

1. Bỏ toàn bộ P2.
2. Website: thay lịch tuần bằng danh sách ca theo ngày.
3. Ứng dụng: bỏ màn hình sửa đơn, giữ chức năng hủy.

Không cắt bước nào trong chuỗi gửi yêu cầu, duyệt, chọn ảnh, chỉnh, xác nhận, bàn giao, và không cắt kiểm tra quyền ở backend.

**Việc cần làm sớm:** đăng ký Cloudinary và MongoDB Atlas trước ngày 25/12; thử tạo APK một lần trong ngày 27/12 thay vì đợi đến ngày nộp.

### 9.1. Các ca kiểm thử bắt buộc

| Mã | Tình huống | Kết quả mong đợi |
|---|---|---|
| TC01 | Đi trọn luồng từ gửi yêu cầu đến bàn giao | Mọi bước thành công, nhật ký đầy đủ |
| TC02 | Gửi `role: "admin"` khi đăng ký | Tài khoản vẫn là `customer` |
| TC03 | Khách A mở đơn của khách B | `404` |
| TC04 | Nhân viên không được phân công tải ảnh lên đơn | `404` |
| TC05 | Hai yêu cầu đồng thời xếp cùng một thợ chụp, cùng giờ | Đúng một yêu cầu thành công, bên kia nhận `409` |
| TC06 | Ca mới bắt đầu đúng lúc ca cũ kết thúc | Thành công |
| TC07 | Chọn 22 ảnh trong gói 20 ảnh, đơn giá 50.000đ | Phí vượt gói 100.000đ |
| TC08 | Đổi giá gói sau khi khách đã đặt | Giá đơn cũ không đổi |
| TC09 | Khách đổi lựa chọn sau khi gửi danh sách | `409` |
| TC10 | Gửi album hoàn thiện khi còn thiếu ảnh | `409`, kèm danh sách ảnh thiếu |
| TC11 | Yêu cầu sửa khi đã hết lượt | `409` |
| TC12 | Bàn giao khi chưa thu đủ tiền | `409`, kèm số còn thiếu |
| TC13 | Khách tải ảnh chất lượng cao trước khi bàn giao | `403` |
| TC14 | Khách hủy khi còn 47 giờ trước giờ chụp | `409` |
| TC15 | Tài khoản bị khóa dùng token cũ | `401` |
| TC16 | Khách báo đã chuyển khoản nhưng admin chưa xác nhận | Số còn thiếu không đổi, chưa bàn giao được |
| TC17 | Khách bấm "Tôi đã chuyển khoản" hai lần | Chỉ có một khoản `pending` |

### 9.2. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Hết dung lượng kho ảnh miễn phí | Nén ảnh nháp trước khi lưu, dùng bộ ảnh mẫu nhỏ khi phát triển |
| Khách không chọn hoặc không duyệt ảnh, đơn bị treo | Phiên bản đầu: website lọc được đơn chờ lâu để admin liên hệ. Sau này: tự động nhắc |
| Website và Android hiểu API khác nhau | Lấy mục 6 làm chuẩn; đổi API thì cập nhật tài liệu trong cùng commit |
| Một người làm trong 4 ngày | Hoàn thành P1 trước, cắt giảm theo thứ tự ở mục 9 |
| Tạo APK lỗi hoặc phải chờ lâu | Thử tạo sớm; dự phòng trình diễn bằng Expo Go |

---

## 10. Các quyết định thiết kế

### 10.1. Đã chốt

| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Ứng dụng di động | React Native (Expo) | Dùng chung ngôn ngữ với website và backend, phù hợp một người làm |
| 2 | Lưu ảnh | Cloudinary | Có sẵn ảnh thu nhỏ, dấu mờ và URL có chữ ký |
| 3 | Thanh toán | Mã QR chuyển khoản, admin đối soát | Đủ luồng thanh toán mà không cần đăng ký cổng thanh toán |
| 4 | Thời gian, nhân lực | Bốn ngày, một người | Chỉ cam kết P1 |

### 10.2. Đang dùng giá trị mặc định

| # | Vấn đề | Đang chọn | Phương án khác |
|---|---|---|---|
| 5 | Công nghệ website | React | HTML và JavaScript thuần, hoặc EJS |
| 6 | Nhân viên dùng ứng dụng nào? | Chỉ website | Thêm chế độ nhân viên trên ứng dụng di động |
| 7 | Mức cọc và hạn tự hủy | 30% và 48 giờ | Theo kết quả khảo sát studio |
| 8 | Có bắt buộc cọc trước buổi chụp? | Chỉ cảnh báo | Chặn bước "Đã chụp" nếu chưa cọc |

### Lịch sử thay đổi

| Ngày | Nội dung |
|---|---|
| 24/12/2026 | Tạo bản đặc tả và thiết kế đầu tiên |
| 24/12/2026 | Chốt React Native, Cloudinary; thêm thanh toán bằng mã QR (UC17); lập kế hoạch bốn ngày cho một người |
| 24/12/2026 | Chia kế hoạch thành các task; làm rõ URL xem trước có chữ ký nhưng không tự hết hạn |
| 24/12/2026 | Làm rõ API đơn đặt lịch: thông tin khách kèm theo, bộ lọc ngày, lỗi gói ngừng bán, địa chỉ khi chụp tại studio |
| 24/12/2026 | Làm rõ website: trang mở sau đăng nhập khi chưa có Tổng quan, cách lưu phiên, từ chối tài khoản khách |
| 24/12/2026 | Làm rõ API duyệt đơn và lịch: vị trí trong ekip, dữ liệu kèm theo đơn, mã lỗi, điều kiện của ca nghỉ |
| 24/12/2026 | Làm rõ album nháp: chỉ ekip và admin đánh dấu đã chụp, dữ liệu ảnh trả về, lỗi từng ảnh trong lô, thêm `photoVersion` và `format` |
| 24/12/2026 | Làm rõ chọn ảnh: `selection` trong chi tiết đơn, cách lưu ghi chú, mã lỗi khi gửi và mở lại danh sách |
| 24/12/2026 | Làm rõ website: gợi ý giờ khi xếp lịch, các nhóm trong Việc của tôi |
| 24/12/2026 | Làm rõ album hoàn thiện: `review` trong chi tiết đơn, mã lỗi khi gửi, sửa và xác nhận, quyền tải ảnh |
| 24/12/2026 | Làm rõ website: các hàng hiển thị trong lịch ekip |
| 24/12/2026 | Làm rõ thanh toán: `payment` trong chi tiết đơn, nội dung chuyển khoản bỏ dấu gạch, mã QR dạng SVG, trả dư và hoàn tiền |
| 24/12/2026 | Tải ảnh nháp nhận thêm `photoIds` để gửi lại không tạo ảnh trùng; làm rõ tab Ảnh trên website |
| 24/12/2026 | Danh sách đơn trả thêm `payment`; làm rõ nhãn "Chưa cọc", "Chờ đối soát" trên website |
| 25/12/2026 | Chuẩn bị triển khai backend: `TRUST_PROXY`, dừng êm, `GET /health` trả IP của người gọi |
| 25/12/2026 | Làm rõ ứng dụng Android: màn hình mở sau khi đăng nhập, đăng ký; tài khoản nhân viên; nội dung khi chưa đăng nhập |
| 30/12/2026 | Làm rõ API thông báo và thống kê: số chưa đọc, cách tính theo ngày, cấu trúc trả về |
| 30/12/2026 | Làm trang Tổng quan, tab Nhật ký, chuông thông báo; danh sách đơn nhận thêm bộ lọc `pendingPayment` |
| 30/12/2026 | Làm ứng dụng từ đặt lịch đến tải ảnh; gói trả thêm `depositAmount`, tải ảnh trả thêm `format`; làm rõ các màn hình Android |
| 30/12/2026 | Làm Thông báo và Tài khoản trong ứng dụng; thêm cấu hình triển khai website và tạo APK |
