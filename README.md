# AT Báo Giá – app nội bộ AT Uniform

Tra giá vải nhà cung cấp, tính giá thành sản phẩm và lập phiếu báo giá gửi khách.
Dùng trên điện thoại Android (file APK) và máy tính (Chrome hoặc Edge, bấm "Cài đặt").

## Thành phần

| Thư mục | Là gì |
|---|---|
| `web/` | App (một trang HTML). GitHub Pages tự đăng mỗi khi sửa. |
| `android/` | Vỏ Android mở app trong cửa sổ riêng. GitHub tự build ra file APK. |
| `apps-script/Code.gs` | Cổng dữ liệu, dán vào Google Sheets "AT Uniform – Dữ liệu app báo giá (nội bộ)". |

Giá vải, chi phí mặc định, thông tin công ty và lịch sử báo giá nằm trong Google Sheets, không nằm trong mã nguồn.
App chỉ lấy được dữ liệu khi nhập đúng mã truy cập (ô `MaTruyCap` ở tab `CaiDat`).

## Bật cổng dữ liệu (làm 1 lần)

1. Mở file Google Sheets "AT Uniform – Dữ liệu app báo giá (nội bộ)".
2. Menu **Tiện ích mở rộng → Apps Script**.
3. Xoá hết chữ có sẵn, dán toàn bộ nội dung file `apps-script/Code.gs`, bấm biểu tượng lưu.
4. Bấm **Triển khai → Tùy chọn triển khai mới**. Ở "Chọn loại" bấm bánh răng → **Ứng dụng web**.
   - Thực thi với tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
5. Bấm **Triển khai**, cho phép quyền truy cập (chọn tài khoản → Nâng cao → Đi tới … → Cho phép).
6. Sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`).

"Bất kỳ ai" nghĩa là ai có đường dẫn đều gọi được cổng, nhưng không có mã truy cập thì cổng trả lời "Sai mã truy cập" và không đưa dữ liệu.

Khi sửa `Code.gs` sau này: Triển khai → Quản lý các bản triển khai → bút chì → Phiên bản: Mới → Triển khai (giữ nguyên URL).

## Cài app

- **Android:** vào mục Releases của kho GitHub, tải `AT-Bao-Gia.apk`, mở file, cho phép "Cài ứng dụng không rõ nguồn gốc", cài.
- **Máy tính:** mở trang app bằng Chrome hoặc Edge, bấm biểu tượng "Cài đặt" ở thanh địa chỉ.
- Lần đầu mở: dán URL cổng dữ liệu, nhập mã truy cập và tên người dùng.

## Đổi giá vải

Sửa trực tiếp tab `BangGiaVai` trong Google Sheets (cột C là giá đ/kg, cột F là các màu cách nhau dấu phẩy).
Trong app bấm **Cập nhật** ở góc trên là có giá mới.
