# Quản lý nhân hộ khẩu khu phố

Phần mềm một tệp (`index.html`), chạy trên điện thoại và máy tính, không cần mạng sau lần mở đầu. Dữ liệu chỉ nằm trên máy người dùng, luôn ở dạng mã hóa.

## Màn hình

Giao diện làm theo phần mềm cũ của người dùng (màu xanh than, thẻ hộ bấm mở, nút **+** vàng, tấm trượt từ dưới lên). Giữ đúng kiểu này khi sửa.

- **Trang chính**: các ô thống kê, ô tìm, nút lọc theo diện, danh sách hộ. Bấm vào hộ để xem từng người, cạnh mỗi người có 👁️ chi tiết, ✏️ sửa, 🗑️ xóa.
- **Đầu trang**: 💾 sao lưu, 📊 xuất nhập Excel, 📄 báo cáo CT12, KV8, CV777, 🔑 đổi mật khẩu, 🔒 khóa.
- **Hàng nút dưới ô tìm**: ⚠️ Đối tượng chú ý, 🔍 Đã xác minh (bật tắt để lọc), 🔄 Biến động, 🧾 Kiểm tra dữ liệu, ⚙️ Cài đặt, 📖 Hướng dẫn.

## Dùng hằng ngày

1. **Lần đầu trên mỗi máy**: nhập mã kích hoạt, đặt mật khẩu riêng cho máy. Mã kích hoạt không có trong kho này.
2. **Có thay đổi** (sinh, mất, chuyển đến, chuyển đi, tạm trú, gia hạn, tạm vắng, tách hộ, đổi chủ hộ…): bấm nút **+** rồi chọn Thêm hộ mới, Thêm 1 nhân khẩu hoặc Ghi biến động. Người đi hẳn, qua đời thì bấm 🗑️ và chọn lý do. Ghi nhầm thì vào 🔄 Biến động, mở dòng đó và bấm Hủy biến động này.
3. **Sửa chỗ ghi sai**: bấm ✏️ cạnh tên người. Địa chỉ, số HSCT sửa ở 🏠 Chi tiết hộ.
4. **Cuối kỳ**: bấm 📄, xử lý các dòng cảnh báo, bấm vào số tăng, giảm để kiểm tên từng người, nhập các số khác (lưu trú, kiểm tra, vi phạm), 📊 Xuất file, rồi Chốt kỳ.
5. **Hai máy**: bấm 💾. Tạo file ở máy này, chọn file đó ở máy kia để gộp. Hai máy không tự nối với nhau.
6. **Đối tượng chú ý, xác minh từ đơn vị khác**: bấm ✏️ ở người đó, cuối biểu mẫu. Tên trường giữ như phần mềm cũ (`p.hs`, `p.xm`). Phần này lưu mã hóa cùng dữ liệu, không ghi vào file Excel xuất ra.

## Cách tính báo cáo

- Kỳ tháng tính từ ngày 10 tháng trước đến hết ngày 9 tháng này (đổi được trong Cài đặt trước lần chốt đầu tiên).
- Kỳ trước + Tăng − Giảm = Kỳ này. Tăng, giảm suy ra từ các biến động đã ghi, nên bấm vào số nào cũng ra đúng danh sách người.
- Người đủ 14 tuổi trong kỳ được tính vào cột tăng của dòng "từ đủ 14 tuổi".
- Hộ không cư trú tại nơi thường trú: mặc định chỉ đếm hộ mà cả hộ đã đi. Cài đặt có lựa chọn đếm như file Excel cũ (hộ có ít nhất một người đi).
- Sửa dữ liệu trước lần chốt đầu tiên là chỉnh số liệu gốc. Từ lần chốt sau, sửa chữa làm đổi số sẽ hiện là "Đính chính dữ liệu".
- Kỳ đã chốt giữ nguyên số. Biến động ghi muộn tính sang kỳ đang mở sớm nhất.
- So với mẫu gốc, đã thêm vào công thức: nữ và người từ đủ 14 tuổi của tạm trú trong xã và của diện khai báo thông tin cư trú; ô L35 (KV8) và Q12 (CV777) cộng thêm diện khai báo thông tin cư trú; ô Y12 (CV777) cộng AA12 và AC12.
- Mục sưu tra và nghiệp vụ cơ bản của KV8 (dòng 65, 78): phần mềm không lưu, điền trực tiếp vào file Excel sau khi xuất.

## An toàn dữ liệu

- `nguon/goi-ma-hoa.json` và `index.html` chứa dữ liệu đã mã hóa (AES-256-GCM, khóa sinh từ mã kích hoạt 20 ký tự ngẫu nhiên qua PBKDF2-SHA256 600.000 vòng). Không có mã thì không mở được.
- **Không ghi mã kích hoạt, dữ liệu chưa mã hóa, hay tên và địa chỉ người thật vào kho**, kể cả trong ghi chú commit. Kho này công khai; tệp đã đưa lên thì coi như có người đã tải về.
- Lộ mã kích hoạt thì phải tạo gói mới với mã mới. Bản cũ vẫn nằm trong lịch sử kho.

## Dành cho người sửa phần mềm

| Tệp | Việc |
|---|---|
| `nguon/loi.js` | Ngày tháng, địa bàn, biến động, báo cáo, kiểm tra dữ liệu, gộp máy, mã hóa |
| `nguon/xlsx.js` | Đọc, ghi Excel; điền mẫu CT12, KV8, CV777 |
| `nguon/nhap.js` | Đọc file quản lý của khu phố hoặc danh sách bất kỳ, so với dữ liệu đang có |
| `nguon/kho.js` | Cất dữ liệu đã mã hóa trên máy, sao lưu |
| `nguon/giao-dien.js`, `kieu.css`, `khung.html` | Màn hình |

```
node cong-cu/dong-goi.js                       # ghép nguon/ thành index.html, đổi số bản trong sw.js
node cong-cu/kiem-thu.js [mau.json]            # kiểm thử bằng dữ liệu bịa
python3 -I cong-cu/lam-sach-mau.py mau-goc.xlsx mau.json     # làm sạch mẫu báo cáo, mau.json để ngoài kho
node cong-cu/tao-goi.js danh-sach.xlsx mau.json 2026-12 /ngoai/kho/ma.txt    # mã hóa dữ liệu mới, sinh mã kích hoạt mới
```

Sửa giao diện không cần mã kích hoạt: `dong-goi.js` dùng lại gói đã mã hóa. Máy đã kích hoạt giữ dữ liệu của máy, bản phần mềm mới không ghi đè.
