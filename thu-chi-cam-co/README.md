# Quản lý cầm cố, lãi suất & thu chi

Ứng dụng web 1 file (`index.html`), chạy offline, không cần cài đặt. Mở file bằng trình duyệt (Chrome, Edge, Safari...) là dùng được.

## Chức năng
- **Khách hàng**: họ tên, SĐT, CCCD, địa chỉ; xem dư nợ, lãi đã đóng, lãi đang nợ, lịch sử thu chi của từng khách.
- **Hợp đồng cầm cố**: số tiền vay, ngày vay, lãi suất %/tháng hoặc tiền lãi cố định/tháng; cho vay thêm, trả bớt gốc, tất toán (tính lãi lẻ theo ngày), thanh lý tài sản.
- **Tài sản cầm cố**: loại tài sản, tên/mô tả, biển số/IMEI/seri, giá trị ước tính, giấy tờ kèm theo, nơi cất giữ, tình trạng (đang giữ / đã trả khách / đã thanh lý).
- **Lãi theo tháng**: chọn tháng để xem khách nào **đã đóng lãi**, **chưa đóng**, **đóng thiếu**, **quá hạn bao nhiêu ngày**; bấm "Đóng lãi" để ghi nhận.
- **Sổ thu chi**: tự ghi giải ngân (chi), thu lãi, thu gốc, thanh lý (thu) và các khoản thu/chi khác; lọc theo ngày, khách hàng, loại; xuất Excel (CSV).
- **Tổng quan**: dư nợ đang cho vay, lãi quá hạn, khách sắp đến hạn trong 7 ngày.

## Cách tính lãi
Mỗi kỳ = 1 tháng tính từ ngày vay. Lãi kỳ = dư nợ gốc đầu kỳ × lãi suất. Hạn đóng lãi là ngày cuối kỳ (cùng ngày vay của các tháng sau).

## Bảo mật bằng mật khẩu
- Lần đầu mở, ứng dụng yêu cầu **tạo mật khẩu** (ít nhất 4 ký tự, có thể dùng mã số).
- Toàn bộ dữ liệu trên máy được **mã hóa AES-256-GCM** (khóa sinh từ mật khẩu bằng PBKDF2-SHA256, 300.000 vòng). Không có mật khẩu thì không đọc được dữ liệu.
- **Tự động khóa** khi thoát ứng dụng hoặc sau 1/5/15/30 phút không dùng (chỉnh trong *Cài đặt & dữ liệu*). Nút **🔒 Khóa** để khóa ngay.
- Nhập sai 5 lần sẽ phải chờ, mỗi lần sai tiếp theo thời gian chờ tăng gấp đôi.
- File sao lưu cũng được mã hóa bằng mật khẩu lúc sao lưu.
- **Quên mật khẩu thì không lấy lại được dữ liệu.** Chỉ có thể xóa dữ liệu trên máy rồi khôi phục từ file sao lưu (bằng mật khẩu của file đó).

## Cài lên màn hình chính điện thoại
Ứng dụng phải được mở qua địa chỉ web **https://** (ví dụ GitHub Pages: `https://<tên-tài-khoản>.github.io/Khupho/thu-chi-cam-co/`). Sau khi cài, ứng dụng mở toàn màn hình như app và **chạy được cả khi không có mạng**.
- **iPhone (Safari):** bấm nút Chia sẻ ↑ → *Thêm vào MH chính* → Thêm.
- **Android (Chrome):** bấm menu ⋮ → *Cài đặt ứng dụng* / *Thêm vào màn hình chính*.

⚠️ Trên iPhone, ứng dụng ở màn hình chính có kho dữ liệu riêng, tách với Safari: hãy cài lên màn hình chính trước rồi mới nhập dữ liệu.

## Lưu ý dữ liệu
Dữ liệu chỉ lưu trên máy đang dùng. Vào **Cài đặt & dữ liệu → Sao lưu ra file** thường xuyên (gửi file vào Zalo / Email / Google Drive) để không bị mất dữ liệu; dùng **Khôi phục từ file** để chuyển sang máy khác.
