/* Nhận danh sách từ Excel: file "Quản lý nhân khẩu Khu phố 10" nhiều trang, hoặc một bảng bất kỳ có dòng tiêu đề.
   Mọi nguồn đều quy về cùng một kiểu dòng rồi mới so với dữ liệu đang có. */
(function (goc) {
'use strict';
const N = goc.NK || require('./loi.js');
const { gon, khongDau, docNgay, tachNha, phanLoaiNoiO } = N;
const PV_TEN = { 'ngoai tinh': 'NT', 'ngoai xa, trong tinh': 'NX', 'ngoai xa trong tinh': 'NX', 'di trong xa': 'TX', 'trong xa': 'TX', 'dang cu tru': '' };
const so = v => gon(v).replace(/\.0$/, '');
const sdt = v => { let s = so(v).replace(/[^\d+]/g, ''); if (/^\d{9}$/.test(s)) s = '0' + s; return s; };
const gioi = v => { const s = khongDau(v); return s === 'nu' || s === 'x nu' ? 'Nữ' : s === 'nam' ? 'Nam' : ''; };
const boPV = v => { const k = khongDau(v); return k in PV_TEN ? PV_TEN[k] : null; };
const dau = (v, bo) => { const s = gon(v); return bo.test(khongDau(s)) ? '' : s; };
const cot = c => N.cotSo(c) - 1;

/* File quản lý của Khu phố 10 */
const laFileQuanLy = tr => tr.some(t => t.ten === 'Danh sách tổng' && khongDau(t.hang[3]?.[0]) === 'tt');
function docFileQuanLy(tr, cd) {
  const kq = [], lech = [], trang = t => tr.find(x => x.ten === t)?.hang || [];
  const G = (h, c) => h[cot(c)];
  for (const h of trang('Danh sách tổng').slice(6)) {
    if (!h || !gon(G(h, 'U'))) continue;
    const dc = gon(G(h, 'AB')), ht = gon(G(h, 'AD')), tinh = phanLoaiNoiO(ht, cd, dc), file = boPV(G(h, 'AO')), chet = khongDau(G(h, 'AL')) === 'da chet' || khongDau(G(h, 'AO')) === 'da chet';
    const may = tinh === 'O' ? '' : tinh, vang = file === null ? may : file;
    if (file !== null && file !== may) lech.push({ ten: gon(G(h, 'U')), file, may, dc: ht, trang: 'Danh sách tổng' });
    const gc = gon(G(h, 'AJ')), dt = khongDau(G(h, 'AH'));
    kq.push({ dien: 'TT', tt: chet ? 'xoa' : 'o', lyDoXoa: chet ? 'XTT-CHET' : '', ten: gon(G(h, 'U')), ns: docNgay(G(h, 'V')), gt: gioi(G(h, 'W')), cc: so(G(h, 'X')), chu: gon(G(h, 'Y')), qh: gon(G(h, 'Z')), so: so(G(h, 'AA')), dc,
      ndk: docNgay(G(h, 'AC')), vang, noHT: ht && tachNha(ht).khoa !== tachNha(dc).khoa ? ht : '', cha: gon(G(h, 'AE')), me: gon(G(h, 'AF')), sdt: sdt(G(h, 'AK')), que: gon(G(h, 'F')), dt: gon(G(h, 'H')), qt: dau(G(h, 'I'), /^viet nam$/), tg: gon(G(h, 'J')), nghe: gon(G(h, 'K')),
      dac: [/ton giao/.test(dt) && 'TON', /dinh cu o nuoc ngoai/.test(dt) && 'DCNN'].filter(Boolean), rs: /trung danh sach/.test(khongDau(gc)) ? 1 : 0, gc: /^dia chi trung danh sach/.test(khongDau(gc)) ? '' : gc });
  }
  const tam = (h, tt) => {
    if (!gon(h[2])) return;
    const noTT = gon(h[10]), v = phanLoaiNoiO(noTT, cd), may = v === 'O' ? 'TX' : v, file = tt === 'o' ? boPV(h[20]) : null;
    if (file && file !== may) lech.push({ ten: gon(h[2]), file, may, dc: noTT, trang: 'tạm trú-21-6' });
    kq.push({ dien: 'TAM', tt: khongDau(h[11]) === 'da xoa tam tru' ? 'xoa' : tt, ten: gon(h[2]), ns: docNgay(h[3]), gt: gioi(h[4]), cc: so(h[5]), chu: gon(h[6]), qh: khongDau(h[6]) === khongDau(h[2]) ? 'Chủ hộ' : '', dc: gon(h[7]), tu: docNgay(h[8]), han: docNgay(h[9]), noTT, nguon: may, nha: gon(h[15]), sdt: sdt(h[16]), kpKhac: tt === 'ngoai' ? gon(h[20]) : '' });
  };
  trang('tạm trú-21-6').slice(1).forEach(h => tam(h, 'o'));
  trang('Tạm trú không thuộc KP10').slice(1).forEach(h => tam(h, 'ngoai'));
  for (const h of trang('ko đủ đk HKTT').slice(1)) if (gon(h[1])) kq.push({ dien: 'CDK', tt: khongDau(h[14]) === 'da chuyen di' ? 'xoa' : 'o', ten: gon(h[1]), ns: docNgay(h[2]), gt: gioi(h[3]), cc: so(h[4]), cha: gon(h[5]), me: gon(h[6]), noTruoc: gon(h[7]), dc: gon(h[8]), tu: docNgay(h[9]), nha: gon(h[12]), sdt: sdt(h[13]), gc: 'Chưa đủ điều kiện đăng ký thường trú' });
  for (const h of trang('ko đủ đk tạm trú').slice(1)) if (gon(h[2])) kq.push({ dien: 'CDK', tt: khongDau(h[12]) === 'da chuyen di' ? 'xoa' : 'o', ten: gon(h[2]), ns: docNgay(h[3]), gt: gioi(h[4]), cc: so(h[5]), tu: docNgay(h[6]), dc: gon(h[7]), nha: gon(h[10]), sdt: sdt(h[11]) });
  for (const h of trang('Đã loại (không thuộc KP10)').slice(1)) if (gon(h[1])) kq.push({ dien: 'TT', tt: 'ngoai', ten: gon(h[1]), ns: docNgay(h[2]), gt: gioi(h[3]), cc: so(h[4]), chu: gon(h[5]), qh: gon(h[6]), so: so(h[7]), dc: gon(h[8]), ndk: docNgay(h[9]), noHT: tachNha(h[10]).khoa !== tachNha(h[8]).khoa ? gon(h[10]) : '', cha: gon(h[11]), me: gon(h[12]), gc: gon(h[16]), sdt: sdt(h[17]), kpKhac: 'Đã loại khỏi danh sách Khu phố 10' });
  return { dong: kq, lech };
}

/* Bảng bất kỳ: tự đoán cột theo tiêu đề, người dùng sửa lại được */
const COT = [
  ['ten', 'Họ và tên', /^(stt )?ho.*ten( khai sinh)?$|^ho ten|^ten nhan khau/], ['ns', 'Ngày sinh', /sinh/], ['ns2', 'Ngày sinh của nữ (nếu chia hai cột)', /sinh.*\bnu\b/], ['gt', 'Giới tính', /gioi tinh|^gioi$|^phai$/], ['cc', 'Số định danh (CCCD)', /cccd|dinh danh|can cuoc|ddcn|cmnd/],
  ['chu', 'Họ tên chủ hộ', /ten chu ho|^chu ho/], ['qh', 'Quan hệ với chủ hộ', /quan he/], ['so', 'Số hồ sơ cư trú', /hsct|ho so cu tru|so ho khau|so shk/],
  ['dc', 'Địa chỉ tại khu phố', /^(noi|dia chi) (thuong tru|dktt|hktt)|^dia chi$|^so nha/], ['dcTam', 'Nơi tạm trú', /(noi|dia chi) (dang ky )?tam tru/], ['noHT', 'Nơi ở hiện tại', /noi o (hien|hien tai|hien nay)|cho o hien/],
  ['ndk', 'Ngày đăng ký', /ngay.*(dktt|dang ky|dk)|thoi gian cu tru/], ['han', 'Thời hạn tạm trú', /thoi han|den ngay|het han/], ['cha', 'Họ tên cha', /\bcha\b/], ['me', 'Họ tên mẹ', /\bme\b/],
  ['sdt', 'Số điện thoại', /dien thoai|sdt|so dt/], ['dt', 'Dân tộc', /dan toc/], ['tg', 'Tôn giáo', /ton giao/], ['nghe', 'Nghề nghiệp', /nghe nghiep|noi lam viec/], ['que', 'Quê quán', /que quan|nguyen quan/], ['gc', 'Ghi chú', /ghi chu/],
];
function doanCot(hang) {
  let tot = { diem: 0, dong: 0, cot: {} };
  for (let i = 0; i < Math.min(hang.length, 15); i++) {
    const c = {}; let d = 0;
    (hang[i] || []).forEach((v, j) => { const s = khongDau(v); if (!s || s.length > 60) return; for (const [k, , re] of COT) if (!(k in c) && re.test(s)) { c[k] = j; d++; break; } });
    if (d > tot.diem) tot = { diem: d, dong: i, cot: c };
  }
  // sổ chia ngày sinh thành hai cột Nam, Nữ ở dòng tiêu đề phụ
  for (const h of hang.slice(tot.dong, tot.dong + 4)) { const k = (h || []).map(v => khongDau(v)), a = k.indexOf('nam'), b = k.indexOf('nu'); if (a >= 0 && b > a) { tot.cot.ns = a; tot.cot.ns2 = b; if ([a, b].includes(tot.cot.gt)) delete tot.cot.gt; } }
  return tot;
}
function docBang(hang, dongDau, c, dien, cd) {
  const kq = [], lay = (h, k) => c[k] === undefined || c[k] < 0 ? '' : h[c[k]];
  let ho = null;
  for (const h of hang.slice(dongDau + 1)) {
    const g = (h || []).find(v => typeof v === 'string' && /địa chỉ( cư trú)?\s*:/i.test(v));
    if (g) { ho = { so: (g.match(/hồ sơ cư trú\s*:\s*([^\s-]+)/i) || [])[1] || '', dc: gon((g.match(/địa chỉ(?: cư trú)?\s*:\s*(.+)$/i) || [])[1]) }; continue; }
    const ten = gon(lay(h, 'ten')); if (!ten || /^\(?\d+\)?$/.test(ten) || !/\s/.test(ten)) continue;
    const o = { dien, tt: 'o', ten: ten.toUpperCase(), ns: docNgay(lay(h, 'ns')), gt: gioi(lay(h, 'gt')), cc: so(lay(h, 'cc')).replace(/\s/g, ''), chu: gon(lay(h, 'chu')), qh: gon(lay(h, 'qh')), so: so(lay(h, 'so')), cha: gon(lay(h, 'cha')), me: gon(lay(h, 'me')), sdt: sdt(lay(h, 'sdt')), dt: gon(lay(h, 'dt')), tg: gon(lay(h, 'tg')), nghe: gon(lay(h, 'nghe')), que: gon(lay(h, 'que')), gc: gon(lay(h, 'gc')) };
    if (/^\d{9}$/.test(o.cc) || /^\d{11}$/.test(o.cc)) o.cc = o.cc.length === 11 ? '0' + o.cc : o.cc;
    const nu = c.ns2 >= 0 ? docNgay(lay(h, 'ns2')) : ''; if (nu) o.ns = nu; if (c.ns2 >= 0 && !o.gt && o.ns) o.gt = nu ? 'Nữ' : 'Nam';
    if (ho && !o.so) o.so = ho.so; o.gc = o.gc.replace(/^(không )?thực tế cư trú(\.\s*|$)/i, '');
    const ht = gon(lay(h, 'noHT')), dc = gon(lay(h, 'dc')) || (ho ? ho.dc : ''), dt = gon(lay(h, 'dcTam'));
    if (dien === 'TAM') { o.dc = dt || ht; o.noTT = dc; o.tu = docNgay(lay(h, 'ndk')); o.han = docNgay(lay(h, 'han')); const v = phanLoaiNoiO(dc, cd); o.nguon = v === 'O' ? 'TX' : v; }
    else if (dien === 'TT') { o.dc = dc || ht; o.ndk = docNgay(lay(h, 'ndk')); if (ht) { const v = phanLoaiNoiO(ht, cd, o.dc); o.vang = v === 'O' ? '' : v; o.noHT = tachNha(ht).khoa !== tachNha(o.dc).khoa ? ht : ''; } }
    else { o.dc = ht || dc; o.tu = docNgay(lay(h, 'ndk')); }
    if (!o.qh && o.chu && khongDau(o.chu) === khongDau(o.ten)) o.qh = 'Chủ hộ';
    kq.push(o);
  }
  return kq;
}

const khoaHo = r => r.dien === 'TT' && r.so ? 'S|' + r.so : (r.dien === 'TT' ? 'T' : r.dien) + '|' + khongDau(r.dien === 'CDK' ? '' : r.chu || r.ten) + '|' + tachNha(r.dc).khoa;
const NGUOI = ['ten', 'ns', 'gt', 'cc', 'dien', 'tt', 'qh', 'ndk', 'vang', 'noHT', 'cha', 'me', 'sdt', 'que', 'dt', 'qt', 'tg', 'nghe', 'dac', 'rs', 'gc', 'tu', 'han', 'noTT', 'nguon', 'noTruoc', 'kpKhac', 'lyDoXoa'];
const coGia = v => v !== undefined && v !== '' && v !== null && v !== 0 && !(Array.isArray(v) && !v.length);

/* Tạo dữ liệu ban đầu từ các dòng đã đọc */
function taoMoi(dong, cd) {
  const S = N.trangTrong(); S.cd = { ...S.cd, ...cd }; const ho = new Map(); let i = 0, j = 0;
  for (const r of dong) {
    const k = (r.tt === 'ngoai' ? 'N|' : '') + khoaHo(r);
    if (!ho.has(k)) { const h = { id: 'h' + (++j), loai: r.dien, dc: r.dc }; if (r.so) h.so = r.so; if (r.chu) h.chu = r.chu; if (r.nha) h.nha = r.nha; if (r.dien === 'CDK') h.ul = 1; ho.set(k, h); S.h.push(h); }
    const p = { id: 'p' + (++i), hoId: ho.get(k).id }; for (const f of NGUOI) if (coGia(r[f])) p[f] = r[f]; S.p.push(p);
  }
  // Hộ có đúng một người trùng tên chủ hộ ghi trong file mà chưa ghi quan hệ: đó là chủ hộ
  const cm = N.chiMuc(S); let suy = 0;
  for (const h of S.h) { const a = cm.theoHo.get(h.id); if (!a.some(p => p.qh === 'Chủ hộ') && h.chu) { const c = a.filter(p => khongDau(p.ten) === khongDau(h.chu)); if (c.length === 1 && (!c[0].qh)) { c[0].qh = 'Chủ hộ'; suy++; } } }
  return { S, suy };
}

/* So danh sách mới với dữ liệu đang có. Không bao giờ tự xóa ai. */
const TEN_TRUONG = { ten: 'Họ tên', ns: 'Ngày sinh', gt: 'Giới tính', cc: 'Số định danh', qh: 'Quan hệ', ndk: 'Ngày đăng ký', vang: 'Vắng mặt', noHT: 'Nơi ở hiện tại', cha: 'Cha', me: 'Mẹ', sdt: 'Điện thoại', que: 'Quê quán', dt: 'Dân tộc', tg: 'Tôn giáo', nghe: 'Nghề nghiệp', gc: 'Ghi chú', tu: 'Từ ngày', han: 'Thời hạn', noTT: 'Nơi thường trú', nguon: 'Phạm vi', noTruoc: 'Nơi ở trước', qt: 'Quốc tịch' };
function soSanh(S, dong) {
  const cc = new Map(), tn = new Map(), kq = { moi: [], doi: [], khacDien: [], giu: 0, vang: [] }, gap = new Set(), dien = new Set(dong.map(r => r.dien)), ho = new Map(S.h.map(h => [h.id, h]));
  const them = (m, k, p) => { if (!m.has(k)) m.set(k, []); m.get(k).push(p); };
  for (const p of S.p) if (p.tt !== 'xoa') { if (p.cc) them(cc, p.cc, p); them(tn, khongDau(p.ten) + '|' + p.ns, p); }
  /* Một người có thể có nhiều dòng (trùng, hoặc ở hai diện): ghép với dòng giống nhất và chưa ghép */
  const nha = (p, r) => { const h = ho.get(p.hoId); return h && ((r.so && h.so === r.so) || (r.dc && tachNha(h.dc).khoa === tachNha(r.dc).khoa)) ? 1 : 0; };
  const giong = (p, r) => (p.dien === r.dien && p.tt === r.tt ? 4 : 0) + (khongDau(p.ten) === khongDau(r.ten) ? 2 : 0) + nha(p, r) + (gap.has(p.id) ? -10 : 0);
  const chonGiong = (ds, r) => ds.length < 2 ? ds[0] : ds.reduce((a, p) => giong(p, r) > giong(a, r) ? p : a);
  for (const r of dong) {
    if (r.tt === 'xoa') continue;
    const t = (tn.get(khongDau(r.ten) + '|' + r.ns) || []).filter(p => !r.cc || !p.cc), c = r.cc && cc.get(r.cc), p = c ? chonGiong(c, r) : t.length === 1 || t.some(x => nha(x, r)) ? chonGiong(t, r) : null;
    if (!p) { if (r.tt === 'o') kq.moi.push(r); continue; }
    if (gap.has(p.id)) { kq.giu++; continue; }      // file có thêm một dòng của chính người này
    gap.add(p.id);
    if (p.dien !== r.dien || p.tt !== r.tt) { kq.khacDien.push({ id: p.id, r }); continue; }
    const d = {}; for (const f in TEN_TRUONG) if (coGia(r[f]) && r[f] !== p[f] && !(f === 'ten' && khongDau(r.ten) === khongDau(p.ten))) d[f] = r[f];
    if (r.dien === 'TT' && 'vang' in r && !r.vang && p.vang) { d.vang = ''; d.noHT = ''; }
    if (Object.keys(d).length) kq.doi.push({ id: p.id, d }); else kq.giu++;
  }
  for (const p of S.p) if (p.tt === 'o' && dien.has(p.dien) && !gap.has(p.id)) kq.vang.push(p.id);
  return kq;
}
/* cach: 'trong' chỉ điền chỗ trống; 'moi' lấy theo file mới */
function apDung(S, kq, chon) {
  const cm = N.chiMuc(S), ho = new Map(), hMoi = [], pMoi = [], pSua = [];
  for (const h of S.h) if (h.so) ho.set('S|' + h.so, h.id); else ho.set((h.loai === 'TT' ? 'T' : h.loai) + '|' + khongDau(h.loai === 'CDK' ? '' : N.tenChuHo(cm, h)) + '|' + tachNha(h.dc).khoa, h.id);
  if (chon.them) for (const r of kq.moi) {
    const k = khoaHo(r); let id = ho.get(k);
    if (!id) { const h = { id: N.maMoi('h'), loai: r.dien, dc: r.dc }; if (r.so) h.so = r.so; if (r.chu) h.chu = r.chu; hMoi.push(h); ho.set(k, id = h.id); }
    const p = { hoId: id }; for (const f of NGUOI) if (coGia(r[f])) p[f] = r[f]; pMoi.push(p);
  }
  if (chon.cach) for (const { id, d } of kq.doi) {
    const p = cm.p.get(id), x = {}; for (const f in d) if (chon.cach === 'moi' || !coGia(p[f])) x[f] = d[f];
    if (Object.keys(x).length) pSua.push({ id, dat: x });
  }
  return N.ghi(S, { loai: 'NHAP', ngay: N.homNay(), gc: chon.tenFile, hMoi, pMoi, pSua });
}

const NHAP = { laFileQuanLy, docFileQuanLy, COT, doanCot, docBang, taoMoi, soSanh, apDung, TEN_TRUONG };
if (typeof module !== 'undefined' && module.exports) module.exports = NHAP; else goc.NHAP = NHAP;
})(typeof globalThis !== 'undefined' ? globalThis : this);
