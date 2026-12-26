#!/usr/bin/env node
/* Kiểm thử phần lõi bằng dữ liệu bịa. Chạy: node kiem-thu.js [mau.json để thử cả phần biểu mẫu] */
const assert = require('assert'), g = __dirname + '/../nguon/', N = require(g + 'loi.js'), X = require(g + 'xlsx.js'), H = require(g + 'nhap.js');
const { nn, lay, ns, bia } = require('./du-lieu-bia.js')(+process.env.HAT || 7);
let dem = 0; const thu = async (t, f) => { try { await f(); dem++; console.log('  đạt  ' + t); } catch (e) { console.error('  HỎNG ' + t + '\n', e); process.exitCode = 1; } };
const canBang = (S, ky) => { const b = N.baoCao(S, ky); for (const [, , l, c] of N.CONG_DON) { const t = b[l][c]?.tang.length || 0, x = b[l][c]?.giam.length || 0; assert.equal((b.truoc[l][c] || 0) + t - x, b.nay[l][c] || 0, `${ky} ${l} ${c}`); } return b; };
function ngauNhienBD(S, ngay) {
  const o = S.p.filter(p => p.tt === 'o'), TT = o.filter(p => p.dien === 'TT'), TAM = o.filter(p => p.dien === 'TAM'), ho = S.h.filter(h => h.loai === 'TT' && TT.some(p => p.hoId === h.id));
  const moi = () => ({ ten: 'Bịa Thêm ' + nn(9999), ns: ns(), gt: lay(['Nam', 'Nữ']) }), pv = lay(['NT', 'NX', 'TX']);
  if (!TT.length || !ho.length) return null;
  const p1 = lay(TT), cung = TT.filter(p => p.hoId === p1.hoId);
  const v = lay([
    () => ({ loai: 'TT+SINH', hoId: lay(ho).id, moi: [{ ...moi(), ns: ngay }] }), () => ({ loai: 'TT+DEN', pv, hoMoi: { dc: '5 Đường Bịa Năm', so: 'M' + nn(99999) }, moi: [moi(), moi()] }), () => ({ loai: 'TT+DEN', pv, hoId: lay(ho).id, chon: [lay(TAM)?.id].filter(Boolean), moi: TAM.length ? [] : [moi()] }),
    () => ({ loai: 'TT-DI', pv, chon: cung.map(p => p.id) }), () => ({ loai: 'XTT-CHET', chon: [p1.id] }), () => ({ loai: 'TACH', chon: [cung[cung.length - 1].id], chuMoi: cung[cung.length - 1].id, hoMoi: { dc: '9 Đường Bịa Sáu', so: 'T' + nn(99999) } }),
    () => ({ loai: 'KCT+', pv, noi: 'nơi khác', chon: cung.map(p => p.id) }), () => ({ loai: 'KCT-', chon: [(TT.find(p => p.vang) || p1).id] }), () => ({ loai: 'TAM+', pv, han: N.congThang(ngay, 12), hoMoi: { dc: '7 Đường Bịa Bảy', chu: 'CHỦ TRỌ' }, moi: [moi()] }),
    () => TAM.length && ({ loai: 'XTAM-KHAC', chon: [lay(TAM).id] }), () => TAM.length && ({ loai: 'GH', chon: [lay(TAM).id], han: N.congThang(ngay, 20) }), () => ({ loai: 'CDK+', hoMoi: { dc: '1 Đường Bịa Tám' }, moi: [moi()] }), () => ({ loai: 'TV-d', chon: [p1.id], noi: 'xa' }), () => ({ loai: 'DC-CHU', chuMoi: cung[cung.length - 1].id }),
  ])();
  if (!v) return null;
  try { return N.lapBienDong(S, { ngay, ...v }); } catch (e) { if (/đang là chủ hộ|Không có gì thay đổi/.test(e.message)) return null; throw e; }
}
(async () => {
  await thu('ngày tháng và kỳ báo cáo', () => {
    assert.equal(N.docNgay('5/9/1986'), '1986-09-05'); assert.equal(N.docNgay('31/02/2020'), ''); assert.equal(N.docNgay(31660), '1986-09-05'); assert.equal(N.docNgay('1957'), '1957'); assert.equal(N.docNgay('20/05/2026 -'), '2026-05-20');
    assert.deepEqual(N.khoangKy('2026-12', 10), { tu: '2026-11-10', den: '2026-12-09' }); assert.equal(N.kyCua('2026-12-09', 10), '2026-12'); assert.equal(N.kyCua('2026-12-10', 10), '2027-01'); assert.deepEqual(N.khoangKy('2027-01', 10), { tu: '2026-12-10', den: '2027-01-09' }); assert.deepEqual(N.khoangKy('2026-02', 1), { tu: '2026-02-01', den: '2026-02-28' });
    assert.ok(N.duTuoi('2012-12-09', 14, '2026-12-09')); assert.ok(!N.duTuoi('2012-12-10', 14, '2026-12-09')); assert.equal(N.congThang('2026-01-31', 1), '2026-02-28');
  });
  await thu('phân loại địa bàn từ địa chỉ', () => {
    const c = N.CD_MAC_DINH, p = (a, g) => N.phanLoaiNoiO(a, c, g);
    for (const [a, k, g] of [['1 Quang Trung, Khu phố 10', 'O'], ['1 Quang Trung, Khu phố 10, Phường Gò Vấp, TP. Hồ Chí Minh', 'O'], ['1 Quang Trung, Khu phố 9', 'TX'], ['2 QUANG TRUNG', 'TX'], ['3 Phan Văn Trị, PHƯỜNG 10, QUẬN GÒ VẤP, TP. Hồ Chí Minh', 'TX'], ['4 Trần Kế Xương, Khu phố 10, Phường Cầu Kiệu, TP. Hồ Chí Minh', 'NX'], ['5 Nguyễn Công Hoan, Phường Cầu Kiệu, TP. Hồ Chí Minh', 'NX'], ['Ấp 1, Xã Đông Thạnh, TP. Hồ Chí Minh', 'NX'], ['Ấp 2, Xã Phú Lâm, Thành phố Đồng Nai', 'NT'], ['Thôn 1, Xã Than Uyên, Tỉnh Lai Châu', 'NT'], ['MỸ, Hợp chủng quốc Hoa Kỳ', 'NT'], ['7 Quang Trung', 'O', '7 Quang Trung, Khu phố 10'], ['Khu phố 101, Phường Gò Vấp', 'TX'], ['', '']]) assert.equal(p(a, g), k, a);
    assert.equal(N.tachNha('1234/56 đường QUANG TRUNG - Khu phố 10').khoa, N.tachNha('1234/56 Quang Trung, Khu phố 10').khoa); for (const [a, so, d] of [['7/8, Đường Bịa, Khu phố 10', '7/8', 'Đường Bịa'], ['7/8Đ Bịa Một', '7/8Đ', 'Bịa Một'], ['7/8 Bis Bịa Một, Khu phố 10', '7/8 BIS', 'Bịa Một'], ['7/8/2F - Bịa Một - Khu phố 10', '7/8/2F', 'Bịa Một'], ['Địa chỉ 7 Đường Bịa Một Khu phố 10', '7', 'Bịa Một'], ['7/8 đường Bịa Một. Khu phố 10', '7/8', 'Bịa Một'], ['7/8, Khu phố 10', '7/8', '']]) assert.deepEqual([N.tachNha(a).so, N.tachNha(a).duong], [so, d.replace(/^Đường /, '')], a);
    assert.ok(N.soSanhSo('5/2', '6/1') < 0); assert.ok(N.soSanhSo('1234', '1234/1') < 0);
  });
  await thu('kiểm số định danh', () => { assert.equal(N.loiSoDinhDanh({ cc: '079186000001', gt: 'Nữ', ns: '1986-09-05' }), ''); assert.ok(N.loiSoDinhDanh({ cc: '079086000001', gt: 'Nữ', ns: '1986-09-05' })); assert.ok(N.loiSoDinhDanh({ cc: '079387000001', gt: 'Nữ', ns: '1987-01-01' })); assert.equal(N.loiSoDinhDanh({ cc: '079205000001', gt: 'Nam', ns: '2005-01-01' }), ''); });
  await thu('700 biến động ngẫu nhiên qua 8 kỳ: kỳ trước + tăng − giảm = kỳ này, kỳ sau nối đúng kỳ trước', () => {
    const S = bia(120), luc = {}; let ngay = '2026-11-12', cuoi = null;
    for (let k = 0; k < 8; k++) {
      const ky = N.dichKy('2026-12', k), r = N.khoangKy(ky, 10);
      for (let i = 0; i < 88; i++) { ngay = N.congNgay(r.tu, nn(28)); ngauNhienBD(S, ngay); if (i % 20 === 0) { const p = lay(S.p.filter(p => p.tt === 'o')); N.sua(S, p.id, { gt: p.gt === 'Nam' ? 'Nữ' : 'Nam' }); } }
      const b = canBang(S, ky); if (k < 5) { S.k[ky] = { chot: 1, u: 1 }; luc[ky] = b.nay; }
    }
    for (let k = 0; k < 8; k++) {
      const ky = N.dichKy('2026-12', k), b = canBang(S, ky);
      for (const [, , l, c] of N.CONG_DON) {
        if (luc[ky]) assert.equal(b.nay[l][c] || 0, luc[ky][l][c] || 0, `số kỳ đã chốt bị đổi ${ky} ${l} ${c}`);
        if (cuoi) assert.equal(b.truoc[l][c] || 0, cuoi[l][c] || 0, `nối ${ky} ${l} ${c}`);
      }
      cuoi = b.nay;
    }
    assert.ok(S.e.length > 500, 'số biến động ' + S.e.length);
  });
  await thu('hủy biến động trả lại đúng như trước', () => { const S = bia(60), cu = JSON.stringify([S.p, S.h].map(a => a.map(({ u, ...o }) => o))), a = []; for (let i = 0; i < 120; i++) { const e = ngauNhienBD(S, '2026-12-20'); if (e) a.push(e.id); } for (const id of a.reverse()) N.huyBienDong(S, id); assert.equal(JSON.stringify([S.p, S.h].map(b => b.map(({ u, ...o }) => Object.fromEntries(Object.entries(o).sort())))), JSON.stringify(JSON.parse(cu).map(b => b.map(o => Object.fromEntries(Object.entries(o).sort()))))); assert.equal(S.e.length, 0); });
  await thu('kỳ đã chốt: biến động ghi muộn sang kỳ sau, không hủy được', () => { const S = bia(20); const e0 = N.lapBienDong(S, { loai: 'XTT-CHET', ngay: '2026-12-01', chon: [S.p[0].id] }); assert.equal(e0.ky, '2026-12'); S.k['2026-12'] = { chot: 1 }; const e = N.lapBienDong(S, { loai: 'XTT-CHET', ngay: '2026-12-02', chon: [S.p[1].id] }); assert.equal(e.ky, '2027-01'); assert.throws(() => N.huyBienDong(S, e0.id), /đã chốt/); canBang(S, '2027-01'); });
  await thu('sửa dữ liệu trước lần chốt đầu là chỉnh số gốc, sau đó là đính chính', () => { const S = bia(20), p = S.p.find(x => x.gt === 'Nam' && x.dien === 'TT'), n = N.baoCao(S, '2026-12').truoc.nk['TT.nu']; N.sua(S, p.id, { gt: 'Nữ' }); let b = N.baoCao(S, '2026-12'); assert.equal(b.truoc.nk['TT.nu'], n + 1); assert.equal(b.dinhChinh, 0); S.k['2026-12'] = { chot: 1 }; N.sua(S, p.id, { gt: 'Nam' }); b = canBang(S, '2027-01'); assert.equal(b.nk['TT.nu'].giam.length, 1); assert.equal(b.dinhChinh, 1); });
  await thu('tạm trú chuyển thành thường trú ghi đủ hai chiều', () => { const S = bia(20), t = S.p.find(p => p.dien === 'TAM'), dc = S.h.find(h => h.id === t.hoId).dc; N.lapBienDong(S, { loai: 'TT+DEN', ngay: '2026-12-20', pv: 'NT', chon: [t.id], hoMoi: { dc, so: 'Z1' }, quanHe: { [t.id]: 'Chủ hộ' } }); const b = canBang(S, '2027-01'); assert.equal(b.nk.TT.tang.length, 1); assert.equal(b.bienDong.filter(e => e.loai === 'XTAM-DKTT').length, 1); assert.equal(t.dien, 'TT'); N.huyBienDong(S, S.e[0].id); assert.equal(t.dien, 'TAM'); assert.equal(S.e.length, 0); });
  await thu('gộp hai máy', () => { const A = bia(20), B = JSON.parse(JSON.stringify(A)); N.lapBienDong(A, { loai: 'XTT-CHET', ngay: '2026-12-20', chon: [A.p[0].id] }); B.t += 5; N.sua(B, B.p[1].id, { sdt: '0900000000' }); const eB = N.lapBienDong(B, { loai: 'CDK+', ngay: '2026-12-21', hoMoi: { dc: '1 Bịa' }, moi: [{ ten: 'A B', ns: '1990-01-01', gt: 'Nam' }] }); let r = N.gop(A, B).S; assert.equal(r.p.length, A.p.length + 1); assert.equal(r.p.find(p => p.id === A.p[0].id).tt, 'xoa'); assert.equal(r.p.find(p => p.id === A.p[1].id).sdt, '0900000000'); N.huyBienDong(B, eB.id); r = N.gop(r, B).S; assert.equal(r.p.length, A.p.length); canBang(r, '2027-01'); const r2 = N.gop(B, r).S; assert.equal(r2.e.length, r.e.length); });
  await thu('mã hóa: mở đúng mật khẩu, sai thì không mở được', async () => { const t = await N.taoKhoa('mật khẩu thử 1'), g = await N.dongGoi(t.khoa, { a: 'Nguyễn' }); const k = await N.moKhoa(t.boc, 'mật khẩu thử 1'); assert.deepEqual(await N.moGoi(k, g), { a: 'Nguyễn' }); await assert.rejects(N.moKhoa(t.boc, 'mật khẩu thử 2')); assert.match(N.taoMa(), /^([2-9A-HJKMNP-Z]{4}-){4}[2-9A-HJKMNP-Z]{4}$/); });
  await thu('ghi rồi đọc lại Excel, nhập lại không đổi gì', async () => {
    const S = bia(15), cm = N.chiMuc(S), ds = S.p.filter(p => p.dien === 'TT'), u = await X.ghiDanhSach([{ ten: 'Thử <&>', tieuDe: ['TIÊU ĐỀ'], cot: ['STT', 'Họ và tên', 'Ngày sinh', 'Giới tính', 'Số định danh', 'Quan hệ với chủ hộ', 'Số hồ sơ cư trú', 'Nơi thường trú'].map(t => ({ ten: t })), hang: ds.map((p, i) => [i + 1, p.ten, N.hienNgay(p.ns), p.gt, p.cc, p.qh, cm.h.get(p.hoId).so, cm.h.get(p.hoId).dc]) }]);
    const tr = await X.docExcel(u), d = H.doanCot(tr[0].hang), r = H.docBang(tr[0].hang, d.dong, d.cot, 'TT', S.cd); assert.equal(r.length, ds.length); const k = H.soSanh(S, r.map(({ vang, ...o }) => o)); assert.equal(k.moi.length, 0); assert.equal(k.doi.length, 0); assert.equal(k.giu, ds.length);
    r[0].sdt = '0911111111'; r.push({ ...r[1], ten: 'NGƯỜI MỚI', cc: '079099999999', so: 'MOI' }); const k2 = H.soSanh(S, r); assert.equal(k2.doi.length, 1); assert.equal(k2.moi.length, 1); const e = H.apDung(S, k2, { them: true, cach: 'trong' }); assert.equal(e.ng.length, 2); N.huyBienDong(S, e.id); assert.equal(S.p.length, cm.p.size);
  });
  await thu('đọc sổ 18 cột: hai cột ngày sinh, địa chỉ ở dòng của hộ', () => {
    const h = [['DANH SÁCH'], ['TT', 'Họ và tên', 'Quan hệ với chủ hộ', 'Ngày tháng năm sinh', '', 'Quê quán', 'Số định danh cá nhân'], ['', '', '', 'Nam', 'Nữ', '', ''], ['Hộ gia đình     -     Số hồ sơ cư trú: H1     -     Địa chỉ cư trú: 1/2 Đường Bịa, Khu phố 10'], [1, 'BỊA MỘT', 'Chủ hộ', '01/02/1980', '', '', '079080000001'], [2, 'BỊA HAI', 'Vợ', '', '03/04/1981', '', '079181000001'], ['Hộ gia đình     -     Số hồ sơ cư trú: H2     -     Địa chỉ cư trú: 9 Đường Bịa'], [3, 'BỊA BA', 'Chủ hộ', '', '1950', '', '']], d = H.doanCot(h), r = H.docBang(h, d.dong, d.cot, 'TT', N.CD_MAC_DINH);
    assert.deepEqual(r.map(p => [p.ten, p.gt, p.ns, p.so, p.dc]), [['BỊA MỘT', 'Nam', '1980-02-01', 'H1', '1/2 Đường Bịa, Khu phố 10'], ['BỊA HAI', 'Nữ', '1981-04-03', 'H1', '1/2 Đường Bịa, Khu phố 10'], ['BỊA BA', 'Nữ', '1950', 'H2', '9 Đường Bịa']]);
  });
  await thu('bóc tin từ mã QR căn cước', () => {
    const B = require(g + 'boc-tin.js'), a = B.docQR('079190000123|020000123|Nguyễn Thị Bịa Một|05031990|Nữ|256/18 Đường Bịa Một, Phường Bịa, TP. Hồ Chí Minh|12082021');
    assert.deepEqual(a, { cc: '079190000123', cm: '020000123', ten: 'NGUYỄN THỊ BỊA MỘT', ns: '1990-03-05', gt: 'Nữ', noTT: '256/18 Đường Bịa Một, Phường Bịa, TP. Hồ Chí Minh', ngayCap: '2021-08-12' });
    const b = B.docQR('079315000456||Trần Văn Thử|09112015|Nam|12 Đường Mẫu|01082024||Trần Văn Cha|Lê Thị Mẹ|'); assert.equal(b.cha, 'TRẦN VĂN CHA'); assert.equal(b.me, 'LÊ THỊ MẸ'); assert.equal(b.cm, undefined);
    for (const x of ['', 'https://vi-du.vn/a?b=1|2|3|4|5|6', '123|a|b|c|d|e']) assert.equal(B.docQR(x), null);
  });
  await thu('bóc tin từ chữ đọc trên giấy tờ', () => {
    const B = require(g + 'boc-tin.js');
    const c = B.docChu('CĂN CƯỚC CÔNG DÂN\nSố / No.: 079190000123\nHọ và tên / Full name:\nNGUYÊN THỊ BỊA MỘT\nNgày sinh / Date of birth: 05/03/1990\nGiới tính / Sex: Nữ Quốc tịch / Nationality: Việt Nam\nQuê quán / Place of origin:\nXã Giả Định, Huyện Thử, Lâm Đông\nNơi thường trú / Place of residence: 256/18 Đường Bịa Một\nKhu phố 10, Phường Gò Vấp, TP. Hỗ Chí Minh');
    assert.equal(c.loai, 'cancuoc'); assert.deepEqual(c.ng, { cc: '079190000123', ten: 'NGUYỄN THỊ BỊA MỘT', ns: '1990-03-05', gt: 'Nữ', que: 'Xã Giả Định, Huyện Thử, Lâm Đồng', noTT: '256/18 Đường Bịa Một, Khu phố 10, Phường Gò Vấp, TP. Hồ Chí Minh' });
    const k = B.docChu('GIẤY KHAI SINH\nHọ, chữ đệm, tên: LÊ NGỌC BÉ BỊA\nNgày, tháng, năm sinh: 15/11/2026. ghi bằng chữ: Ngày mười lăm\nGiớitính: Nữ Dântộc: Kinh Quốc tịch: Việt Nam\nNơi sinh: Bệnh viện Bịa\nSố định danh cá nhân: 079326000789\nHọ, chữ đệm, tên người mẹ: TRẦN THỊ MẪU\nNăm sinh: 1996 Dân tộc: Hoa\nNơi cư trú: 23/14 Đường Bịa Một, Khu phố 10, Phường Gò Vấp\nHọ, chữ đệm, tên người cha: LÊ VĂN GIẢ\nNăm sinh: 1993');
    assert.equal(k.loai, 'khaisinh'); for (const [t, v] of Object.entries({ ten: 'LÊ NGỌC BÉ BỊA', ns: '2026-11-15', gt: 'Nữ', dt: 'Kinh', cc: '079326000789', me: 'TRẦN THỊ MẪU', cha: 'LÊ VĂN GIẢ', diaChiNha: '23/14 Đường Bịa Một, Khu phố 10, Phường Gò Vấp' })) assert.equal(k.ng[t], v, t); assert.equal(k.ng.noTT, undefined);
    const x = B.docChu('CÔNG AN TỈNH BỊA CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT\nCÔNG AN XÃ GIẢ ĐỊNH NAM\nSố: 125/CAX-QLHC\nGiả Định, ngày 18 tháng 12 năm 2026\nKính gửi: Công an phường Gò Vấp\nPhúc đáp Công văn số 88/CAP ngày 02/12/2026 về việc xác minh\nHọ và tên: PHẠM VĂN THỦỬ; Giới tính: Nam\nSinh ngày: 04/07/1988\nSố CCCD: 068088000321\nQua xác minh, công dân có đăng ký thường trú.\nVậy Công an xã trao đổi.\nNơi nhận:\nTrung tá Nguyễn Văn Mẫu');
    assert.equal(x.loai, 'xacminh'); assert.deepEqual(x.xm, { donVi: 'Công an xã Giả Định', ngay: '2026-12-18', so: '125/CAX-QLHC', nguoi: 'Trung tá Nguyễn Văn Mẫu', noiDung: 'Qua xác minh, công dân có đăng ký thường trú.' }); assert.equal(x.ng.cc, '068088000321'); assert.ok(x.ngo.includes('ten'));
    const s = B.docChu('Họ và tên: Đỗ Thị Dán\nNgày sinh: 1/2/1988\nCCCD: 079288000222'); assert.ok(s.ngo.includes('cc') && /thế kỷ/.test(s.loi)); assert.deepEqual(B.docChu('hôm nay trời đẹp').ng, {});
  });
  if (process.argv[2]) await thu('biểu mẫu: công thức khớp số đếm, chốt kỳ giữ số', async () => {
    const mau = JSON.parse(require('fs').readFileSync(process.argv[2])), S = bia(80); for (let i = 0; i < 60; i++) ngauNhienBD(S, '2026-12-' + (10 + nn(20)));
    N.datTay(S, '2026-12', 'CT12!I37', 9); N.datTay(S, '2026-12', 'CT12!I38', 2); N.datTay(S, '2026-12', 'KV8!G85', 25);
    const b0 = N.soLieuBieu(S, '2026-12', mau); assert.equal(b0.o.CT12.I39, 7); N.chotKy(S, '2026-12', mau);
    const b = N.soLieuBieu(S, '2027-01', mau), o = b.o.CT12, n = b.bc.nay; assert.equal(b.canhBao.length, 0); assert.equal(o.I36, 7); assert.equal(b.o.KV8.G85, 25); assert.equal(b.nguon['KV8!G85'], 'ke');
    const v = n.nk.VNT + n.nk.VNX + n.nk.VTX, tam = n.nk.TNT + n.nk.TNX + n.nk.TTX; assert.equal(o.H4, n.nk.TT - v + tam + n.nk.KB + n.nk.CDK); assert.equal(o.D27, n.nk['TNT.nu'] + n.nk['TNX.nu'] + n.nk['TTX.nu']);
    N.datTay(S, '2027-01', 'CT12!C15', 999); assert.ok(N.soLieuBieu(S, '2027-01', mau).canhBao.some(x => x.o === 'C17'));
    const u = await X.ghiMau(mau, b, N.chuTheoKy(S, '2027-01', '2027-01-10')), t = await X.docExcel(u); assert.equal(t[0].hang[16][2], o.C17); assert.ok(/Từ ngày 10\/12\/2026 đến ngày 09\/01\/2027/.test(t[0].hang[0][5]));
  });
  console.log(process.exitCode ? 'Có mục hỏng' : `Đạt cả ${dem} mục`);
})();
