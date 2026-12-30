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

Mẫu nhà trọ: `cong-cu/vi-du/phieu-nha-tro.json`. Cơ sở giả: nhà 5 × 18 m, 1 trệt + 3 lầu, 14 phòng, mặt bằng khai bằng `soDo.phongTro`.

## Quy trình khi người dùng gửi ảnh

1. **Đọc thông tin.** Lấy từ giấy phép, biển hiệu và lời người dùng: tên, địa chỉ, phường, người đứng đầu, số điện thoại, loại hình, kích thước, số tầng, hướng mặt tiền, đường, giáp ranh.
   - Thiếu gì thì hỏi. **Không đoán** kích thước và số tầng.
   - Có giấy chứng nhận nhà đất, giấy phép xây dựng, bản vẽ thì lấy kích thước, số tầng, kết cấu, hướng từ đó. Người dùng gửi clip thì tách ảnh trước. Xem mục "Nhà trọ, nhà nhiều phòng cho thuê".
2. **Vẽ mặt bằng ra mét.**
   - Dựa trên bản vẽ tay có số đo. Ảnh chỉ dùng để biết vật gì ở đâu.
   - Với mỗi tầng: cửa, cầu thang, kệ, quầy, xe máy, bếp, gas, tủ điện, bình chữa cháy, đèn, nội quy, phòng.
   - **Không vẽ sơ sài** (người dùng yêu cầu): lập bảng đối chiếu ảnh, clip rồi vẽ đủ từ đường vào tới cuối nhà. Xem mục "Vẽ chi tiết từ đường vào" dưới đây.
3. **Viết phiếu** theo mục dưới đây. Tình huống cháy và tai nạn đặt ở chỗ hợp lý:
   - cháy ở khu nhiều hàng hóa hoặc chỗ có điện;
   - người chữa cháy đứng gần bình chữa cháy;
   - không đặt đám cháy chắn lối ra.
4. **Chạy công cụ.** Sửa đến khi không còn chồng lấn. Xem từng ảnh `sd_*.png`.
5. **Soát hồ sơ trước khi gửi: bắt buộc, lần nào cũng làm** (người dùng yêu cầu). Xem mục "Soát hồ sơ trước khi gửi" ngay dưới đây.
6. **Gửi** tệp `.json` và `tronbo.pdf` cho người dùng. Nói rõ chỗ nào là ước lượng để họ kéo chỉnh trong thẻ "3. Vẽ sơ đồ", và chỗ nào bước soát còn báo "cần xem lại" mà chưa sửa được (vì sao).
7. **Sửa lần sau.** Sửa đúng phiếu cũ rồi chạy lại.
   - Phiếu giữ `cs.id`: lần chạy đầu công cụ tự ghi vào.
   - Nhờ đó tệp mới **thay** cơ sở cũ khi nhập, không sinh bản trùng.
   - Nhắc người dùng: những gì họ tự sửa trong phần mềm sau lần nhập trước sẽ bị thay.

### Vẽ chi tiết từ đường vào

Người dùng yêu cầu: **xem kỹ ảnh, clip để vẽ thật chi tiết, không vẽ sơ sài cho có.** Lỗi đã gặp: nhà có sân mà vẽ cửa phòng sát hẻm, mất sân và cổng; coi cổng ngoài và cửa trong là một.

**1. Lập bảng đối chiếu trước khi vẽ** (để trong thư mục tạm). Xem **từng** ảnh và hết clip, mỗi vật một dòng: vật gì, số lượng, ở đâu, căn cứ (ảnh số mấy, giây thứ mấy), chắc chắn hay chưa rõ. Phóng to chỗ tối, chỗ khuất, mép khung hình (bình chữa cháy hay nằm ở đó). Ảnh chụp từ ngoài cũng phải soi tầng trên: ban công, cửa sổ, lồng sắt.

**2. Vẽ theo thứ tự đi từ ngoài vào**, có thật thì vẽ, không có thì bỏ qua:

1. Đường, hẻm.
2. Hàng rào và **cổng ngoài**. Nhiều cổng thì vẽ từng cái, ghi loại (cửa sắt xếp, cổng 2 cánh…).
3. **Sân**: mái che, chỗ để xe, giàn phơi, cây, đồ đạc; lối đi và sân bên hông.
4. Thềm, rồi **cửa trong** (cửa nhà, cửa từng phòng, cửa bên hông). Không gộp với cổng.
5. Trong nhà: vách, phòng, cầu thang, hàng hóa, thiết bị.
6. Tầng trên: ban công, cửa ra ban công, sảnh đầu cầu thang; ghi rõ phía dưới là sân hay lối đi.

**3. Nhà có sân thì khung sơ đồ là cả khu đất**, không phải riêng phần nhà: mép trái khung là hàng rào, cổng; tường trước của nhà vẽ bằng `vach` lùi vào trong. Phần mềm chia khung theo `cs.dai`, `cs.rong`, nên quy đổi:

- `sau` = số mét tính từ cổng × `cs.dai` ÷ chiều sâu khu đất;
- `trai` = số mét tính từ ranh trái × `cs.rong` ÷ chiều ngang khu đất;
- `w`, `h` nhân cùng tỷ lệ với `sau`, `trai`.

`cs.dai`, `cs.rong` giữ đúng kích thước nhà trong phiếu. Chưa có số đo sân thì báo người dùng là ước lượng và hỏi lại.

**4. Lối thoát nạn** vẽ liền mạch: phòng → cửa trong → sân → cổng → đường. Hỏi cổng nào dùng hằng ngày, ban đêm có khóa không, ai giữ chìa khóa.

**5. Người chữa cháy đứng phía cửa ra**, không để đám cháy nằm giữa họ và lối ra.

**6. Chỗ chưa có hình** thì để trống hoặc ghi "chưa rõ", nhờ quay thêm; không tự bịa đồ đạc cho đầy.

**7. Trước khi gửi**, so từng dòng trong bảng đối chiếu với sơ đồ. Vật đã thấy mà không vẽ phải có lý do.

### Soát hồ sơ trước khi gửi

Người dùng yêu cầu: **mỗi lần làm hồ sơ đều soát lại thật kỹ**. Không gửi tệp khi chưa làm đủ các bước dưới đây.

**A. Soát tự động.** Công cụ in mục `SOÁT HỒ SƠ` ở cuối, ghi vào `soat.txt` trong thư mục kết quả. Lỗi phải sửa thì mã thoát = 1.

- *Lỗi phải sửa*: dãy 12 chữ số (giống số định danh, CCCD), email; chữ lỗi `undefined`, `NaN`, `null`, `[object`; tình huống ghi tầng lớn hơn số tầng nhà; diện tích cháy lớn hơn một sàn; sơ đồ tình huống chưa có đám cháy đúng tầng; tai nạn, sự cố ghi sai tầng.
- *Cần xem lại*: câu lặp trong cùng đoạn; chữ không hợp cơ sở (người ngủ, phòng ngủ khi không có người ở; gas khi không dùng gas; dầu mỡ, máy hút khói khi không nấu ăn; "tóc" ở spa chăm sóc da; thang máy, tầng hầm khi nhà không có); số bình, nội quy, đèn EXIT, đèn sự cố, họng nước ở bảng thống kê khác số ký hiệu trên sơ đồ tổng mặt bằng; tình huống ngoài giờ mà có người khi cơ sở không có người ở, trong giờ mà 0 người; thiếu tình huống ngoài giờ; ký hiệu trong nhà vẽ ra ngoài khung; mục còn thiếu thông tin làm in ra chỗ chấm (không tính chỗ để trống theo mẫu trong `GHI_TAY`).
- Sửa hết "lỗi phải sửa". Mỗi dòng "cần xem lại" thì sửa, hoặc ghi rõ lý do giữ trong tin nhắn gửi người dùng.

**B. Đọc bằng mắt.** Chạy với `--pdf`, rồi `pdftotext -layout tronbo.pdf` và đọc **hết** từ bìa đến trang ảnh, không đọc lướt. Soát:

1. Bìa, mục lục: tên, địa chỉ, ngành nghề, người đứng đầu; số tờ trong mục lục khớp số trang in.
2. PC01: quy mô, diện tích, số tầng, bảng phương tiện (số lượng, vị trí đúng tầng), số người được phân công.
3. Quyết định, phân công: tên, chức danh, số điện thoại khớp phiếu; không có số định danh.
4. Nội quy, nội quy điện: điều riêng của ngành đúng ngành của cơ sở.
5. Kế hoạch, biên bản thực tập: tình huống thực tập, số người khớp nhau (kế hoạch "dự kiến N người", biên bản "tổng số N người").
6. Phương án PC06: vị trí, đặc điểm, chất cháy, nguồn nhiệt; từng tình huống (vị trí, tầng, giờ, nguyên nhân, chất cháy, diễn biến, số người) hợp với cơ sở thật; tình huống ngoài giờ không có người phải có đoạn báo tin, người về mở cửa; tai nạn, sự cố đúng kiểu (điện giật khác kẹt máy).
7. Không còn chữ của ngành khác hoặc của mẫu chung không hợp (kho hàng, bếp, gas, can xăng, phòng ngủ…).

**C. Xem sơ đồ đúng như bản in.** Xem `sd_*.png`; thêm `pdftoppm -f <trang> -l <trang> -r 55 -png tronbo.pdf` cho các trang sơ đồ và trang ảnh: hướng Bắc đúng với hướng mặt tiền; lối thoát nạn hướng ra lối ra thật; đám cháy không chắn lối ra; người chữa cháy gần bình; ảnh đúng chú thích.

**D. Chạy lại bộ kiểm tra cũ** khi có sửa phần mềm:

- `node cong-cu/so-sanh-ho-so.js <thư mục>` trước và sau khi sửa (8 cơ sở giả khác ngành), so từng tệp: chỉ những đoạn cố ý sửa được đổi;
- chạy lại công cụ trên `cong-cu/vi-du/*.json` và các phiếu thật còn trong thư mục tạm: số trang, ký hiệu chồng, cảnh báo, kết quả soát không đổi ngoài chỗ cố ý sửa;
- `node cong-cu/kiem-tra-dong-bo.js`.

**E. Báo người dùng** bằng tiếng Việt: các lỗi đã sửa, các chỗ còn ước lượng hoặc cần cơ sở xác nhận.

### Khi người dùng gửi phiếu cơ sở tự điền

Cơ sở có thể tự điền **Phiếu thông tin cơ sở** (`phieu-thong-tin.html`, xem mục cuối) rồi gửi:

- thường là **một tin nhắn Zalo** có đoạn mã `PCCC1Z[…]` (hoặc `PCCC1J[…]`);
- hoặc tệp `phieu-PCCC_….json`.

Phiếu chỉ có **thông tin** (không có ảnh, không có sơ đồ): thông tin chung, phương tiện, người tham gia chữa cháy và các ghi chú (`phieuCS.ghiChu`). Khi người dùng chuyển phiếu đó cho Claude:

1. Nếu là tin nhắn: lưu nguyên văn vào một tệp `.txt` trong thư mục tạm. Xem nội dung bằng cách giải mã (xem mục cuối) rồi đọc `phieuCS.ghiChu` (tủ điện, bếp, lối ra…). Ảnh và bố trí bên trong do người dùng gửi riêng; ghi ảnh vào `anh` của phiếu như thường.
2. Viết phiếu với `"tepCoSo": "<đường dẫn tệp .txt hoặc .json cơ sở gửi>"`. Công cụ lấy tệp đó làm nền, **giữ mã hồ sơ** (và ảnh nếu tệp có), rồi mới áp `thongTin`, `cs`, `soDo`. Ảnh ghi thêm trong `anh.khac` được nối vào sau.
3. Chạy công cụ như thường. Tệp kết quả có cùng mã với tệp cơ sở gửi. Nếu người dùng đã nhập tệp của cơ sở, phần mềm sẽ hỏi trước khi thay.

**Dữ liệu thật của người dùng không đưa vào kho mã.** Gồm tên, địa chỉ, số điện thoại, ảnh, phiếu. Làm trong thư mục tạm (scratchpad). Kho mã chỉ chứa công cụ và phiếu mẫu giả.

## Cấu trúc phiếu

```json
{
  "tepCoSo": "phieu-PCCC_….json  (không bắt buộc)",
  "thongTin": "Tên cơ sở: …\nĐịa chỉ: …\nKích thước: 4,5 x 18\nSố tầng: 2\nHướng: Đông",
  "cs":   { "id": "…", "rongDuong": "8", "giap": {"Bac": "…"}, "pt": [ … ], "doi": [ … ] },
  "anh":  { "matTien": "anh/mt.jpg", "banDo": "anh/bd.png",
            "khac": [ {"src": "anh/t1.jpg", "cap": "Bên trong tầng trệt"} ] },
  "soDo": { "tuDong": true, "bo": [ … ], "doi": [ … ], "them": [ … ] }
}
```

- **`tepCoSo`** (không bắt buộc): cái cơ sở tự gửi qua Phiếu thông tin: tệp `.json`, hoặc tệp `.txt` chứa nguyên tin nhắn có mã `PCCC1…`. Dùng làm nền thay cho hồ sơ trống.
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

## Nhà trọ, nhà nhiều phòng cho thuê

Nhà trọ khó hơn cửa hàng: nhiều tầng, nhiều phòng, một cầu thang, xe để ở tầng trệt. Ảnh rời hay thiếu. Nên làm theo thứ tự: **giấy tờ nhà đất → clip/ảnh → hỏi lại chỗ thiếu → vẽ**.

### Quy định cần nhớ (đã đối chiếu văn bản gốc)

- **NĐ 105/2025, Phụ lục I** (NĐ 347/2026 không sửa phụ lục này):
  - mục 14: khách sạn, nhà khách, nhà nghỉ; cơ sở nghỉ dưỡng, cơ sở dịch vụ lưu trú khác **cao từ 2 tầng trở lên hoặc có tổng diện tích sàn từ 50 m²** trở lên. Phần mềm xếp nhà trọ vào nhóm hàng hóa `luutru` và đánh giá theo mục này;
  - mục 32: nhà ở kết hợp sản xuất, kinh doanh có tổng diện tích phục vụ sản xuất, kinh doanh từ 50 m²;
  - mục 23: nhà để xe ô tô, xe máy từ 100 m².
- **Ai quản lý, kiểm tra** (phân cấp): NĐ 105/2025, **Phụ lục II** (cơ sở có nguy hiểm về cháy, nổ; NĐ 347/2026 không sửa phụ lục này):
  - mục 19: khách sạn, nhà khách, nhà nghỉ, cơ sở dịch vụ lưu trú khác. Nhóm 2: **cao từ 3 tầng** đến dưới 7 tầng **hoặc tổng diện tích sàn từ 500 m²** đến dưới 3.000 m². Nhóm 1: từ 7 tầng hoặc từ 3.000 m²;
  - các mục khác phần mềm tự xét: 14 (ăn uống, dịch vụ ≥ 300 m²), 15 (hàng hóa dễ cháy ≥ 200 m²), 16 (hàng khó cháy trong bao bì dễ cháy ≥ 1.000 m²), 46 (nhà ở kết hợp kinh doanh, diện tích kinh doanh ≥ 200 m²). Cửa hàng xăng dầu (mục 18), khí đốt tồn chứa trên 500 kg (mục 17): tự ghi "Có";
  - cơ sở thuộc Phụ lục II: cơ quan Công an theo phân cấp kiểm tra 01 năm/lần (nhóm 1), 02 năm/lần (nhóm 2) (Điều 13 khoản 2 điểm a, sửa bởi NĐ 347/2026). Thông tư 36/2025/TT-BCA giao Phòng Cảnh sát PCCC và CNCH Công an tỉnh (PC07) quản lý (mình chưa mở được bản gốc thông tư; nhiều nguồn trích giống nhau). Cơ quan Công an lập phương án Mẫu PC08 cho cơ sở (Điều 15 khoản 3); cơ sở vẫn lập PC06;
  - còn lại (thuộc Phụ lục I, không thuộc Phụ lục II): UBND cấp xã kiểm tra 03 năm/lần (Điều 13 khoản 2 điểm c), Công an cấp xã tham mưu;
  - **cách đếm tầng**: QCVN 06:2022/BXD mục 1.4.50 (bản hợp nhất 92/2026/VBHN-TT-BXD): tính mọi tầng trên mặt đất, kể cả tầng kỹ thuật, tầng tum, tầng bán hầm; không tính tầng áp mái. Tum chỉ bao che cầu thang, thiết bị và mái tum không quá 30% sàn mái thì không tính. Nhà nhóm F1–F4 (nhà trọ là F1): tầng lửng **chỉ không tính** khi làm khu kỹ thuật, không quá 10% sàn tầng dưới và không quá 300 m². Gác lửng để ở, cho thuê thì **tính là 1 tầng** → trệt + lửng + 1 lầu = 3 tầng = PC07;
  - phần mềm: thuộc Phụ lục II thì hộp đánh giá báo nhóm, tự ghi "Có" ở mục "Thuộc danh mục nguy hiểm cháy, nổ" (khi bấm Gợi ý, khi nạp phiếu, khi chạy công cụ này), và "Kính gửi", "Nơi nhận" chuyển sang Phòng Cảnh sát PCCC và CNCH. Nếu tỉnh phân cấp khác thì ghi các cơ quan đó ở ô "Nơi nhận" (mục 13): "Kính gửi" lấy theo các dòng có chữ Công an, UBND, Cảnh sát ở ô này.
- **Ngày tháng các văn bản định kỳ** (NĐ 105/2025 Điều 14 khoản 1, 2 và Điều 16 khoản 1; NĐ 347/2026 không sửa các khoản này):
  - người đứng đầu cơ sở tự kiểm tra thường xuyên không quá 01 tháng/lần; tự kiểm tra định kỳ 06 tháng/lần (Phụ lục II) hoặc 01 năm/lần (còn lại thuộc Phụ lục I), kết thúc lập biên bản Mẫu PC02;
  - gửi báo cáo Mẫu PC04 (hoặc cập nhật lên Cơ sở dữ liệu) trước 15/6 và trước 15/12 hằng năm; kết quả thực tập phương án phải thể hiện trong báo cáo PC04;
  - thực tập phương án định kỳ ít nhất 01 lần trong năm, lần lượt thực tập hết các tình huống đã giả định;
  - **ngày ghi trên các văn bản**: quyết định, nội quy, phương án, sổ, kế hoạch thực tập và **biên bản tự kiểm tra (mặc định)** = ngày xây dựng phương án (mục 13); tự kiểm tra ngày khác thì ghi ngày đó ở mục 12 (không được trước ngày xây dựng phương án). Biên bản thực tập = ngày làm thật; chưa làm thì để trống cho cơ sở ghi tay. Ngày thực tập sau ngày ký kế hoạch. Báo cáo PC04 lập sau tự kiểm tra và thực tập. **Không điền trước ngày cho việc chưa làm** (ghi khống, kiểm tra dễ bị phát hiện);
  - phần mềm: báo cáo PC04 và báo cáo định kỳ lấy ô "Ngày ký báo cáo kết quả (PC04)" ở mục 12, để trống thì in chỗ trống (không lấy ngày xây dựng phương án như trước). Mục 12 có dòng gợi ý thứ tự ngày và kỳ báo cáo gần nhất. Ngày sai thứ tự thì báo ở cảnh báo trước khi in.
- **QĐ 1074/QĐ-BXD ngày 29/6/2026** (giải pháp nâng cao an toàn PCCC cho cơ sở không bảo đảm yêu cầu, hoạt động trước khi luật có hiệu lực):
  - 4.9: có áp tô mát ngắt điện khi có sự cố; khuyến khích chống rò điện (RCD/RCBO); mỗi căn hộ tối thiểu 01 áp tô mát; nên tách điện sinh hoạt với điện kinh doanh;
  - 4.11: nhà ở kết hợp kinh doanh: phần ở của chủ phải ngăn cháy với phần kinh doanh, **có ít nhất hai đường thoát nạn** (một đường có thể qua lối thoát nạn khẩn cấp hoặc vào khu vực lánh nạn tạm thời); không đặt gian kinh doanh trong phần ở;
  - Phụ lục B, giải pháp (6): nhà cao PCCC đến 28 m có lối thoát nạn khẩn cấp hoặc khu vực lánh nạn tạm thời. Tại lối thoát khẩn cấp có phương tiện hỗ trợ (thang ngoài nhà, thang dây, ống tụt…). **Mỗi tầng ít nhất một lối thoát khẩn cấp chung** mà mọi phòng tới được; phòng nào không tới được thì có lối riêng;
  - khu nguy hiểm cháy cao (gara để xe, kho) sát hành lang hay không gian chung phải ngăn bằng bộ phận ngăn cháy và cửa chịu lửa, hoặc màn ngăn cháy EI 45;
  - 4.8 (2): khu vực lánh nạn tạm thời ≥ 0,3 m²/người, sát mép nhà, có ô thông khí ra ngoài, vách EI 45, cửa EI 30; có thể dùng ban công, lô gia.
- Chưa tìm được văn bản gốc ghi kích thước ô cửa trên lồng sắt, chuồng cọp. Chỉ ghi "ô cửa mở được từ bên trong", **không tự đặt số đo**.

### Nhờ cơ sở gửi gì

1. Clip theo hướng dẫn quay (mặt tiền → vào trong → lên từng tầng → sân thượng; dừng 2–3 giây ở tủ điện, bình, cầu thang, bếp, chỗ sạc xe, lối ra sau), cộng **1 ảnh mặt tiền rõ nét** cho trang bìa.
2. Giấy tờ: **giấy chứng nhận** (đủ trang có thông tin nhà và sơ đồ thửa đất), **giấy phép xây dựng kèm bản vẽ** nếu có, **bản vẽ hiện trạng / hoàn công** nếu có.
3. Riêng nhà trọ: số phòng từng tầng, số người thuê tối đa, số xe để trong nhà, chỗ sạc xe điện, giờ đóng cửa, ai giữ chìa khóa cửa cuốn ban đêm, có lối ra thứ hai không (cửa sau, hẻm, sân thượng sang nhà bên, thang dây).

### Tách ảnh từ clip

```
python3 -I cong-cu/tach-anh-video.py <clip> <thư-mục-nháp> [số-giây-mỗi-ảnh=1.5]
```

- Mỗi khoảng giữ khung nét nhất, tự xoay đúng chiều quay. Xem các tờ `tong_XX.jpg` trước để nắm thứ tự đi trong nhà, rồi mới mở `khung_…` cần soi kỹ.
- Clip không có tiếng với Claude: điều gì cơ sở chỉ nói trong clip thì phải hỏi lại bằng chữ.

### Đọc giấy chứng nhận nhà đất

**Mẫu mới** (từ 01/8/2024, Thông tư 10/2024/TT-BTNMT, văn bản hợp nhất 32/VBHN-BNNMT năm 2025): 1 tờ A4, 2 trang.

- Trang 1, mục **3. Thông tin tài sản gắn liền với đất**. Với nhà ở riêng lẻ có:
  - diện tích xây dựng (mặt bằng chiếm đất, theo mép ngoài tường bao);
  - diện tích sử dụng (nhà nhiều tầng là **tổng sàn các tầng**);
  - số tầng (tổng số tầng);
  - kết cấu (tường, khung, sàn);
  - cấp công trình.
- Trang 2, mục **4. Sơ đồ thửa đất, tài sản gắn liền với đất**:
  - số thửa, diện tích, hình thể, **chiều dài từng cạnh**;
  - số thửa hoặc tên công trình giáp ranh;
  - **chỉ dẫn hướng Bắc – Nam**;
  - chỉ giới quy hoạch (nét chấm gạch);
  - nhà vẽ bằng nét đứt (trùng ranh thửa thì theo ranh thửa);
  - nhà mà các tầng khác nhau: tầng 1 vẽ nét chấm, tầng khác vẽ nét đứt, có ghi số tầng. Thấy được ban công đua ra, tum nhỏ hơn;
  - từ 03 tài sản trở lên trên một thửa thì sơ đồ nằm trong mã QR, không in trên giấy.
- Mục **6. Những thay đổi sau khi cấp**: xem có xây thêm, tách thửa không.

**Mẫu cũ** (sổ hồng trước 8/2024, 4 trang):

- Trang 2, mục II: thửa đất; nhà ở có diện tích xây dựng, diện tích sàn, kết cấu, số tầng, năm hoàn thành.
- Trang 3, mục III: sơ đồ thửa đất, nhà ở.
- Trang 4, mục IV: những thay đổi.

**Lấy ra cho hồ sơ:**

| Trên giấy tờ | Đưa vào |
|---|---|
| Cạnh giáp đường / cạnh vuông góc của **nhà** (nét đứt), không phải của thửa | `rong` / `dai`. Thửa nở hậu, tóp hậu: lấy chiều sâu trung bình và ghi lại cho người dùng |
| Diện tích xây dựng | `dtXD` |
| Diện tích sử dụng (tổng sàn) | `dtSan`. Dùng để xét mục 14 Phụ lục I |
| Số tầng; tầng lửng; sân thượng, tum | `soTang`; `coLung`; `tenTang` nếu cần |
| Kết cấu | `ketCau` (ví dụ tường gạch, sàn bê tông cốt thép) |
| Mũi tên Bắc trên sơ đồ thửa | `huong`. Hướng mặt tiền lấy từ đây, **không phải đoán** |
| Thửa giáp ranh, đường, hẻm | `giap`. Hẻm phía sau có thể là lối thoát thứ hai |
| Năm hoàn thành xây dựng | Có trước 01/7/2025 thì xem các giải pháp ở QĐ 1074 |
| Sàn tầng trên rộng hơn tầng 1 | Có ban công đua ra: lấy bề sâu ban công |

Có **giấy phép xây dựng kèm bản vẽ** thì lấy vị trí cầu thang, phòng, WC, ban công và kích thước từ mặt bằng từng tầng; chiều cao tầng, tum lấy từ mặt cắt. Kích thước theo bản vẽ đáng tin hơn ước lượng từ ảnh.

**Giấy tờ khác thực tế** (nhà trọ hay cơi nới, ngăn thêm phòng, làm gác lửng trong phòng): vẽ theo **thực tế trong ảnh, clip**. Ghi lại chỗ khác để báo người dùng.

**Bảo mật:** giấy tờ có họ tên, số căn cước, số thửa. Chỉ để trong thư mục nháp, không đưa vào kho mã. **Không ghi số căn cước vào hồ sơ.**

### Soi ảnh, clip nhà trọ

- **Mặt tiền:**
  - đếm tầng theo hàng cửa sổ, ban công; xem có lửng, tum không;
  - ban công có lồng sắt không, lồng có ô cửa mở được không;
  - cửa cuốn hay cửa xếp; công tơ điện ở đâu.
- **Tầng trệt:**
  - bao nhiêu xe, có xe điện không, ổ sạc ở đâu;
  - cầu thang bắt đầu ở đâu;
  - **khu để xe có ngăn với cầu thang không** (cửa, vách). Không ngăn thì khói xe cháy đi thẳng lên các tầng.
- **Cầu thang:**
  - vị trí theo chiều sâu, bên trái hay bên phải;
  - loại: bê tông, sắt, xoắn ốc; bề rộng;
  - có lên sân thượng không, cửa sân thượng có khóa không.
- **Hành lang:**
  - một bên (bên nào, khi đứng ngoài đường nhìn vào) hay ở giữa; bề rộng;
  - đồ chắn lối: xe, giày dép, kệ.
- **Phòng:**
  - số phòng mỗi tầng; số ghi trên cửa (đặt tên phòng theo số thật);
  - WC trong phòng, **gác lửng trong phòng** (gỗ hay sắt);
  - bếp gas mini hay bếp điện trong phòng; cửa sổ có song sắt không.
- **Điện:**
  - công tơ tổng, công tơ con từng phòng ở đâu;
  - dây chằng chịt không; áp tô mát từng phòng.
- **Phương tiện PCCC:**
  - bình chữa cháy (bao nhiêu, tầng nào), đầu báo khói, đèn sự cố, EXIT;
  - thang dây, búa, mặt nạ; nội quy.
- **Ước kích thước khi không có số đo:**
  - cửa đi 0,8–0,9 m; bậc thang sâu 0,25–0,3 m, cao 0,15–0,18 m; xe máy dài khoảng 1,9 m;
  - gạch lát 60 hoặc 80 cm (hỏi lại cho chắc).

### Khai mặt bằng nhà trọ: `soDo.phongTro`

Không phải khai từng ký hiệu. Khai hành lang, cầu thang và danh sách phòng; công cụ tự vẽ:

- phòng (có tên), cửa phòng mở ra hành lang, WC trong phòng;
- ban công có cửa ra; cầu thang và chữ "CẦU THANG"; chỗ để xe máy (chừa lối đi dọc hành lang);
- mũi tên thoát nạn dọc hành lang: tầng trệt chạy ra cửa trước, tầng lầu chạy về cầu thang, hoặc ra ban công nếu là lối thoát khẩn cấp;
- bình, đèn sự cố.

Công cụ cũng tự xử lý mặt bằng mặc định:

- bỏ mặt bằng kiểu nhà phố mà phần mềm tự xếp ở các tầng có khai;
- đưa mũi tên và dụng cụ của tình huống tai nạn vào hành lang.

`soDo.them` vẫn dùng được để thêm cửa cuốn, công tơ, nội quy, EXIT, chữ ghi chú; `soDo.doi` để đặt vị trí đám cháy, người.

```json
"phongTro": {
  "hanhLang": {"trai": 0, "rong": 1.2},
  "thang": {"sau": 8.0, "dai": 2.5, "trai": 2.4, "rong": 2.6},
  "tang": [
    {"f": 1, "xe": [0.3, 7.6], "phong": [["P.01", 10.5, 14.2], ["P.02", 14.2, 18]], "binh": [[7.6, 0.25], [1.0, 4.75]]},
    {"f": [2, 3, 4], "banCong": 1.2, "thoatBanCong": true, "wc": true, "binh": 1, "den": 1,
     "phong": [["P.{lau}01", 1.2, 4.8], ["P.{lau}02", 4.8, 8], ["P.{lau}03", 10.5, 14.2], ["P.{lau}04", 14.2, 18]]}
  ]
}
```

| Khóa | Ý nghĩa |
|---|---|
| `hanhLang` | dải hành lang theo chiều ngang: `trai` (mép trái, m), `rong` (m); `tu`, `den` theo chiều sâu nếu không chạy suốt nhà |
| `thang` | ô cầu thang (m): `sau`, `dai` theo chiều sâu; `trai`, `rong` theo chiều ngang; `nhan` để đổi chữ. Dùng chung cho mọi tầng; `"thang": false` ở một tầng để bỏ |
| `tang[].f` | một tầng hoặc danh sách tầng giống nhau |
| `phong` | `[tên, từ (m), đến (m), bên]`: tên có thể dùng `{lau}` (số lầu) hoặc `{f}` (số tầng); bên `"trai"`/`"phai"` của hành lang, bỏ trống = phía rộng hơn. Dạng đối tượng `{"l","tu","den","ben","wc","cua"}`: `"cua": false` để bỏ cửa, hoặc số m tính từ đầu phòng |
| `wc` | WC trong phòng (góc trong cùng) |
| `banCong` | bề sâu ban công phía trước (m); `tenBanCong`; `"cuaBanCong": false` để bỏ cửa |
| `thoatBanCong` | mũi tên phía trước chỉ ra ban công (lối thoát khẩn cấp). **Chỉ khai khi thật có lối ra**: ô cửa trên lồng sắt mở được, thang dây, sang được nhà bên |
| `xe` | `[từ, đến]` (m) khu để xe máy; `soXe` để giới hạn số xe vẽ; `tenXe` để đổi chữ |
| `binh`, `den` | số lượng (tự đặt cạnh cầu thang, gần cửa) hoặc danh sách `[[sau, trai], …]`. Số bình trên sơ đồ phải khớp bảng `pt` |
| `thoatNan` | `false` để không vẽ mũi tên thoát nạn ở tầng đó |

Hành lang ở giữa nhà, phòng hai bên: khai `hanhLang` ở giữa và ghi bên cho từng phòng. Kiểu nhà khác lạ thì vẫn dùng `them` như thường.

### Tình huống cho nhà trọ

Phần mềm tự gợi ý 3 tình huống sau khi loại hình là "Nhà trọ, nhà nghỉ". Tình huống được gợi ý khi nhập phiếu cơ sở, hoặc khi bấm "Gợi ý" lúc tình huống còn để mẫu chung. Sửa lại cho đúng nhà thật.

1. **Phức tạp nhất:** khoảng 01–03 giờ sáng, xe điện đang sạc ở khu để xe tầng trệt bị cháy, cửa cuốn đang khóa, khói theo cầu thang lên các tầng. Người ở tầng trên thoát lên sân thượng hoặc ra ban công (nếu có lối khẩn cấp). Cần cứu người mắc kẹt.
2. Cháy trong một phòng ở tầng trên cùng: chập ổ cắm, sạc điện thoại, đun nấu trong phòng.
3. Cháy công tơ, tủ điện ở lối vào. Lửa chặn đường ra.

Tình huống tai nạn, sự cố nên chọn:

- người mắc kẹt ở ban công có lồng sắt;
- sập gác lửng trong phòng;
- điện giật.

Ghi kiến nghị đúng điều thấy được:

- ngăn khu để xe với cầu thang;
- sạc xe ngoài giờ ngủ, xa lối ra;
- mở ô cửa trên lồng sắt;
- thang dây ở sân thượng hoặc ban công;
- đầu báo khói ở hành lang và từng phòng;
- mỗi phòng một áp tô mát.

## Tình huống, lưu ý theo ngành nghề (`NGANH` trong khối `PHIEU`)

Mỗi loại hình trong `LOAI` có một bộ riêng trong `PHIEU.NGANH`.

Thêm loại hình mới (ví dụ "Thiết bị điện, dây cáp điện" thêm khi cơ sở bán dây cáp điện phải chọn tạm "Vật liệu xây dựng, sơn"):

- thêm vào `LOAI` của khối PHIEU trong `phieu-thong-tin.html`, `NGANH` và `NGANH_THEM`, rồi chạy `kiem-tra-dong-bo.js --chep`;
- thêm vào `LOAI` riêng của phần mềm (trước khối PHIEU) cho khớp;
- thêm một dòng vào `loaiTuChu` (đoán loại hình từ ngành nghề khi nhập phiếu Word), đặt sau dòng có chữ dễ lẫn (ví dụ "thiết bị điện tử" phải về điện thoại, điện máy);
- mã phiếu `PCCC1Z[…]` lưu loại hình bằng chữ, nên thêm loại mới không làm hỏng phiếu cũ. Tệp nhập có loại hình mà bản phần mềm cũ chưa biết thì bản cũ dùng bộ "Khác" (không có đoạn riêng của ngành, không in sai).

Mỗi bộ gồm:

- `th`: 3 tình huống cháy;
- `ky`, `khoi`, `no`, `kho`: 4 dòng lưu ý ở mục III.2;
- `nhiet`: nguồn nhiệt riêng của ngành;
- `dd`: đặc điểm riêng của ngành, in ở mục III.1 a);
- `s1`, `vt1`, `nn1`: tình huống sập đổ (mục IV.2.1): vật bị sập đổ, vị trí ở tầng trệt, nguyên nhân;
- `cn2` `{e, vt, nn, k}`: tai nạn do phương tiện, thiết bị (mục IV.2.2). `k` là cách cứu: `may` (kẹt trong máy), `de` (vật đè), `dien` (điện giật). Ngành không có máy móc riêng thì dùng cửa cuốn (`CN_CUON`) khi cửa chính là cửa cuốn, không thì dùng `dg` (điện giật);
- `dv`: mô tả khu vực phục vụ khách (mục III.1 e);
- `nq`: một điều nội quy PCCC riêng của ngành (chèn làm Điều 6, các điều sau lùi số);
- `dien`: một điều nội quy sử dụng điện riêng (Điều 7).

**Bộ phụ chọn theo ngành nghề (`nganhKey`).** Một loại hình có thể có bộ phụ nằm trong `NGANH`, `NGANH_THEM` nhưng không có trong `LOAI` (cơ sở không chọn được trong danh sách). Hiện có `'Spa, chăm sóc da'`: loại hình "Spa, cắt tóc, làm đẹp" mà ngành nghề ghi chăm sóc da, spa, thẩm mỹ, massage, phun xăm, điêu khắc, triệt lông, laser, và không có tóc, gội, nail, móng, thì dùng bộ spa (giường, rèm vải, mỹ phẩm, máy xông hơi, máy laser); không thì dùng bộ tiệm tóc (máy sấy tóc, keo xịt tóc). "tóc" so trên chữ có dấu để "tốc độ" không bị nhận là tóc.

- `PHIEU.nganhKey(loai, nganhNghe)` trả tên bộ dùng; `PHIEU.chatLoai(loai, nganhNghe)` trả chất cháy theo bộ đó. Phần mềm (`nganhCS`, `thMau`, `apNganh`, nút gợi ý chất cháy, nhập phiếu) và `tao-file-nhap.js` đều đi qua hai hàm này.
- Đổi ngành nghề ở mục 1 thì phần mềm tự đổi tình huống, lưu ý, nguồn nhiệt sang bộ mới, nếu chúng vẫn còn đúng như mẫu. Phần đã sửa tay thì giữ.
- `lanTH` (đám cháy lan theo vật gì) xét vị trí: làm tóc, gội đầu (ghế gội, khăn, keo xịt tóc) trước, rồi phòng chăm sóc da (giường, rèm vải ngăn giường, mỹ phẩm), rồi phòng ngủ; lễ tân, tiếp khách, tư vấn là quầy, sofa, kệ trưng bày. `vanLan` (câu cháy lan chung ở mục III) với spa, tiệm tóc không ghi dầu mỡ, máy hút khói như quán ăn dù cùng nhóm `anuong`.
- Thêm bộ phụ khác: thêm vào `NGANH`, `NGANH_THEM` và một nhánh trong `nganhKey`; không thêm vào `LOAI`.

Các bộ này nằm ở `NGANH_THEM` ngay sau `NGANH`. Ô mục 11 (`cnch.sapDo`, `cnch.viTri`, `cnch.nguyenNhan`, `cnch.gio2`, `cnch.suCo2`, `cnch.viTri2`, `cnch.nguyenNhan2`, `cnch.soNguoi2`) để trống thì in theo ngành; điền thì in theo ô.

**Quy định phải theo.** NĐ 105/2025 Điều 15 khoản 1 điểm d và chú thích (3) của mẫu PC06 yêu cầu giả định cháy **cả trong và ngoài giờ làm việc**. Vì vậy mỗi bộ có ít nhất một tình huống ngoài giờ (ban đêm). Thời điểm ghi kèm nhãn "(trong giờ làm việc)" hoặc "(ngoài giờ làm việc)".

**`thNganh(loai, soTang, coNguoiO, soNguoiDem, {dt, nLV})` xếp tình huống theo nhà thật:**

- Diện tích đám cháy trong bộ mẫu tính cho mặt bằng khoảng 80 m². `dt` (rộng × dài một sàn) co giãn diện tích đó theo căn bậc hai của tỉ lệ `dt`/80 (từ 0,6 đến 2,5 lần), không quá 80% diện tích sàn, làm tròn 5 m². Ví dụ tạp hóa 4 × 10 m: 20 m²; kho 10 × 30 m: 60 và 95 m².
- `nLV` (số người làm việc): tình huống "đông khách/đông người" trong giờ không ghi ít người hơn số người làm việc.
- Đổi rộng, dài, số người làm việc ở mục 1 thì phần mềm tính lại, nếu tình huống vẫn còn đúng như mẫu (`thMau`). Tình huống đã sửa tay thì giữ.
- Tình huống ghi tầng 9 nghĩa là tầng trên cùng.
- Nhà 1 tầng thì dùng vị trí `viTri1`.
- Không có người ở lại thì tình huống ngoài giờ ghi `soNguoi` = 0 và chuyển xuống thành tình huống 2. Tình huống ở tầng trên dùng `ko` (kho hoặc khu phục vụ khách) thay cho phòng ngủ.

**`apNganh(cs)` áp bộ của ngành.** Chỉ thay những mục còn để mẫu (`thLaMau`, `laMauLY`, `laMauNhiet`). Mục cán bộ hoặc phiếu đã tự ghi thì giữ. Hàm này được gọi khi:

- tạo cơ sở mới;
- đổi loại hình hoặc ô "có người ở";
- bấm "Gợi ý theo loại hình";
- dán nhanh có dòng "Loại hình";
- `tao-file-nhap.js` tạo tệp nhập.

**`cnNganh(cs)` bật công năng theo loại hình:** kho (Kho hàng), văn phòng (Văn phòng), phục vụ khách tại chỗ (ăn uống, cà phê, làm đẹp). Đổi sang loại hình khác thì chỉ tắt ý do phần mềm tự bật (ghi ở `cnTu`). Ý người dùng tự tích thì giữ.

**Câu "số người" của tình huống** (`nguoiTH`) đổi theo giờ cháy. Hàm `laDem` coi là ban đêm khi thời điểm có chữ "ngoài giờ" hoặc "ban đêm", hoặc giờ cháy từ 22 giờ đến trước 6 giờ.

- Ban đêm, có người: "… người đang ngủ, nghỉ trong nhà" và khói lan lên tầng trên.
- Ban đêm, `soNguoi` = 0: "cơ sở đã đóng cửa, không có người bên trong…".

`lintCS` cảnh báo khi phương án không có tình huống nào ban đêm.

**Khi tự viết `th` trong phiếu:**

- có ít nhất một tình huống ngoài giờ;
- ghi nhãn giờ làm việc;
- nhà không có người ngủ lại thì tình huống ban đêm ghi `"soNguoi": "0"`;
- nguyên nhân đúng ngành, ví dụ: sạc pin qua đêm (điện thoại), dầu mỡ, rò gas (quán ăn), đèn rọi sát hàng vải (quần áo), xăng và tia lửa hàn (sửa xe).

**Sơ đồ.** Vùng cháy được đặt theo chữ trong vị trí cháy:

| Chữ trong vị trí cháy | Đặt vùng cháy |
|---|---|
| tủ điện, công tơ | cạnh tủ điện |
| bếp | cạnh bếp |
| để xe | cạnh xe |
| quầy | cạnh quầy |
| phía sau, kho | phía sau nhà |
| trưng bày, bán hàng, phục vụ khách | phía trước nhà |

**Nội dung tính theo từng cơ sở** (mục III, IV phương án; không còn đoạn viết chung cho mọi cơ sở):

| Đoạn | Hàm | Đổi theo |
|---|---|---|
| Nhà ống, lối thoát | `ongNH`, `loiRa`, `coSau` | rộng ≤ 6 m và dài ≥ 2 lần rộng là nhà ống; `cauThang` có "lối ra phía sau", "cửa sau", "cửa hậu" (không có chữ "không có") là có lối ra phía sau |
| Ban đêm | `demNH` | có người ngủ lại (`cn.o`, nhà trọ) hay đóng cửa; số người ngủ lại; nhiều tầng; đường hẹp |
| Đường, xe chữa cháy | `xeTiepCan` | đường dưới 3,5 m: xe không vào được; 3,5–6 m: xe nhỏ, trung bình; từ 6 m: thuận lợi; có `giaoThong` thì in nguyên câu đó |
| Nhiệt độ, sụp đổ | `nhietNH` | kết cấu mái tôn, khung thép; gác lửng |
| Cháy lan | `lanNH` | nhóm hàng hóa; diện tích sàn; nhà ống |
| Diễn biến từng tình huống | `dienBien`, `lanTH` | vị trí cháy (bếp xét trước "sinh hoạt"; phòng ngủ, để xe, tủ điện, dây cáp, kho…); diện tích cháy so với sàn; tầng; gas, xăng, dung môi, pin lithium, dây cáp điện bọc nhựa PVC; ban đêm không người; có lối ra phía sau thì khói tràn ra cả lối sau |
| Công năng để ở, để xe, văn phòng, dịch vụ | `oNH` và mục d), đ), e) | nhà trọ hay nhà ở; số người ngủ lại; số xe; xe điện; số người làm việc; diện tích phục vụ khách |
| Tình huống tai nạn, sự cố | `cnchTH` | ngành nghề; cửa cuốn; có gas |
| Nội quy, nội quy điện | `nqNganh` | ngành nghề; có bếp gas; có xe điện |
| Kế hoạch thực tập | | danh sách phương tiện thật của cơ sở; có gas thì thêm "khóa van bình gas" |
| Số người từng nhiệm vụ | `nvTheo`, `apNv` | lực lượng tại chỗ (`luclg`): dưới 5 người, 5–9 người, từ 10 người. Chỉ đổi khi mục 11 còn để mặc định hoặc còn số phần mềm tự chia (`nvTu`) |

Kiểm tra: dựng nhiều cơ sở khác ngành, khác kích thước trong trang (qua `PHIEU.toCS`), in `buildHS` + `buildPA`, rồi đếm đoạn văn (≥ 50 chữ) giống hệt nhau ở mọi hồ sơ. Đoạn còn giống nhau phải là chữ cố định của biểu mẫu (tiêu đề mục, căn cứ, điều khoản chung, các bước cứu nạn chung).

Vùng cháy và người chữa cháy né các ký hiệu khác cùng tầng. Phiếu tự đặt đồ đạc (`them`) mà người chữa cháy của tình huống (không dời tay) bị đè, thì `tao-file-nhap.js` tự dời người chữa cháy quanh vùng cháy và báo trong `warn`.

## Nhóm hàng hóa và diện quản lý (`hangHoa`, `danhGia`)

Phần mềm chọn sẵn nhóm theo loại hình (`hhTheoLoai`, và `hh` trong `toCS`). Cán bộ đổi được ở mục "0. Đánh giá diện quản lý". Ngưỡng đã đối chiếu bản gốc NĐ 105/2025:

| Nhóm (`hangHoa`) | Loại hình | Phụ lục I | Phụ lục II |
|---|---|---|---|
| `de` hàng hóa dễ cháy | tạp hóa, trái cây, quần áo, điện thoại, vật liệu xây dựng, sơn | mục 12, từ 30 m² | mục 15, nhóm 2 từ 200 m² |
| `kho` hàng khó cháy trong bao bì dễ cháy | tự chọn | mục 12, từ 300 m² | mục 16, từ 1.000 m² |
| `anuong` ăn uống, dịch vụ khác | nhà hàng, quán ăn, cà phê, spa, cắt tóc | mục 11, từ 100 m² | mục 14, từ 300 m² |
| `suaxe` sửa chữa, bảo dưỡng xe | sửa xe máy | mục 29, từ 100 m² | mục 42, từ 500 m² |
| `luutru` lưu trú | nhà trọ, nhà nghỉ | mục 14, từ 2 tầng hoặc sàn từ 50 m² | mục 19, từ 3 tầng hoặc sàn từ 500 m² |
| `vp` văn phòng, trụ sở doanh nghiệp | văn phòng công ty | mục 16, từ 2 tầng hoặc sàn từ 100 m² | mục 21, từ 3 tầng hoặc sàn từ 500 m² |
| `khoC` kho hàng dễ cháy (hạng C) | kho hàng | mục 22, không kể diện tích | mục 30, sàn từ 200 m² |
| `gas` khí đốt, xăng dầu | phiếu có bán gas | mục 13, không kể diện tích | mục 17 (trên 500 kg), mục 18 (xăng dầu) |

Thêm hai trường hợp:

- Nhà ở kết hợp kinh doanh: mục 32 Phụ lục I từ 50 m²; mục 46 Phụ lục II từ 200 m².
- "Quần áo" bỏ dấu là "quan ao". Quy tắc nhận "quán" phải loại trừ chữ này (`quan (?!ao|ly)`), nếu không cửa hàng quần áo bị xếp nhầm vào nhóm ăn uống.

## Phiếu cho cơ sở tự điền (`phieu-thong-tin.html`)

Một trang riêng, gọn, cho **chủ cơ sở** tự điền trên điện thoại, không cần cài gì.

- Hỏi những gì chủ cơ sở biết: thông tin chung, thông tin chủ cơ sở (họ tên, năm sinh, điện thoại, nơi ở, người quản lý trực tiếp; không hỏi số căn cước; năm sinh, nơi ở không có chỗ trong hồ sơ nên vào `phieuCS.ghiChu`), kích thước, số tầng, công năng từng tầng, cầu thang, lối ra, hoạt động (người, xe, bếp, bàn thờ, chất dễ cháy, tủ điện), xung quanh (hướng, đường, trụ nước, bồn nước), phương tiện PCCC đang có, người tham gia chữa cháy, ghi chú thêm. **Không có phần ảnh và sơ đồ** (người dùng yêu cầu bỏ để phiếu chỉ điền thông tin).
- **Trên iPhone, tệp `.html` gửi qua Zalo chỉ mở ở chế độ xem trước, không chạy phần chạy của trang**: các ô để điền (vẽ bằng JavaScript) không hiện, nút không bấm được. Trang để sẵn lời hướng dẫn (`#chuaChay`, lớp `chuaChay` trên thẻ `html`, bỏ đi khi trang vẽ xong) kèm đường link phiếu trên trang web. Vì vậy nên gửi cơ sở **đường link**, không gửi tệp.
- Tự lưu nháp trên máy (IndexedDB, dự phòng localStorage; mở bộ nhớ quá 1,5 giây thì dùng localStorage để phiếu vẫn hiện), điền dần được. Máy không cho lưu thì vẫn điền và gửi được, chỉ không giữ khi tắt trang.
- **Gửi cho cán bộ** (cách chính): chép phiếu thành **một tin nhắn chữ** để dán vào Zalo. Lý do: chủ cơ sở hay mở phiếu ngay trong Zalo, mà trình xem của Zalo (và Facebook…) chặn tải tệp và chia sẻ tệp, nên cách gửi tệp không chạy được.
  - Tin nhắn gồm vài dòng đọc được (tên, địa chỉ, chủ cơ sở, ngày khai) và đoạn mã `PCCC1Z[…]`.
  - Mã = JSON `{p:2, f:<các mục phiếu khác mặc định>}`, nén `deflate` (CompressionStream), viết bằng 62 ký tự chữ cái và chữ số (không dùng dấu câu để Zalo không đổi thành biểu tượng). Máy không nén được thì dùng `PCCC1J[…]` (không nén, dài gấp đôi).
  - Phiếu điền đủ: tin nhắn khoảng 1.400 ký tự.
  - Chép bằng `execCommand('copy')` ngay lúc bấm nút (chạy được trong trình xem của Zalo), thêm `navigator.clipboard` nếu có. Không chép được thì hiện ô chữ để người dùng tự chọn và sao chép.
  - Máy có nút Chia sẻ (Safari, Chrome) thì thêm nút gửi tin nhắn qua phần chia sẻ.
  - Mở trong Zalo qua đường link thì hiện lời nhắc "Mở bằng trình duyệt" để lưu nháp chắc chắn.
- **In phiếu đã điền / lưu PDF**: cuối bản in có khối nhỏ "Dành cho cán bộ" chứa cùng mã `PCCC1Z[…]` (`MA_IN`, tính lại sau mỗi lần lưu). Cơ sở gửi tệp PDF thì cán bộ mở trên máy tính, chép hết chữ (Ctrl+A, Ctrl+C) rồi dán vào ô "Dán nhanh" là nạp đủ phiếu (mã có xuống dòng vẫn đọc được).
- **Cách khác** (gấp lại): gửi hoặc lưu tệp `phieu-PCCC_<tên>_<ngày>.json` (`{app:'hoso_pccc', v:2, data:[cs]}`), chép bản chữ dễ đọc (phần đầu dán được vào ô "Dán nhanh" như các dòng "Tên mục: nội dung").
- **In phiếu đã điền / In phiếu trống**: khổ A4 (phiếu trống 4 trang).

Cán bộ nạp tin nhắn vào phần mềm: dán cả tin nhắn vào ô **"Dán nhanh"** rồi bấm "Điền tự động", hoặc bấm nút **"📋 Dán phiếu Zalo"** trên thanh trên cùng (đọc bộ nhớ tạm; không đọc được thì hiện ô để dán).

- Đang mở cơ sở trống: điền phiếu vào cơ sở đó (ảnh đã thêm được giữ).
- Phiếu đã nạp trước đây (nhận theo `phieuId` = mã phiếu): hỏi rồi cập nhật. Mục có trong phiếu thì thay; ảnh, mục cán bộ tự ghi giữ nguyên. Sơ đồ chỉ vẽ lại khi kích thước, số tầng, lửng hay hướng thay đổi.
- Đang mở cơ sở khác có tên: hỏi nạp vào cơ sở đang mở (OK) hay tạo cơ sở mới (Hủy).
- Mã thiếu đoạn cuối hoặc hỏng: báo để cán bộ chép lại đủ tin nhắn.

Giải mã thử bằng Node (để đọc phiếu người dùng gửi): lấy khối `PHIEU-CHUNG` trong `phieu-thong-tin.html`, chạy bằng `vm` như `docCoSo()` trong `tao-file-nhap.js`, rồi `PHIEU.toCS(PHIEU.moRong((await PHIEU.giaiMa(tinNhan)).f))`.

**Khối dùng chung `PHIEU`.** Danh mục, giá trị mặc định của phiếu (`blank`), cách chuyển phiếu thành hồ sơ (`toCS`, `ghiChu`) và mã tin nhắn (`maHoa`, `giaiMa`) nằm trong khối `/* <<PHIEU-CHUNG … PHIEU-CHUNG>> */`. Khối này có **y hệt** ở cả hai tệp, vì phần mềm cần nó để giải mã tin nhắn. Sửa khối trong `phieu-thong-tin.html`, rồi chạy `node cong-cu/kiem-tra-dong-bo.js --chep` để chép sang phần mềm và kiểm tra. Lệnh không có `--chep` chỉ kiểm tra (cả `LOAI` của phần mềm). Đổi giá trị mặc định trong `blank()` làm đổi nghĩa những tin nhắn đã gửi trước đó, vì mã chỉ chứa các mục khác mặc định; khi cần đổi thì tăng `V` và xử lý bản cũ ở `giaiMaPhieu()` của phần mềm.

Cách chuyển sang hồ sơ (hàm `toCS(x)` trong khối dùng chung):

- Không hỏi giáp ranh (người dùng thấy không cần). `giap`: phía mặt tiền ghi tên đường, ba phía còn lại tạm ghi "Nhà dân" (giống sơ đồ của phần mềm khi để trống). Không rõ hướng thì tạm để Nam và ghi chú lại.
- Tên cơ sở, tên chủ cơ sở viết hoa; tên người trong đội viết hoa chữ đầu.
- Công năng từng tầng → `congNang`; cầu thang, cửa chính, lối ra sau → `cauThang`; bếp gas, xe, chất dễ cháy → `luuY.no`; lồng sắt, xe không vào được → `luuY.khoTiepCan`.
- Phương tiện có số lượng → `pt` (tên khớp cách phần mềm đếm bình). Không khai gì thì giữ danh sách tối thiểu mặc định và ghi chú để cán bộ hướng dẫn trang bị.
- Tình huống giả định, lưu ý, nguồn nhiệt và công năng lấy theo ngành nghề (`thNganh`, `luuYNganh`, `nhietNganh`; xem mục "Tình huống, lưu ý theo ngành nghề"). Không vượt số tầng.
- Những ý không có chỗ trong hồ sơ để ở `phieuCS.ghiChu`; phần mềm hiện thành thẻ **"Thông tin cơ sở tự khai"** ở đầu thẻ "1. Thông tin cơ sở".

Danh mục loại hình (`LOAI`) của phần mềm và `LOAI` trong khối dùng chung phải khớp: sửa bên này thì sửa cả bên kia (`kiem-tra-dong-bo.js` báo nếu lệch).

## Phiếu thông tin cơ sở dạng Word (`Phieu-thong-tin-co-so.docx`)

Người dùng xin thêm một phiếu Word đơn giản (cơ sở gõ trong Word hoặc in ra điền tay rồi chụp lại). Tạo lại bằng `node cong-cu/tao-phieu-word.js`.

Phần mềm có nút **📨 Gửi phiếu cho cơ sở** trên thanh trên cùng. Nút mở hộp có hai cách:
1. Chép tin nhắn kèm đường link phiếu trên trang web (hoặc gửi bằng bảng Chia sẻ của điện thoại) để dán vào Zalo cho chủ cơ sở. Mở phần mềm từ trang web thì link lấy cùng thư mục; mở từ tệp trong máy thì dùng link cố định `https://trantan260591.github.io/Khupho/phieu-thong-tin.html` (`LINK_PHIEU`).
2. Tải phiếu Word. Tệp Word được nhúng sẵn trong phần mềm (`PHIEU_WORD`, base64, giữa `<<PHIEU-WORD` và `PHIEU-WORD>>`) nên tải được cả khi không có mạng. Sửa phiếu Word xong phải chạy `node cong-cu/kiem-tra-dong-bo.js --chep` để chép bản mới vào phần mềm. Chạy không có `--chep` thì báo lệch nếu hai bản khác nhau.

- Cùng các câu hỏi với phiếu trên trang web, viết dạng bảng hai cột: tên mục ở bên trái, cơ sở ghi vào bên phải. Câu có/không thì ghi "Có" hoặc "Không". Thêm bảng công năng từng tầng, bảng phương tiện (số lượng, để ở đâu), bảng người tham gia chữa cháy, ô ghi chú và chỗ ký.
- **Nhập thẳng tệp Word:** nút **Nhập file** (và nút "📂 Nhập phiếu Word đã điền" trong hộp Gửi phiếu) nhận tệp `.docx`. Phần mềm giải nén tệp (`moZip`, cần trình duyệt có `DecompressionStream('deflate-raw')`), đọc các bảng (`docWord`), đổi thành phiếu như bản điền trên web rồi nạp bằng `napPhieuCS`, giống phiếu gửi bằng tin nhắn.
  - Mỗi nhãn bảng hai cột có một hàm trong `WORD_MUC`; bảng tầng đọc theo `WORD_TANG`; bảng phương tiện so tên với cột thứ tư của `PHIEU.PTL`; bảng người, ô ghi chú, chỗ ký (ngày khai, tên người khai) nhận theo tiêu đề.
  - Có/không đọc bằng `coW` (ghi nội dung khác thì coi là có). Số đo lấy số đầu tiên (`soW`). Loại hình đoán từ ngành nghề (`loaiTuChu`).
  - Nội dung không hiểu hoặc dòng cơ sở tự thêm được ghi vào ghi chú phiếu ("Phiếu Word ghi thêm – …"), không bỏ mất.
  - Mã phiếu tính từ tên cơ sở và số điện thoại: nhập lại cùng phiếu thì cập nhật đúng cơ sở cũ.
  - Tệp `.doc` kiểu cũ: báo lưu lại thành `.docx`. Phiếu trống: báo chưa điền. Tệp Word khác mẫu: tạo cơ sở mới, đưa chữ vào ô "Dán nhanh" để cán bộ xem rồi bấm "Điền tự động".
  - Đổi nhãn trong `tao-phieu-word.js` thì sửa cả `WORD_MUC`/`WORD_TANG`; `kiem-tra-dong-bo.js` báo nếu lệch.
- `tao-file-nhap.js` nhận `"tepCoSo": "phieu.docx"`: đọc phiếu Word bằng đúng `docWord` của phần mềm.
- Vẫn có thể chép phiếu đã điền trong Word (Ctrl+A, Ctrl+C) rồi dán vào ô "Dán nhanh" của phần mềm. Mỗi dòng bảng thành "Tên mục:<Tab>nội dung", nên phần mềm tự điền 17 mục chính: tên, ngành nghề, địa chỉ, phường xã, tỉnh thành, năm hoạt động, chủ cơ sở, điện thoại, ngang, dài, số tầng, lửng, kết cấu, hàng hóa dễ cháy, hướng, đường, đường chính. Khi sửa tên mục phải giữ đúng điều này. Xem chú thích đầu `tao-phieu-word.js`: các chữ ALIAS bắt nhầm, không dùng dấu hai chấm trong lời dặn.
- Người dùng gửi Claude phiếu Word đã điền: chép vào thư mục riêng, ghi `"tepCoSo": "<tệp>.docx"` trong phiếu cho `tao-file-nhap.js`, thêm ảnh, sơ đồ như thường; đọc thử bằng `pandoc -t plain` để soát. Ảnh phiếu điền tay thì đọc bằng mắt rồi viết phiếu. Dữ liệu thật để trong thư mục tạm, không đưa vào kho mã.

## Tô màu chỗ còn trống trước khi in (`phuong-an-pccc.html`)

- Tab "Xem, in & tải hồ sơ": mọi chỗ chấm "……" trên trang được bọc `<mark class="trong">` và tô vàng (chỉ trên màn hình: khi in, `@media print` bỏ màu; khi tải Word, nút Word tạm bỏ lớp `toMau` của `#doc` nên màu nền trong suốt). Ô "Kiểm tra trước khi in" đếm số chỗ tô vàng, liệt kê các mục còn để trống thành nút bấm; bấm nút hoặc bấm thẳng chỗ tô vàng thì sang tab 1, tới đúng ô cần điền.
- Tab "Thông tin cơ sở": thanh `#trongBar` báo số ô còn để trống, các ô đó tô vàng (`.canDien`); nút "Đến mục còn trống" nhảy lần lượt qua các ô. Điền xong ô nào ô đó hết vàng; rời ô thì dò lại.
- Cách biết chỗ chấm nào của mục nào (`timTrong`): dựng lại văn bản trên bản sao hồ sơ bọc `Proxy`, nhớ mục trống vừa đọc; `v()`/`V()` (khi mặc định có "…" hoặc giá trị chỉ là dấu chấm) và `chamMuc('mục','……')` gói chỗ chấm giữa ký tự riêng U+E000…U+E001 kèm số thứ tự mục. `danhDauTrong` so chữ của bản dò với chữ trên trang; khớp thì gắn `data-k`, không khớp thì vẫn tô nhưng không gắn mục (báo `console.warn`).
- Viết thêm chỗ chấm mới trong văn bản: dùng `v(giá_trị,'……')` hoặc `chamMuc('khóa.mục','……')`, không viết chỗ chấm trần (khi đó chỉ được tô, không dẫn tới ô). Đừng `.replace()` trên chuỗi trả về của `chamMuc` (ký tự riêng làm lệch bản dò): để phần chữ cố định ngoài `chamMuc`. Dòng mẫu "…" trong bảng PC01 có lớp `khongTo` để không tô.
- Hai màu: **vàng** = thiếu thông tin cơ sở (cần bổ sung); **xanh nhạt** (`mark.trong.tay`, ô `.ghiTay`) = chỗ bộ hồ sơ mẫu cũng để chấm, phiếu thông tin không hỏi, cán bộ/cơ sở ghi tay sau (số và ngày quyết định, số kế hoạch/biên bản, ngày giờ tự kiểm tra và thực tập, người tham gia thực tập, tồn tại, xe chữa cháy 1/2, số người di chuyển tài sản, vị trí CNCH). Danh sách các mục xanh nhạt nằm trong hằng `GHI_TAY`; chỗ chấm không gắn được mục cũng tính là xanh nhạt. Chỉ chỗ vàng mới tính là "còn thiếu"; không còn chỗ vàng thì ô kiểm tra và thanh `#trongBar` báo "✅ Đã đủ thông tin cơ sở".
- Điền từ phiếu (`toCS`, khối PHIEU-CHUNG): "Số người làm việc" → lực lượng huy động trong giờ (`trongGio`) và số người dự kiến thực tập (`tt.soNguoi`); không khai thì lấy số người kê tên. "Số người ngủ lại ban đêm" (khi có người ở) → ngoài giờ (`ngoaiGio`).

## Dòng "Địa danh, ngày … tháng … năm …" (`phuong-an-pccc.html`)

- `ngayKy(cs)` nối phần "ngày … tháng … năm …" và từng đoạn tên địa danh (giữa các dấu phẩy) bằng dấu cách không ngắt (U+00A0), qua `ddKy(cs)`. Nhờ vậy dòng chỉ xuống dòng sau dấu phẩy, không để "năm 2026" hay nửa tên phường rơi xuống dòng riêng. Bản Word giữ nguyên dấu cách không ngắt.
- Khối chữ ký có "Nơi nhận" (`ky()` thêm lớp `cnn`): cột ký nới rộng theo độ dài dòng ngày tháng (48–62%), cộng 5 mm lề phải. Lề này nằm trong ô khi xuất Word, vì chữ trong Word thường rộng hơn trình duyệt vài phần trăm. Đừng thay lề phải bằng `padding`: bản Word đổi `padding` thành lề trong ô nên không được thêm chỗ.

## Chỗ xuống dòng trong văn bản và bảng (`giuDong`, `prepPrint` trong `phuong-an-pccc.html`)

`renderDoc()` gọi `giuDong($('#doc'))` sau khi dựng trang, trước `prepPrint()`. Hàm này chỉ đổi dấu cách thường thành dấu cách không ngắt (U+00A0) và bọc mã văn bản trong `<span class="nw">`, không đổi chữ. Bản Word giữ U+00A0; chữ trong `span.nw` được xuất thành dấu cách không ngắt và gạch nối không ngắt (`<w:noBreakHyphen/>`).

1. Trong từng nút chữ (`GD_RE`, `GD_MA`): số đi liền đơn vị ("4 kg", "01 lần/năm"); "Điều 14", "NĐ 105/2025", "Mẫu PC04", "Phụ lục II", "năm 2026" đi liền; dấu "/" đi liền chữ trước ("Thời hạn / tần suất"); mã như "36/2025/TT-BCA", "NĐ-CP" không bị tách ở dấu "-".
2. Theo từng khối chữ (đoạn, ô bảng, dòng chữ đậm đặt riêng như tên cơ sở đầu trang), tách ở `<br>` và khối con:
   - Ô bảng ngắn (2–5 chữ) mà ô đủ rộng: cả ô liền một dòng ("Số lượng", "Ghi chú"). Bảng tự dãn cột thì được nối cả khi chưa vừa, với ô ≤ 3 chữ, ≤ 16 ký tự và cột không định sẵn độ rộng.
   - Đoạn từ 4 chữ trở lên (ô bảng từ 3 chữ): chữ cuối đi liền chữ trước để dòng cuối không lẻ một chữ. Chữ cuối dài hơn 7 ký tự chỉ được nối khi ngắn hơn 1/4 dòng hoặc dòng canh giữa (tên cơ sở dài ở đầu trang).
3. Bảng tự dãn cột: nếu tổng độ rộng tối thiểu các cột (`cotToiThieu`, cộng `CHUA_WORD` = 1 mm mỗi cột) vượt khổ chữ thì nới dần: trả các ô thường về như cũ, rồi ô tiêu đề chỉ giữ hai chữ cuối, rồi cho "TT ⏎ 36/2025/TT-BCA", rồi bỏ `span.nw`, cuối cùng trả ô tiêu đề về như cũ. Ô nào đòi rộng nhất thì nới trước.

`prepPrint()` cố định độ rộng cột theo bố cục vừa tính, và bảo đảm mỗi cột rộng hơn chữ dài nhất không ngắt được ít nhất `CHUA_WORD`, lấy bớt từ cột còn dư. Lý do: cột vừa khít thì Word cắt đôi chữ ("nă ⏎ m"), vì Word làm tròn lề ô và độ rộng cột. Khi thêm bảng mới mà một cột cần rộng cố định (như cột "Căn cứ" của bảng theo dõi các việc PCCC định kỳ), ghi `style="width:…mm"` ở ô tiêu đề.

## Ảnh cơ sở trong hồ sơ (`vuaAnh` trong `phuong-an-pccc.html`)

- Ảnh mặt tiền ở bìa (`.cover img.photo`) và ảnh ở trang "HÌNH ẢNH CƠ SỞ" (`.photos img`) hiện trọn, không cắt. CSS chỉ định khung tối đa (bìa: rộng cả khung, cao theo chỗ còn lại; trang ảnh: 1/2 khổ × 62 mm). Khi ảnh tải xong, `vuaAnh` thu ảnh vừa khung theo đúng tỉ lệ và đặt `object-fit:fill`, nên viền đen ôm sát ảnh. Bản Word lấy đúng kích thước này, không cắt ảnh.
- Ảnh chụp dọc vì thế không còn mất bảng hiệu phía trên. Nên dặn cơ sở chụp mặt tiền theo chiều ngang để ảnh trên bìa to hơn.
- Trang ảnh: ảnh thấp hơn khung được đệm đều trên dưới, để chú thích các ảnh cùng hàng thẳng nhau. Số ảnh lẻ thì ảnh cuối nằm giữa trang (`.photos figure:last-child:nth-child(odd)`).
