# Tạo tệp "Nhập file" từ ảnh và thông tin cơ sở

Người dùng gửi ảnh cơ sở, bản vẽ tay và thông tin qua cuộc trò chuyện. Người phân tích (Claude) đọc ảnh, ghi lại kết quả thành một **phiếu** (`.json`). Sau đó chạy công cụ để ra tệp sao lưu. Người dùng bấm **Nhập file** trong phần mềm `phuong-an-pccc.html` là có ngay cơ sở với đủ thông tin, ảnh và sơ đồ đã đặt ký hiệu theo vị trí thật.

```
node cong-cu/tao-file-nhap.js <phieu.json> <thư-mục-kết-quả> [--pdf]
```

Cần Node và Playwright (môi trường làm việc trên mây đã có sẵn). Kết quả:

- `saoluu_PCCC_<tên>_<ngày>.json`: tệp gửi cho người dùng.
- `sd_XX_….png`: ảnh xem trước từng sơ đồ. **Phải xem hết trước khi gửi.**
- `tronbo.pdf`: cả bộ hồ sơ, khi có `--pdf`. Gửi kèm nếu người dùng cần in ngay.

Trước khi vẽ ảnh xem trước, công cụ nhập lại tệp bằng chính nút "Nhập file" của phần mềm, trên một trang trống. Chạy xong không báo lỗi tức là người dùng nhập được. Công cụ còn in ra:

- cảnh báo hồ sơ của phần mềm (`canhBao`);
- danh sách **ký hiệu chồng lên nhau** trên từng sơ đồ: phải dời lại trong phiếu rồi chạy lại cho tới khi hết;
- lỗi trong phiếu, ví dụ ký hiệu lạ, tầng không có, thiếu vị trí.

Mẫu đầy đủ, chạy được ngay: `cong-cu/vi-du/phieu-mau.json`. Đây là cơ sở giả: nhà 4,5 × 18 m, 2 tầng, mặt tiền hướng Đông.

## Quy trình khi người dùng gửi ảnh

1. **Đọc thông tin.** Lấy từ giấy phép, biển hiệu và lời người dùng: tên, địa chỉ, phường, người đứng đầu, số điện thoại, loại hình, kích thước, số tầng, hướng mặt tiền, đường, giáp ranh.
   - Thiếu gì thì hỏi. **Không đoán** kích thước và số tầng.
2. **Vẽ mặt bằng ra mét.**
   - Dựa trên bản vẽ tay có số đo. Ảnh chỉ dùng để biết vật gì ở đâu.
   - Với mỗi tầng: cửa, cầu thang, kệ, quầy, xe máy, bếp, gas, tủ điện, bình chữa cháy, đèn, nội quy, phòng.
3. **Viết phiếu** theo mục dưới đây. Tình huống cháy và tai nạn đặt ở chỗ hợp lý:
   - cháy ở khu nhiều hàng hóa hoặc chỗ có điện;
   - người chữa cháy đứng gần bình chữa cháy;
   - không đặt đám cháy chắn lối ra.
4. **Chạy công cụ.** Sửa đến khi không còn chồng lấn. Xem từng ảnh `sd_*.png`.
5. **Gửi** tệp `.json` (và `tronbo.pdf` nếu cần) cho người dùng. Nói rõ chỗ nào là ước lượng để họ kéo chỉnh trong thẻ "3. Vẽ sơ đồ".
6. **Sửa lần sau.** Sửa đúng phiếu cũ rồi chạy lại.
   - Phiếu giữ `cs.id`: lần chạy đầu công cụ tự ghi vào.
   - Nhờ đó tệp mới **thay** cơ sở cũ khi nhập, không sinh bản trùng.
   - Nhắc người dùng: những gì họ tự sửa trong phần mềm sau lần nhập trước sẽ bị thay.

**Dữ liệu thật của người dùng không đưa vào kho mã.** Gồm tên, địa chỉ, số điện thoại, ảnh, phiếu. Làm trong thư mục tạm (scratchpad). Kho mã chỉ chứa công cụ và phiếu mẫu giả.

## Cấu trúc phiếu

```json
{
  "thongTin": "Tên cơ sở: …\nĐịa chỉ: …\nKích thước: 4,5 x 18\nSố tầng: 2\nHướng: Đông",
  "cs":   { "id": "…", "rongDuong": "8", "giap": {"Bac": "…"}, "pt": [ … ], "doi": [ … ] },
  "anh":  { "matTien": "anh/mt.jpg", "banDo": "anh/bd.png",
            "khac": [ {"src": "anh/t1.jpg", "cap": "Bên trong tầng trệt"} ] },
  "soDo": { "tuDong": true, "bo": [ … ], "doi": [ … ], "them": [ … ] }
}
```

- **`thongTin`**: các dòng "Tên mục: nội dung", giống ô "Dán nhanh" của phần mềm. Phần mềm tự hiểu tên, địa chỉ, phường, người đứng đầu, điện thoại, loại hình, kích thước, số tầng, lửng, hướng, đường, giáp ranh, đội trưởng, đội viên…
- **`cs`**: ghi thẳng vào hồ sơ. Tên mục xem `blankCS()` trong `phuong-an-pccc.html`.
  - Mục là đối tượng (`giap`, `cd`, `nv`, `cnch`, `luuY`…) thì **gộp** từng khóa.
  - Mảng (`pt`, `doi`, `th`, `nuoc`, `dt`) và giá trị thường thì **thay hẳn**.
  - Mọi giá trị số ghi dạng chữ, như phần mềm: `"rong": "4.5"`, `"sl": "02"`.
  - `huong` là hướng **mặt tiền**: `Bac`, `Nam`, `Dong`, `Tay`.
  - `giap` có các khóa `Bac`, `Nam`, `Dong`, `Tay`.
- **`anh`**: đường dẫn tính từ chỗ để phiếu. Nhận jpg, png, webp. Ảnh được thu nhỏ như khi người dùng tự chọn ảnh trong phần mềm.
  - `matTien`: lên bìa.
  - `banDo`: bản đồ vị trí.
  - `khac`: trang ảnh, mỗi ảnh có chú thích.
- **`soDo`**: các ký hiệu trên sơ đồ.
  1. `tuDong` (mặc định `true`): bắt đầu từ cách phần mềm tự xếp. `false` thì bắt đầu từ trống.
  2. `bo`: bỏ các ký hiệu tự xếp khớp điều kiện. Mọi khóa phải khớp; giá trị là mảng thì khớp một trong số đó.
     - Ví dụ `{"L": ["b", "p"]}` bỏ toàn bộ mặt bằng và phương tiện tự xếp, giữ tình huống.
  3. `doi`: dời hoặc sửa ký hiệu tự xếp.
     - `{"tim": {"L": "h0", "t": "vc"}, "sau": 6, "trai": 2}`.
     - `thu` chọn cái thứ mấy trong các ký hiệu khớp, đếm từ 0. Bỏ trống thì sửa tất cả.
  4. `them`: thêm ký hiệu đặt theo vị trí thật.

### Vị trí (tính bằng mét)

```
                  bên TRÁI (trai = 0)
            ┌──────────────────────────────┐
  ĐƯỜNG     │ mặt tiền          cuối nhà   │
  (mặt tiền)│ sau = 0  ───────► sau = dài  │
            └──────────────────────────────┘
                  bên PHẢI (trai = rộng)
```

- `sau`: khoảng cách từ mặt tiền vào trong nhà, tới **tâm** ký hiệu.
- `trai`: khoảng cách từ tường bên trái, tới **tâm** ký hiệu. "Bên trái" là bên tay trái khi **đứng ngoài đường nhìn vào nhà**.
  - Trên sơ đồ, đường ở bên trái tờ giấy.
  - Bên trái nhà ở mép trên, bên phải nhà ở mép dưới.
  - Phần mềm tự ghi tên nhà giáp ranh hai bên theo `huong`.
- Có thể dùng `x`, `y` (tỷ lệ 0–1) thay cho `sau`, `trai`. Dùng khi cần đặt ra ngoài nhà, ví dụ cờ chỉ huy `x: -0.04`.
- Sơ đồ không theo tỷ lệ: nhà hẹp được kéo giãn bề ngang cho dễ nhìn. Cứ ghi mét thật, công cụ tự đổi.

### Các khóa của một ký hiệu

| Khóa | Ý nghĩa |
|---|---|
| `t` | mã ký hiệu (bảng dưới) |
| `f` | tầng: 1 = trệt, 2 = tầng kế tiếp… Có lửng thì tầng 2 là lửng |
| `L` | lớp. `b` = mặt bằng, hiện trên mọi sơ đồ của tầng đó. `p` = phương tiện PCCC, hiện trên sơ đồ tổng mặt bằng và sơ đồ tình huống cháy. `h0`, `h1`, `h2` = riêng tình huống cháy 1, 2, 3. `c` = riêng tình huống tai nạn, sự cố. Bỏ trống: bình, đèn, nội quy, lối thoát… lấy `p`, còn lại lấy `b` |
| `w`, `h` | chỉ cho hình chữ nhật: kích thước **theo chiều sâu** (w) và **theo chiều ngang** (h), tính bằng mét |
| `r` | góc xoay, độ. 0 = hướng vào cuối nhà, 90 = sang bên phải, 180 = ra đường, 270 = sang bên trái. Mũi tên lối thoát nạn ra cửa trước: `r: 180` |
| `l` | chữ ghi trên ký hiệu, ví dụ tên phòng. Bắt buộc với `chu` |
| `fs` | cỡ chữ cho `chu`, khoảng 13–17 |
| `rm` | bán kính vùng cháy (m) cho `vc`. Mặc định 2 |
| `k` | phóng to, thu nhỏ ký hiệu |

### Mã ký hiệu

Đồ đạc vẽ **đúng kích thước thật** (xe máy dài khoảng 2 m). "Chữ nhật" cần thêm `w`, `h`.

| Mã | Ký hiệu | Mã | Ký hiệu |
|---|---|---|---|
| `phong` | Phòng / khu vực (chữ nhật) | `bc` | Bình bột chữa cháy xách tay |
| `thang` | Cầu thang (chữ nhật) | `bco2` | Bình khí CO2 xách tay |
| `ke` | Kệ, tủ hàng hóa (chữ nhật) | `bnuoc` | Bình gốc nước xách tay |
| `vach` | Tường, vách ngăn (chữ nhật) | `binh` | Bình chữa cháy (chung) |
| `cuakeo` | Cửa kéo, cửa cuốn (chữ nhật) | `exit` | Đèn chỉ dẫn thoát nạn |
| `cua` | Cửa đi | `den` | Đèn chiếu sáng sự cố |
| `be` | Bể nước chữa cháy (chữ nhật) | `nq` | Nội quy, tiêu lệnh PCCC |
| `kvc` | Đám cháy dạng vùng (chữ nhật) | `tu_dien` | Tủ điện, cầu dao tổng |
| `khoi` | Khu vực bị khói (chữ nhật) | `gas` | Bình gas |
| `chu` | Chữ ghi chú | `hong` | Họng nước chữa cháy |
| `xemay` | Xe máy (thật) | `tru` / `trung` | Trụ nước nổi / ngầm |
| `quay` | Quầy thu ngân (thật) | `ao` | Ao, hồ |
| `tu` | Tủ (thật) | `tn` | Lối thoát nạn (mũi tên) |
| `bep` | Bếp nấu (thật) | `vc` | Khu vực đám cháy (tình huống) |
| `giuong` | Giường (thật) | `xp` | Điểm phát sinh cháy |
| `sofa` | Bàn ghế tiếp khách (thật) | `ptr` | Hướng cháy phát triển |
| `banghe` | Bàn ghế (thật) | `tc` | Hướng tấn công chính |
| `ghe` | Ghế (thật) | `nguoi` | Lực lượng chữa cháy tại chỗ |
| `wc` | Thiết bị vệ sinh (thật) | `ch` | Cờ chỉ huy |
| `huonggio` | Hướng gió | `langA` / `langB` | Lăng A / Lăng B |
| `sapdo` | Khu vực sập đổ | `vA` / `vB` | Đường vòi A / B |
| `nannhan` | Người bị nạn | `bachac` | Ba chạc |
| `cang` | Cáng cứu thương | `bom` | Máy bơm khiêng tay |
| `tuicc` | Túi sơ cấp cứu | `xe` | Xe chữa cháy |
| `bua` | Búa tạ | `xecnch` | Xe cứu nạn, cứu hộ |
| `xabeng` | Xà beng | `xecuuthuong` | Xe cứu thương |
| `kim` | Kìm cộng lực | `bkv` | Băng khoanh vùng |

Hướng tấn công chính trên sơ đồ tình huống cháy do phần mềm tự vẽ, từ các bình chữa cháy gần nhất tới đám cháy. Không cần thêm.

### Mẹo đặt cho gọn

- Mỗi tầng nên có: cầu thang (nếu nhiều tầng), tên khu vực bằng `chu`, bình chữa cháy ở chỗ dễ lấy, đèn sự cố, mũi tên thoát nạn theo đường ra.
  - Tầng trệt thêm: tủ điện, đèn EXIT trên cửa, nội quy.
- Số bình vẽ trên sơ đồ nên khớp số trong bảng phương tiện `pt`. Phần mềm sẽ báo nếu lệch.
- Tình huống cháy (`th` trong `cs`) phải khớp vị trí vẽ: cùng tầng, cùng khu vực.
