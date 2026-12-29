# Ứng dụng Bé tập nói tiếng Anh

Đường link: https://trantan260591.github.io/Khupho/be-hoc/ (chạy từ nhánh `main`, thư mục `be-hoc/`). Ứng dụng này độc lập với phần mềm Hồ sơ PCCC, không dùng chung tệp nào.

## Các tệp

- `be-hoc/index.html`: toàn bộ ứng dụng (phông, hình, 672 đoạn tiếng, 10 bài hát, mã). Sửa giao diện ngay trong tệp này.
- `be-hoc/sw.js`: giữ sẵn ứng dụng trên máy để học khi mất mạng. Mở bản đã lưu trước, tải bản mới ngầm, nên bản mới hiện ra ở **lần mở thứ hai**.
- `be-hoc/app.webmanifest`, `be-hoc/icon-*.png`: để cài ra màn hình chính.
- `cong-cu/be-hoc/loi-doc.json`: lời của mọi đoạn tiếng.
- `cong-cu/be-hoc/tao-giong.py`: thu giọng và gắn vào trang.
- `cong-cu/be-hoc/bai-hat.json`: lời, nốt, hợp âm và nghĩa của 10 bài hát. `hat.py` hát và phối nhạc, ghi giờ của từng chữ vào `gio-hat.json`.

## Thêm hoặc sửa một từ

1. Trong `be-hoc/index.html`, thêm từ vào `CHU_DE`: `[từ, nghĩa, hình, câu ngắn, dịch câu, câu hỏi]`. Hình mới thì thêm vào `HINH` (bộ Fluent Emoji kiểu flat).
2. Trong `loi-doc.json`, thêm các khóa `w: s: p: q:` (tiếng Anh) và `n: f: vp: h:` (tiếng Việt) của từ đó. Sửa lời một đoạn cũ thì cũng sửa ở đây.
3. `python tao-giong.py lay ../../be-hoc/index.html mp3`, bỏ tệp mp3 của đoạn cần thu lại, rồi `thu`, rồi `gan`.
4. Nghe lại các đoạn mới. Chữ có thanh hỏi hoặc tận cùng bằng t, ch (quyển sách, giỏi, mặt) giọng máy đọc dễ lẫn: đổi lời khác hoặc đổi `VIET` rồi thu lại. `s:duck` và `s:no` đọc ở tốc độ .68 mới rõ.

## Màn học từ

- Màn này không dùng micro (người dùng yêu cầu bỏ). Nút đỏ “Nghe lại” (`ngheLai()`): đọc từ, im một lúc theo độ dài của từ cho bé nói theo, rồi đọc lại. Ba lần đầu có câu “Bé nói theo nhé!”.
- Mỗi từ được sao, một cà rốt và lời khen một lần trong ngày; các lần nghe sau không có lời khen chen vào.
- Học xong một chủ đề thì tự chuyển sang trò không cần micro (`troSau()`). Micro chỉ còn dùng ở trò Trốn tìm và Nuôi mèo.

## Trò Nuôi mèo

- Mèo là hình tự vẽ bằng mã (`MEO(màu lông, cỡ)` và bảng `LONG`), không dùng hình hay tên của nhân vật có bản quyền như mèo Tom.
- Bốn nhu cầu `an, sach, khoe, vui` giảm dần theo giờ thật nhưng dừng ở mức thấp, mèo không ốm và không bỏ đi. Điểm `lon` qua các mốc `MOC` thì mèo lớn thêm một cỡ. Mỗi màu lông được nhớ riêng trong `nho.meo.ds`.
- Bé không phải bấm nút micro: `moTai()` mở micro một lần ngay trong cú chạm vào trò mèo rồi giữ tới lúc rời trò (`dongTai()`, gọi khi đổi màn hoặc ẩn ứng dụng). iPhone chỉ dễ dàng cho mở micro lúc vừa chạm và hay hỏi lại nếu tắt đi mở lại, nên đừng xin micro sau khi mèo đã nói xong. Máy ngắt micro giữa chừng thì chạm chỗ nào trong trò cũng nối lại.
- Vào phòng nói chuyện mèo nghe ngay, bé im 5 giây mèo mới gợi chuyện, rồi thưa dần.
- Mèo nhại giọng: `ngheBe()` thu tới khi bé ngừng 0,65 giây (tối đa 18 giây), tự đo tiếng nền để bỏ qua quạt; `doiGiong()` nâng cao giọng mà giữ nhịp hát, `baoGiong()` cho miệng há theo. Lúc mèo nói thì bỏ qua tiếng thu được (biến `diec` và `x.nhan`), nên mèo không tự nhại mình. Không bật lọc vọng vì điện thoại sẽ vặn nhỏ loa. Bản thu chỉ nằm trong bộ nhớ và bỏ đi ngay sau khi phát.
- Câu mèo nói dùng khóa `c:` (tiếng Anh, thu xong được nâng giọng theo `MEO` trong `tao-giong.py`) và `cv:` (lời giải thích tiếng Việt).

## Mục Hát

- Mười bài đều là đồng dao cổ hoặc bài đã hết bản quyền (Twinkle, ABC, Row, Old MacDonald, Mary, Are you sleeping, Itsy Bitsy Spider, Rain, London Bridge, Happy Birthday). Tiếng hát và nhạc đệm tự tạo, không dùng bản thu nào của người khác. Đừng thêm bài còn bản quyền như Baby Shark, If You're Happy hay nhạc phim.
- Thêm hoặc sửa bài: sửa `bai-hat.json`. Mỗi dòng có `chu` (dấu `-` tách âm tiết, `|` tách mà không hiện), `am` (phiên âm, số âm tiết phải khớp `chu`), `not` (nốt và số phách, `G4:2` là hai phách), `hinh`, `vi`, và `v` là tên đoạn tiếng `bv:` đọc nghĩa trong `loi-doc.json`. Nốt phải chắc chắn đúng, không nhớ rõ thì bỏ bài đó.
- Tạo tiếng: `python hat.py <thư mục mô hình> mp3 [bài]`, rồi `python tao-giong.py gan mp3 ../../be-hoc/index.html`.
- Máy hát được nhờ sửa mô hình Kokoro để đặt thẳng độ dài, cao độ và độ mạnh của từng âm. Hát thấp hơn 3 nửa cung rồi nâng cả giọng lên (`NANG`) thì nốt cao không rè. `kieu` của từng dòng là cặp số cho máy nghe ra lời rõ nhất, đã thử sáu cặp cho mỗi dòng.
- Trong trang: `hatTu()` phát và tua, `theoLoi()` tô chữ và cho nhân vật nhún theo `nhip`, `nghiaDong()` dừng đọc nghĩa rồi hát lại từ đầu câu. Hát xong được một cà rốt; hết giờ chơi thì hát nốt bài rồi mới nghỉ.

## Mô hình giọng đọc

- Tiếng Anh: Kokoro-82M, giọng `af_heart`, giấy phép Apache 2.0 (gói npm `kokoro-q8-shards`, tệp giọng trong `kokoro-js`; phiên âm từ `misaki` trên PyPI).
- Tiếng Việt: Supertonic 3, giọng nữ số 3, mô hình theo giấy phép OpenRAIL-M (gói npm `@3sln/donki-lle-voice-multi`, `-2`, `-3`), chạy bằng `sherpa-onnx`.

## Trước khi đưa bản mới lên

Thử trên điện thoại khổ dọc và ngang: mở một chủ đề, bấm “Nghe lại”, chơi đủ năm trò, để mèo nhại một câu nói và một câu hát, hát hết một bài và chạm nghe nghĩa giữa bài, mở quà, rồi tắt mạng và mở lại. Đổi danh sách `TEP` trong `sw.js` thì tăng số trong `KHO`.
