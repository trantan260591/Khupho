/* Đọc ảnh, PDF, Word, chữ dán vào. Mọi thứ chạy trên máy: bộ đọc nằm sẵn trong tệp này (các thẻ tv-…), chỉ mở ra khi bấm quét. */
(function (goc) {
'use strict';
const N = NK, B = BOC;
const tho = async ten => { const t = document.getElementById('tv-' + ten); if (!t) throw new Error('Bản phần mềm này không kèm bộ đọc ảnh'); return N.qua(N.tuB64(t.textContent.trim()), new DecompressionStream('gzip')); };
const chu = async ten => new TextDecoder().decode(await tho(ten));
/* Máy quá cũ không chạy được bộ đọc chữ (cần SIMD: Chrome từ 91, Safari từ 16.4) */
const coSIMD = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } };

let may = null, dem = 0, cho = new Map(), daGui = {}, hen = 0;
function dong() { clearTimeout(hen); if (may) may.w.terminate(); may = null; daGui = {}; for (const c of cho.values()) c.hong(new Error('Đã dừng đọc')); cho.clear(); }
async function moMay() {
  if (!may) { const u = URL.createObjectURL(new Blob([(await Promise.all(['zxing-js', 'chu-js', 'may-js'].map(chu))).join('\n')], { type: 'text/javascript' })), w = new Worker(u); may = { w, u };
    w.onmessage = e => { const d = e.data, c = cho.get(d.id); if (!c) return; if ('tien' in d) return c.tien?.(d.tien); cho.delete(d.id); d.loi ? c.hong(new Error(d.loi)) : c.ok(d.kq); };
    w.onerror = () => { const l = new Error('Bộ đọc ảnh bị dừng giữa chừng, bạn thử lại'); for (const c of cho.values()) c.hong(l); cho.clear(); may = null; daGui = {}; }; setTimeout(() => URL.revokeObjectURL(u), 20000); }
  return may.w;
}
async function goi(viec, anh, tien) {
  clearTimeout(hen); const thuVien = {}, can = viec === 'qr' ? ['zxing'] : ['core', 'vie']; const w = await moMay(); for (const k of can) if (!daGui[k]) thuVien[k] = await tho(k); if (may?.w !== w) throw new Error('Đã dừng đọc');
  const id = ++dem; for (const k in thuVien) daGui[k] = 1; const p = new Promise((ok, hong) => cho.set(id, { ok, hong, tien })); w.postMessage({ id, viec, anh: { data: anh.data, width: anh.width, height: anh.height }, thuVien: Object.keys(thuVien).length ? thuVien : null }, [anh.data.buffer, ...Object.values(thuVien).map(x => x.buffer)]);
  try { return await p; } finally { clearTimeout(hen); hen = setTimeout(() => { if (!cho.size) dong(); }, 120000); } // không dùng 2 phút thì trả lại bộ nhớ
}

/* ── Ảnh ── */
const nap = b => new Promise((ok, hong) => { const u = URL.createObjectURL(b), a = new Image(); a.onload = () => { URL.revokeObjectURL(u); ok(a); }; a.onerror = () => { URL.revokeObjectURL(u); hong(new Error('Không mở được ảnh này. Ảnh kiểu HEIC của iPhone thì chụp màn hình lại rồi chọn ảnh chụp màn hình')); }; a.src = u; });
function ve(a, max, xoay) { const W = a.naturalWidth || a.width, H = a.naturalHeight || a.height, k = Math.min(1, max / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), g = Math.max(1, Math.round(H * k)), c = document.createElement('canvas'), ng = xoay % 180; c.width = ng ? g : w; c.height = ng ? w : g; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(xoay * Math.PI / 180); x.drawImage(a, -w / 2, -g / 2, w, g); return c; }
const diem = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
async function docMa(c) { // thử vài cỡ: mã nhỏ cần ảnh to, mã mờ cần ảnh nhỏ
  const m = Math.max(c.width, c.height), thay = new Set(); for (const s of [...new Set([Math.min(m, 1800), m, Math.min(m, 1100)])]) { for (const t of await goi('qr', diem(s === m ? c : ve(c, s, 0)))) thay.add(t); if ([...thay].some(B.docQR)) break; } return [...thay];
}
const ghep = dong => dong.map(d => d.tu.map(t => t[0]).join(' ')).join('\n');
async function docChuAnh(c, tien) {
  if (!coSIMD()) throw new Error('Máy này đời cũ, chưa đọc được chữ trong ảnh. Bạn vẫn quét được mã QR và dán được chữ');
  const k = await goi('chu', diem(ve(c, 2400, 0)), tien), yeu = new Set(); for (const d of k.dong) for (const [t, v] of d.tu) if (v < 78) for (const x of t.split(/[\s,.;:/-]+/)) if (/[\p{L}\p{N}]{2}/u.test(x)) yeu.add(N.khongDau(x));
  return { chu: ghep(k.dong), yeu, tin: k.tin, n: k.n, quay: (-Math.round(k.goc / 90) * 90 + (k.lat ? 180 : 0) + 720) % 360 };
}
const anhLuu = c => { const d = ve(c, 1300, 0), x = d.getContext('2d'), a = x.getImageData(0, 0, d.width, d.height), p = a.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]; x.putImageData(a, 0, 0); return d.toDataURL('image/jpeg', .55); }; // ảnh đính kèm: đen trắng, gọn

/* Một trang: {anh: canvas gốc, xem: ảnh nhỏ, qr:[], chu, yeu, tin} */
async function docTrang(c, tien, boQR) {
  const t = { anh: c, xem: ve(c, 420, 0).toDataURL('image/jpeg', .6), qr: [], chu: '', yeu: new Set() }; if (!boQR) { t.qr = await docMa(c); if (t.qr.some(B.docQR)) return t; } // có mã căn cước thì không cần đọc chữ
  return docThem(t, tien);
}

/* ── PDF: bản gõ máy thì lấy thẳng chữ, bản chụp thì vẽ ra ảnh rồi đọc ── */
let pdf = null;
async function moPDF() {
  if (pdf) return pdf; const s = document.createElement('script'); s.textContent = await chu('pdf-js'); document.head.append(s); s.remove(); const L = goc.pdfjsLib, u = URL.createObjectURL(new Blob([await tho('pdf-may')], { type: 'text/javascript' })); L.GlobalWorkerOptions.workerPort = new Worker(u); setTimeout(() => URL.revokeObjectURL(u), 20000); return pdf = L;
}
const chuViet = t => { const a = (t.match(/\p{L}/gu) || []).length; return a > 60 && /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i.test(t) && !/[\ue000-\uf8ff]/.test(t); };
async function docPDF(u, tien) {
  const L = await moPDF(), v = L.getDocument({ data: u, isEvalSupported: false, useSystemFonts: true, disableFontFace: false }); let d; try { d = await v.promise; } catch (e) { throw new Error(e?.name === 'PasswordException' ? 'File PDF này có mật khẩu, hãy mở bằng phần mềm khác rồi chụp màn hình' : 'Không mở được file PDF này'); }
  const ra = [], n = Math.min(d.numPages, 8); for (let i = 1; i <= n; i++) {
    const p = await d.getPage(i), k = p.getViewport({ scale: 1 }), v2 = p.getViewport({ scale: Math.min(4, 2300 / Math.max(k.width, k.height)) }), c = document.createElement('canvas'); c.width = v2.width; c.height = v2.height; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: v2 }).promise;
    let t = '', y = null; for (const m of (await p.getTextContent()).items) { if (m.str === undefined) continue; const h = m.transform[5]; if (y !== null && Math.abs(h - y) > 3 && !t.endsWith('\n')) t += '\n'; t += m.str + (m.hasEOL ? '\n' : ''); if (m.str.trim()) y = h; }
    ra.push(chuViet(t.normalize('NFC')) ? { anh: c, xem: ve(c, 420, 0).toDataURL('image/jpeg', .6), qr: await docMa(c), chu: t.normalize('NFC'), yeu: new Set(), go: 1 } : await docTrang(c, q => tien?.(q, i, n))); tien?.(100, i, n);
  }
  const con = d.numPages - n; v.destroy(); return { trang: ra, con };
}

/* ── Word .docx: lấy chữ trong document.xml ── */
async function docWord(u) {
  let z; try { z = await goc.XL.giaiNen(u, t => t === 'word/document.xml'); } catch (e) { throw new Error('Không mở được file Word này. File .doc đời cũ thì lưu lại thành .docx'); } const x = z['word/document.xml']; if (!x) throw new Error('File này không phải Word .docx');
  const s = new TextDecoder().decode(x).replace(/<w:tab\/>/g, ' ').replace(/<w:br[^>]*>|<\/w:p>/g, '\n').replace(/<w:instrText[^>]*>[^<]*<\/w:instrText>/g, '').replace(/<[^>]+>/g, ''); const o = document.createElement('textarea'); o.innerHTML = s; return o.value.normalize('NFC').replace(/\n{3,}/g, '\n\n').trim();
}

/* Nhận một tệp bất kỳ, trả về danh sách trang */
async function docTep(f, tien) {
  const ten = (f.name || '').toLowerCase(); if (f.size > 40e6) throw new Error('File quá lớn (trên 40 MB)');
  if (/\.pdf$/.test(ten) || f.type === 'application/pdf') { const r = await docPDF(new Uint8Array(await f.arrayBuffer()), tien); return r.trang; }
  if (/\.docx$/.test(ten)) return [docDan(await docWord(new Uint8Array(await f.arrayBuffer())))]; if (/\.doc$/.test(ten)) throw new Error('File .doc đời cũ: mở bằng Word rồi lưu lại thành .docx hoặc PDF');
  if (/\.txt$/.test(ten) || f.type === 'text/plain') return [docDan((await f.text()).normalize('NFC'))];
  if (f.type && !f.type.startsWith('image/')) throw new Error('Chỉ đọc được ảnh, PDF, Word .docx và file chữ .txt'); return [await docTrang(ve(await nap(f), 3200, 0), tien)];
}
const xoayTrang = (t, tien) => docTrang(ve(t.anh, 3200, 90), tien);
/* Đọc xong thì biết ảnh nằm ngang hay ngược, xoay luôn cho đứng để xem và đính kèm */
async function docThem(t, tien) { Object.assign(t, await docChuAnh(t.anh, tien)); if (t.quay && t.n > 5) { t.anh = ve(t.anh, 3200, t.quay); t.xem = ve(t.anh, 420, 0).toDataURL('image/jpeg', .6); } return t; }

/* ── Gom các trang thành từng người. Mặt sau thẻ gộp vào mặt trước, nhiều thẻ thì ra nhiều người ── */
function gom(trang, dan) {
  const ng = []; let xm = null, giay = []; const cung = (a, b) => (a.cc && b.cc ? a.cc === b.cc : a.ten && b.ten ? N.khongDau(a.ten) === N.khongDau(b.ten) && (!a.ns || !b.ns || a.ns === b.ns) : false);
  const them = (o, q) => { const c = ng.find(x => cung(x.ng, o.ng)) || (!o.ng.ten && !o.ng.cc && ng[ng.length - 1]); if (!c) { ng.push(o); return o; } const [m, y] = q && !c.qr ? [o, c] : [c, o]; const r = { ...y.ng }; for (const k in m.ng) if (m.ng[k]) r[k] = m.ng[k]; c.ngo = [...new Set([...m.ngo, ...y.ngo.filter(k => !m.ng[k])])]; c.ng = r; c.qr = c.qr || q; c.loi = m.loi || ''; return c; };
  for (const t of trang) for (const s of t.qr) { const r = B.docQR(s); if (r) them({ ng: r, ngo: r.cha ? ['cha', 'me'] : [], qr: 1, loai: 'cancuoc', loi: '' }, 1); }
  for (const t of trang) { if (!t.chu) continue; const loai = B.loaiGiay(t.chu); if (loai === 'cancuoc') { const r = B.docChu(t.chu, t.yeu); if (Object.keys(r.ng).length) them({ ng: r.ng, ngo: r.ngo, loai, loi: r.loi }); } else giay.push(t); }
  if (giay.length) { // các trang giấy tờ, công văn: đọc nối nhau như một văn bản
    const r = B.docChu(giay.map(t => t.chu).join('\n'), new Set(giay.flatMap(t => [...t.yeu]))); xm = r.xm; if (r.ng.ten || r.ng.cc) { const o = them({ ng: r.ng, ngo: r.ngo, loai: r.loai, loi: r.loi }); if (!ng.some(x => x.qr)) o.loai = r.loai; } return { ng, xm, loai: r.loai, go: giay.every(t => t.go) };
  }
  return { ng, xm, loai: ng.length ? 'cancuoc' : '', go: false };
}
function docDan(chu) { const qr = []; const con = chu.split('\n').filter(d => !B.docQR(d.trim()) || !qr.push(d.trim())).join('\n'); return { chu: con.trim(), qr, yeu: new Set(), go: 1 }; }

goc.QUET = { docTep, docTrang, docMa, docKhung: c => goi('qr', diem(c)), docThem, xoayTrang, gom, docDan, anhLuu, ve, dong, coSIMD };
})(globalThis);
