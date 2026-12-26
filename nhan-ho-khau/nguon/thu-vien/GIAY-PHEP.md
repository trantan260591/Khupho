# Thư viện của bên khác dùng trong phần quét giấy tờ

Tất cả là phần mềm mã nguồn mở, lấy nguyên bản từ kho npm, không sửa. Được nhúng dạng nén vào `index.html`.

| Tệp | Nguồn | Giấy phép | Dùng để |
|---|---|---|---|
| `tesseract-core-simd-lstm.js`, `.wasm` | tesseract.js-core 6.1.2 (Tesseract OCR, naptha) | Apache-2.0 | Đọc chữ trong ảnh |
| `vie.traineddata.gz` | @tesseract.js-data/vie 1.0.0, bản 4.0.0_best_int (dữ liệu tiếng Việt của Tesseract) | Gói npm: MIT; dữ liệu gốc: Apache-2.0 | Dữ liệu nhận dạng chữ Việt |
| `zxing-reader.js`, `zxing_reader.wasm` | zxing-wasm 3.1.9 (zxing-cpp) | MIT; zxing-cpp: Apache-2.0 | Đọc mã QR |
| `pdf.min.js`, `pdf.worker.min.js` | pdfjs-dist 3.11.174 (Mozilla PDF.js, bản legacy) | Apache-2.0 | Mở file PDF |

- Giấy phép Apache-2.0: https://www.apache.org/licenses/LICENSE-2.0
- zxing-wasm: toàn văn giấy phép MIT ở `zxing-wasm-LICENSE.txt`.
- PDF.js 3.11.174 có lỗ hổng CVE-2024-4367 khi cho phép chạy `eval`. Phần mềm này luôn mở PDF với `isEvalSupported: false`, và chính sách bảo mật của trang (CSP) cũng chặn `eval`. Không bỏ hai chỗ chặn này.
