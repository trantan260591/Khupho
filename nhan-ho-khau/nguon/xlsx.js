/* Đọc và ghi tệp Excel (.xlsx) không cần thư viện ngoài. */
(function (goc) {
'use strict';
const N = goc.NK || require('./loi.js');
const { boMa, maHoa, cotSo, cotChu, qua } = N;
const giaiMa = u => new TextDecoder().decode(u), ma = s => new TextEncoder().encode(s);

/* ── Zip ── */
const BANG_CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
function crc(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = BANG_CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function giaiNen(u, chon) {
  const d = new DataView(u.buffer, u.byteOffset, u.byteLength); let i = u.length - 22;
  while (i >= 0 && d.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error('Tệp này không phải Excel .xlsx');
  const n = d.getUint16(i + 10, true); let p = d.getUint32(i + 16, true); const kq = {};
  for (let k = 0; k < n; k++) {
    if (d.getUint32(p, true) !== 0x02014b50) break;
    const kieu = d.getUint16(p + 10, true), nho = d.getUint32(p + 20, true), lt = d.getUint16(p + 28, true), le = d.getUint16(p + 30, true), lc = d.getUint16(p + 32, true), o = d.getUint32(p + 42, true);
    const ten = giaiMa(u.subarray(p + 46, p + 46 + lt)); p += 46 + lt + le + lc;
    if (chon && !chon(ten)) continue;
    const dau = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true), b = u.subarray(dau, dau + nho);
    kq[ten] = kieu === 0 ? b : await qua(b, new DecompressionStream('deflate-raw'));
  }
  return kq;
}
async function nenZip(tep) {
  const ds = [], tt = []; let vt = 0;
  for (const ten in tep) {
    const g = typeof tep[ten] === 'string' ? ma(tep[ten]) : tep[ten], b = await qua(g, new CompressionStream('deflate-raw')), t = ma(ten), c = crc(g);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(8, 8, true); h.setUint16(12, 0x5A21, true); h.setUint32(14, c, true); h.setUint32(18, b.length, true); h.setUint32(22, g.length, true); h.setUint16(26, t.length, true);
    const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true); e.setUint16(10, 8, true); e.setUint16(14, 0x5A21, true); e.setUint32(16, c, true); e.setUint32(20, b.length, true); e.setUint32(24, g.length, true); e.setUint16(28, t.length, true); e.setUint32(42, vt, true);
    ds.push(new Uint8Array(h.buffer), t, b); tt.push(new Uint8Array(e.buffer), t); vt += 30 + t.length + b.length;
  }
  const dai = tt.reduce((s, x) => s + x.length, 0), k = new DataView(new ArrayBuffer(22)), n = Object.keys(tep).length;
  k.setUint32(0, 0x06054b50, true); k.setUint16(8, n, true); k.setUint16(10, n, true); k.setUint32(12, dai, true); k.setUint32(16, vt, true);
  const a = [...ds, ...tt, new Uint8Array(k.buffer)], u = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0;
  for (const x of a) { u.set(x, i); i += x.length; } return u;
}

/* ── Đọc: trả về [{ten, an, hang:[[...]]}] ; hang[r][c] tính từ 0 ── */
async function docExcel(u) {
  const t = await giaiNen(u, n => /^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(n));
  if (!t['xl/workbook.xml']) throw new Error('Tệp này không phải Excel .xlsx');
  const chu = [];
  if (t['xl/sharedStrings.xml']) for (const m of giaiMa(t['xl/sharedStrings.xml']).matchAll(/<si>(.*?)<\/si>|<si\/>/gs)) chu.push(m[1] ? boMa([...m[1].replace(/<rPh.*?<\/rPh>/gs, '').matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(x => x[1]).join('')) : '');
  const rel = {}; for (const m of giaiMa(t['xl/_rels/workbook.xml.rels']).matchAll(/<Relationship\s[^>]*>/g)) rel[m[0].match(/Id="([^"]+)"/)[1]] = m[0].match(/Target="([^"]+)"/)[1].replace(/^\/?(xl\/)?/, 'xl/');
  const kq = [];
  for (const m of giaiMa(t['xl/workbook.xml']).matchAll(/<sheet\s[^>]*>/g)) {
    const ten = boMa(m[0].match(/name="([^"]*)"/)[1]), id = m[0].match(/r:id="([^"]+)"/)?.[1], x = t[rel[id]]; if (!x) continue;
    kq.push({ ten, an: /state="(hidden|veryHidden)"/.test(m[0]), hang: docTrang(giaiMa(x), chu) });
  }
  return kq;
}
function docTrang(x, chu) {
  const hang = [];
  for (const r of x.matchAll(/<row\s([^>]*)>(.*?)<\/row>/gs)) {
    const n = +(r[1].match(/r="(\d+)"/)?.[1] || hang.length + 1), o = [];
    for (const c of r[2].matchAll(/<c\s([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      if (!c[2]) continue;
      const ref = c[1].match(/r="([A-Z]+)\d+"/), i = ref ? cotSo(ref[1]) - 1 : o.length, kieu = c[1].match(/t="(\w+)"/)?.[1], v = c[2].match(/<v>([^<]*)<\/v>/)?.[1];
      let g;
      if (kieu === 's') g = chu[+v]; else if (kieu === 'inlineStr') g = boMa([...c[2].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(y => y[1]).join('')); else if (kieu === 'str') g = boMa(v || ''); else if (kieu === 'e') g = ''; else if (v !== undefined) g = +v;
      if (g !== undefined && g !== '') o[i] = g;
    }
    hang[n - 1] = o;
  }
  for (let i = 0; i < hang.length; i++) if (!hang[i]) hang[i] = [];
  return hang;
}

/* ── Ghi danh sách: trang = [{ten, tieuDe:[dòng], cot:[{ten, rong, kieu}], hang:[[...]], nhom:Set(chỉ số dòng in đậm)}] ── */
const KIEU = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="5"><font><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font><font><i/><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><color rgb="FF7A1F2B"/><name val="Times New Roman"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFE3DA"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7F2EC"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FF9A9A9A"/></left><right style="thin"><color rgb="FF9A9A9A"/></right><top style="thin"><color rgb="FF9A9A9A"/></top><bottom style="thin"><color rgb="FF9A9A9A"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf/><xf fontId="2" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf fontId="3" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf><xf fontId="4" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="49" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf></cellXfs></styleSheet>`;
async function ghiDanhSach(trang) {
  const dau = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const o = (r, c, v, s) => v === '' || v == null ? `<c r="${cotChu(c)}${r}" s="${s}"/>` : typeof v === 'number' ? `<c r="${cotChu(c)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${cotChu(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${maHoa(v)}</t></is></c>`;
  const tep = {}, ten = [];
  trang.forEach((t, k) => {
    const n = t.cot.length, d = [], gop = []; let r = 0;
    for (const [i, s] of (t.tieuDe || []).entries()) { r++; d.push(`<row r="${r}" ht="${i ? 20 : 26}" customHeight="1">${o(r, 1, s, i ? 2 : 1)}</row>`); if (n > 1) gop.push(`A${r}:${cotChu(n)}${r}`); }
    if (r) r++;
    r++; const hDau = r; d.push(`<row r="${r}">${t.cot.map((c, i) => o(r, i + 1, c.ten, 3)).join('')}</row>`);
    t.hang.forEach((h, i) => {
      r++;
      if (t.nhom && t.nhom.has(i)) { d.push(`<row r="${r}">${t.cot.map((c, j) => o(r, j + 1, j ? '' : h[0], 6)).join('')}</row>`); gop.push(`A${r}:${cotChu(n)}${r}`); return; }
      d.push(`<row r="${r}">${t.cot.map((c, j) => o(r, j + 1, h[j], c.kieu === 'giua' ? 5 : c.kieu === 'so' ? 7 : 4)).join('')}</row>`);
    });
    const loc = t.loc === false || !t.hang.length ? '' : `<autoFilter ref="A${hDau}:${cotChu(n)}${r}"/>`;
    tep[`xl/worksheets/sheet${k + 1}.xml`] = `${dau}<worksheet ${ns}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${k ? '' : ' tabSelected="1"'}><pane ySplit="${hDau}" topLeftCell="A${hDau + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${t.cot.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.rong || 14}" customWidth="1"/>`).join('')}</cols><sheetData>${d.join('')}</sheetData>${loc}${gop.length ? `<mergeCells count="${gop.length}">${gop.map(g => `<mergeCell ref="${g}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/><headerFooter><oddFooter>&amp;CTrang &amp;P/&amp;N</oddFooter></headerFooter></worksheet>`;
    let x = t.ten.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31); while (ten.includes(x)) x = x.slice(0, 28) + ' ' + (k + 1); ten.push(x);
  });
  const ct = `${dau}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ten.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  return nenZip({
    '[Content_Types].xml': ct,
    '_rels/.rels': `${dau}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${dau}<workbook ${ns}><sheets>${ten.map((x, i) => `<sheet name="${maHoa(x)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${dau}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ten.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${ten.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': dau + KIEU, ...tep,
  });
}

/* ── Ghi số liệu vào mẫu CT12/KV8/CV777, giữ công thức và ghi luôn kết quả để điện thoại xem trước cũng thấy số ── */
async function ghiMau(mau, bieu, chu) {
  const tep = { ...mau.tep };
  for (const s in N.TRANG) {
    const o = bieu.o[s], c = chu[s] || {};
    tep[N.TRANG[s]] = tep[N.TRANG[s]].replace(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs, (t, r, a, trong) => {
      const ref = s + '!' + r, kieu = a.match(/\ss="\d+"/)?.[0] || '';
      if (c[r] !== undefined) return c[r] === '' ? `<c r="${r}"${kieu}/>` : `<c r="${r}"${kieu} t="inlineStr"><is><t xml:space="preserve">${maHoa(c[r])}</t></is></c>`;
      const f = trong && trong.match(/<f>[^<]*<\/f>/)?.[0], v = o[r];
      if (f && bieu.nguon[ref] !== 'tay') { const th = bieu.them[ref]; return `<c r="${r}"${kieu}>${th ? f.replace('</f>', `+${th}</f>`) : f}<v>${v || 0}</v></c>`; }
      if (v === undefined || v === null || !(ref in bieu.nguon)) return f ? `<c r="${r}"${kieu}/>` : t;
      return typeof v === 'number' ? `<c r="${r}"${kieu}><v>${v}</v></c>` : `<c r="${r}"${kieu} t="inlineStr"><is><t xml:space="preserve">${maHoa(v)}</t></is></c>`;
    });
    if (s === 'KV8') {      // chữ tự viết: đặt chiều cao dòng theo số dòng chữ, dài quá thì sang trang sau bảng 1
      let them = 0; for (const [d, coDinh] of [[4, 40], [6, 40], [116, 24]]) { const v = String(c['A' + d] || ''), cao = v ? Math.ceil(v.split('\n').reduce((n, x) => n + Math.max(1, Math.ceil(x.length / 190)), 0) * 19 + 6) : 0; if (cao > coDinh) { if (d < 116) them += cao; tep[N.TRANG[s]] = tep[N.TRANG[s]].replace(new RegExp(`<row r="${d}"([^>]*)>`), (t, a) => `<row r="${d}"${a.replace(/ (ht|customHeight)="[^"]*"/g, '')} ht="${Math.min(cao, 400)}" customHeight="1">`); } }
      if (them) tep[N.TRANG[s]] = tep[N.TRANG[s]].replace(/<rowBreaks count="(\d+)" manualBreakCount="\d+">/, (t, n) => `<rowBreaks count="${+n + 1}" manualBreakCount="${+n + 1}"><brk id="15" max="16383" man="1"/>`);
    }
  }
  return nenZip(tep);
}

/* ── Đọc mẫu thành bảng để hiện trên màn hình: {rong:[px], hang:[{cao, o:[{r,c,rs,cs,ref,chu,dam,giua}]}]} ── */
function khungMau(mau, s) {
  const x = mau.tep[N.TRANG[s]], chu = mau.chu || (mau.chu = [...mau.tep['xl/sharedStrings.xml'].matchAll(/<si>(.*?)<\/si>|<si\/>/gs)].map(m => m[1] ? boMa([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(y => y[1]).join('')) : ''));
  const st = mau.tep['xl/styles.xml'], font = [...st.match(/<fonts.*?<\/fonts>/s)[0].matchAll(/<font>(.*?)<\/font>|<font\/>/gs)].map(m => ({ dam: /<b\/>/.test(m[1] || '') })), xf = [...st.match(/<cellXfs.*?<\/cellXfs>/s)[0].matchAll(/<xf\s([^>]*?)(?:\/>|>(.*?)<\/xf>)/gs)].map(m => ({ dam: font[+(m[1].match(/fontId="(\d+)"/)?.[1] || 0)]?.dam, vien: +(m[1].match(/borderId="(\d+)"/)?.[1] || 0) > 0, giua: /horizontal="center"/.test(m[2] || ''), doc: /textRotation="(90|180)"/.test(m[2] || '') }));
  const gop = {}, che = new Set(); let cMax = 0;
  for (const m of x.matchAll(/<mergeCell ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/g)) { const c1 = cotSo(m[1]), c2 = cotSo(m[3]), r1 = +m[2], r2 = +m[4]; gop[m[1] + m[2]] = [r2 - r1 + 1, c2 - c1 + 1]; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) che.add(cotChu(c) + r); }
  const rong = {}, an = {}; for (const m of x.matchAll(/<col\s([^>]*)\/>/g)) { const a = +m[1].match(/min="(\d+)"/)[1], b = +m[1].match(/max="(\d+)"/)[1], w = +m[1].match(/width="([\d.]+)"/)[1]; for (let c = a; c <= Math.min(b, 60); c++) { rong[c] = w; if (/hidden="1"/.test(m[1])) an[c] = 1; } }
  const hang = [];
  for (const r of x.matchAll(/<row\s([^>]*?)(?:\/>|>(.*?)<\/row>)/gs)) {
    const n = +r[1].match(/r="(\d+)"/)[1], o = [];
    for (const c of (r[2] || '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const ref = c[1] + n, k = cotSo(c[1]); if (che.has(ref) || an[k]) continue;
      const v = c[3] && /t="s"/.test(c[2]) ? chu[+c[3].match(/<v>(\d+)<\/v>/)[1]] : (c[3] && !/<f>/.test(c[3]) ? c[3].match(/<v>([^<]*)<\/v>/)?.[1] : '') || '';
      const y = xf[+(c[2].match(/s="(\d+)"/)?.[1] || 0)] || {}, g = gop[ref] || [1, 1]; if (v || y.vien) cMax = Math.max(cMax, k + g[1] - 1);
      o.push({ c: k, rs: g[0], cs: g[1], ref, chu: v, ...y });
    }
    hang.push({ n, cao: +(r[1].match(/\sht="([\d.]+)"/)?.[1] || 15), an: /hidden="1"/.test(r[1]), o });
  }
  // ô gộp đi qua dòng ẩn hoặc dòng không có trong mẫu: chỉ tính những dòng thật sự hiện ra
  const hien = new Set(hang.filter(r => !r.an).map(r => r.n));
  for (const r of hang) for (let i = 0; i < r.o.length; i++) {
    const e = r.o[i]; if (e.rs > 1) { let d = 0; for (let k = r.n; k < r.n + e.rs; k++) if (hien.has(k)) d++; e.rs = d || 1; continue; }
    if (!e.chu || e.vien || e.cs > 1) continue;      // chữ dài không viền tràn sang các ô trống bên phải như trong Excel
    while (e.c + e.cs <= cMax && !che.has(cotChu(e.c + e.cs) + r.n)) { const k = r.o[i + 1]; if (k && k.c === e.c + e.cs) { if (k.chu || k.vien || k.rs > 1) break; e.cs += k.cs; r.o.splice(i + 1, 1); } else e.cs++; }
  }
  return { rong, an, hang, cMax, che, ngat: [...(x.match(/<rowBreaks.*?<\/rowBreaks>/s)?.[0] || '').matchAll(/<brk id="(\d+)"/g)].map(m => +m[1]) };
}

const X = { docExcel, ghiDanhSach, ghiMau, khungMau, nenZip, giaiNen };
if (typeof module !== 'undefined' && module.exports) module.exports = X; else goc.XL = X;
})(typeof globalThis !== 'undefined' ? globalThis : this);
