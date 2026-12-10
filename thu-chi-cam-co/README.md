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

## Lưu ý dữ liệu
Dữ liệu lưu trong trình duyệt của máy đang dùng (localStorage). Vào mục **Dữ liệu → Sao lưu ra file** thường xuyên để không bị mất dữ liệu; dùng **Khôi phục từ file** để chuyển sang máy khác.
