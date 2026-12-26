/* Phần chạy trong luồng phụ (Worker): đọc mã QR và đọc chữ trên ảnh, hoàn toàn trên máy, không dùng mạng.
   Nhận ảnh dạng điểm ảnh RGBA, tự cân sáng, tự xoay thẳng, rồi đưa cho bộ đọc chữ. */
(function (goc) {
'use strict';
const xam = (d, w, h) => { const n = w * h, o = new Uint8ClampedArray(n); for (let i = 0, k = 0; i < n; i++, k += 4) o[i] = .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; return o; };
/* Chia cho độ sáng trung bình quanh từng điểm: mất bóng đổ, mất nền tối, chữ còn lại rõ như nhau */
function canSang(g, w, h, r) {
  const W = w + 1, S = new Float64Array(W * (h + 1)), o = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + s; } }
  for (let y = 0; y < h; y++) { const c = Math.max(0, y - r) * W, d = Math.min(h, y + r + 1) * W, H = (d - c) / W; for (let x = 0; x < w; x++) { const a = Math.max(0, x - r), b = Math.min(w, x + r + 1); o[y * w + x] = g[y * w + x] * 215 * (b - a) * H / (S[d + b] - S[c + b] - S[d + a] + S[c + a] + 1); } }
  return o;
}
function thuNho(g, w, h, max) {
  const k = Math.max(1, Math.max(w, h) / max), a = Math.floor(w / k), b = Math.floor(h / k), o = new Uint8ClampedArray(a * b);
  for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { let s = 0, n = 0; const y1 = Math.min(h, Math.ceil((y + 1) * k)), x1 = Math.min(w, Math.ceil((x + 1) * k)); for (let v = Math.floor(y * k); v < y1; v++) for (let u = Math.floor(x * k); u < x1; u++) { s += g[v * w + u]; n++; } o[y * a + x] = s / n; }
  return { g: o, w: a, h: b };
}
/* Tìm góc nghiêng: xoay thử, góc nào các dòng chữ tách nhau rõ nhất là góc đúng.
   Trả về các góc nên thử (độ), góc hợp lý nhất đứng trước. Ảnh ít chữ thì mép bàn, mép giấy dễ gây nhầm hướng nên phải thử cả hai */
function timGoc(g, w, h) {
  const n = thuNho(g, w, h, 1000), m = canSang(n.g, n.w, n.h, 14), X = [], Y = [];
  for (let y = 3; y < n.h - 3; y++) for (let x = 3; x < n.w - 3; x++) if (m[y * n.w + x] < 150) { X.push(x - n.w / 2); Y.push(y - n.h / 2); }
  if (X.length < 200) return [0]; const L = Math.ceil(Math.hypot(n.w, n.h)) + 4, buoc = Math.max(1, Math.floor(X.length / 60000));
  const diem = d => { const a = d * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), b = new Float64Array(L); for (let i = 0; i < X.length; i += buoc) b[Math.round(Y[i] * c - X[i] * s + L / 2)]++; let t = 0; for (let i = 1; i < L; i++) t += (b[i] - b[i - 1]) ** 2; return t; };
  const tim = t => { let tot = t, cao = diem(t) * 1.02; for (let d = -25; d <= 25; d++) { const v = diem(t + d); if (v > cao) { cao = v; tot = t + d; } } const tam = tot; for (let d = -.8; d <= .81; d += .2) { const v = diem(tam + d); if (v > cao) { cao = v; tot = tam + d; } } return [tot, cao]; };
  const a = tim(0), b = tim(90), k = b[1] / a[1]; return k < .9 ? [a[0]] : k > 1.8 ? [b[0]] : k < 1.3 ? [a[0], b[0]] : [b[0], a[0]];
}
function xoay(g, w, h, do_) {
  if (Math.abs(do_) < .15) return { g, w, h }; const a = do_ * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), W = Math.ceil(Math.abs(w * c) + Math.abs(h * s)), H = Math.ceil(Math.abs(w * s) + Math.abs(h * c)), o = new Uint8ClampedArray(W * H).fill(215);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - W / 2, Y = y - H / 2, u = X * c - Y * s + w / 2, v = X * s + Y * c + h / 2, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) continue; const p = u - i, q = v - j, k = j * w + i; o[y * W + x] = (g[k] * (1 - p) + g[k + 1] * p) * (1 - q) + (g[k + w] * (1 - p) + g[k + w + 1] * p) * q; }
  return { g: o, w: W, h: H };
}
const pgm = a => { const t = new TextEncoder().encode(`P5\n${a.w} ${a.h}\n255\n`), u = new Uint8Array(t.length + a.g.length); u.set(t); u.set(a.g, t.length); return u; };

let api = null, M = null, tienDo = () => {};
async function moOCR(tv) {
  if (api) return; M = await goc.TesseractCore({ wasmBinary: tv.core, TesseractProgress: p => tienDo(p), print() {}, printErr() {} });
  M.FS.writeFile('vie.traineddata', tv.vie); api = new M.TessBaseAPI(); if (api.Init(null, 'vie', 1)) throw new Error('Không mở được bộ đọc chữ');
  api.SetVariable('user_defined_dpi', '300'); api.SetVariable('debug_file', '/dev/null');
}
/* Đọc một ảnh đã thẳng: trả về các dòng chữ và độ chắc chắn của từng từ */
function doc(a) {
  M.FS.writeFile('/input', pgm(a)); api.SetPageSegMode(3); api.SetImageFile(1, 0); api.Recognize(null); const t = api.GetTSVText(0) || '', dong = []; let khoa = '';
  for (const l of t.split('\n')) { const c = l.split('\t'); if (c[0] !== '5' || !c[11]?.trim()) continue; const k = c.slice(1, 5).join('.'); if (k !== khoa) { dong.push({ x: +c[6], y: +c[7], d: +c[7] + +c[9], tu: [] }); khoa = k; } dong[dong.length - 1].tu.push([c[11].trim(), Math.round(+c[10])]); }
  let s = 0, n = 0; for (const d of dong) for (const [u, v] of d.tu) if (/[\p{L}\p{N}]{2}/u.test(u)) { s += v; n++; }
  return { dong, tin: n ? s / n : 0, n };
}
function docChu(anh) {
  let g = xam(anh.data, anh.width, anh.height), w = anh.width, h = anh.height; const cac = timGoc(g, w, h); g = canSang(g, w, h, Math.round(Math.max(w, h) / 60));
  const diem = k => k.n * Math.max(0, k.tin - 35) * Math.sqrt(k.n / (k.dong.length || 1)); let kq = null; // dòng bị cắt vụn là dấu hiệu sai hướng
  for (const t of cac) { const a = xoay(g, w, h, t); let k = doc(a); // ảnh lộn ngược thì đọc ra toàn chữ rác: thử lật lại
    if (k.n < 6 || k.tin < 66 || Math.abs(t) > 45) { const b = doc({ g: Uint8ClampedArray.from(a.g).reverse(), w: a.w, h: a.h }); if (diem(b) > diem(k)) { k = b; k.lat = 1; } } k.goc = t; if (!kq || diem(k) > diem(kq)) kq = k; }
  return kq;
}
let zx = false;
async function docQR(anh, tv) {
  if (!zx) { goc.ZXingWASM.prepareZXingModule({ overrides: { wasmBinary: tv.zxing } }); zx = true; }
  const r = await goc.ZXingWASM.readBarcodes(new ImageData(anh.data, anh.width, anh.height), { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 4 });
  return r.filter(x => x.isValid).map(x => { let t = x.text; try { const u = new TextDecoder('utf-8', { fatal: true }).decode(x.bytes); if (u) t = u; } catch (e) {} return t; });
}
if (typeof module !== 'undefined' && module.exports) { module.exports = { xam, canSang, timGoc, xoay }; return; }
let tv = null, hang = Promise.resolve();
goc.onmessage = e => { hang = hang.then(async () => {
  const { id, viec, anh, thuVien } = e.data; tienDo = p => goc.postMessage({ id, tien: p });
  try { let kq; if (thuVien) tv = { ...tv, ...thuVien }; if (viec === 'qr') kq = await docQR(anh, tv); else if (viec === 'chu') { await moOCR(tv); kq = docChu(anh); } goc.postMessage({ id, kq }); }
  catch (x) { goc.postMessage({ id, loi: x.message || String(x) }); }
}); };
})(typeof self !== 'undefined' ? self : globalThis);
