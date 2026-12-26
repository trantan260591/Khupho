/* Giao diện. Vẽ lại từng màn hình từ dữ liệu; mọi nút dùng data-a="hành động". */
(function () {
'use strict';
const N = NK, { hienNgay, homNay, tuoi, khongDau, gon, tenKy, DIEN, PV, DAC, LOAI, LOI } = N;
const $ = (s, g) => (g || document).querySelector(s), $$ = (s, g) => [...(g || document).querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const so = n => Number(n || 0).toLocaleString('vi-VN');
const app = $('#app'), lopEl = $('#lop');

const HINH = {
  nha: '<path d="M4 11.5 12 5l8 6.5V20H4z"/><path d="M9.5 20v-5h5v5"/>', nguoi: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3.4 2.8-5 5.5-5s4.900 1.600 5.500 5"/><path d="M15.500 5.700a3 3 0 0 1 0 5.600M17 14.300c2 .6 3.200 2.200 3.500 4.700"/>',
  tong: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  dong: '<path d="M5 8h13M15 4.500 18.500 8 15 11.500"/><path d="M19 16H6M9 12.500 5.500 16 9 19.500"/>', bao: '<path d="M6 3.500h8.500L18.500 7.500v13H6z"/><path d="M14 3.500V8h4.500M9 12h6.500M9 15.500h6.500"/>',
  them: '<circle cx="12" cy="6" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="18" r="1"/>', tim: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.500-4.500"/>', dong2: '<path d="M6 6l12 12M18 6 6 18"/>', lui: '<path d="M14.500 5.500 8 12l6.500 6.500"/>', toi: '<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>',
  cong: '<path d="M12 5v14M5 12h14"/>', khoa: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', kiem: '<path d="M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6z"/><path d="m9 12 2.200 2.200L15.200 10"/>', luu: '<path d="M12 4v10M8 10.500 12 14.500l4-4M5 18.500h14"/>', len: '<path d="M12 15V5M8 8.500 12 4.500l4 4M5 18.500h14"/>',
  cai: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.300M12 18.200v2.300M3.500 12h2.300M18.200 12h2.300M6 6l1.600 1.600M16.400 16.400 18 18M18 6l-1.600 1.600M7.600 16.400 6 18"/>', goi: '<path d="M6 4.500h3.500l1.500 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500V18c0 1-.8 1.700-1.800 1.600C11 19 5 13 4.400 6.300 4.300 5.300 5 4.500 6 4.500z"/>', in: '<path d="M7 9V4h10v5M7 17H5v-7h14v7h-2"/><path d="M7 14h10v6H7z"/>', sach: '<path d="M5 5c2.500-1 5-1 7 .5 2-1.500 4.500-1.500 7-.5v13.500c-2.500-1-5-1-7 .5-2-1.500-4.500-1.500-7-.5z"/><path d="M12 5.500V19"/>',
};
const bt = (t) => `<svg class="bt" viewBox="0 0 24 24" aria-hidden="true">${HINH[t]}</svg>`;

/* ───── Trạng thái ───── */
let S = null, mau = null, cm = null, kiem = null, thu = null, hienSo = false, khoaLuc = Date.now();
const V = { tab: 'tong', tim: '', loc: 'o', adv: {}, sl: 60, hoTim: '', hoDuong: '', hoKieu: 'nha', hoSl: 60, bdKy: '', bdLoai: '', ky: '', bcXem: 'tat', bieu: 'CT12', nhomLoi: '' };
const lop = [];    // các lớp đang mở: {ve, el, dl}
const CM = () => cm || (cm = N.chiMuc(S)), KIEM = () => kiem || (kiem = N.kiemTra(S));
const hoCua = p => CM().h.get(p.hoId), dc = p => hoCua(p)?.dc || '';
function doi() { cm = kiem = thu = null; KHO.luu(); veLai(); }
const kyNay = () => N.kyCua(homNay(), S.cd.ngayChot);
/* Kỳ nên mở khi vào mục Báo cáo: kỳ chưa chốt sớm nhất đã qua ngày cuối kỳ, nếu không thì kỳ đang chạy */
function kyCanLam() { const c = N.kyDaChot(S), k = c ? N.dichKy(c, 1) : (S.goi?.ky || N.dichKy(kyNay(), -1)), nay = kyNay(); return k < nay ? k : nay; }

function nhac(chu, nut, lam, loi) {
  const d = document.createElement('div'); d.innerHTML = `<span>${h(chu)}</span>${nut ? `<button>${h(nut)}</button>` : ''}`;
  if (nut) d.querySelector('button').onclick = () => { d.remove(); lam(); };
  $('#bao').replaceChildren(d); setTimeout(() => d.remove(), nut ? 9000 : loi ? 7000 : 3600);
}
const loi = e => { console.error(e); nhac(e.message || String(e), '', null, 1); };

/* ───── Lớp phủ, có nút Quay lại của điện thoại ───── */
function moLop(ve, dl, lopCss) {
  const el = document.createElement('div'); el.className = 'lop ' + (lopCss || ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  const l = { ve, el, dl: dl || {} }; lop.push(l); lopEl.append(el); app.inert = true; veLop(l); el.firstChild.classList.add('vao');
  history.pushState({ lop: lop.length }, ''); el.addEventListener('mousedown', e => { if (e.target === el && !l.dl.khongTat) dongLop(); });
  setTimeout(() => { const f = $('[autofocus]', el) || $('.hd button', el); f && f.focus({ preventScroll: true }); }, 30);
  return l;
}
function veLop(l) { const c = $('.nd', l.el)?.scrollTop || 0; l.el.innerHTML = `<div class="hop">${l.ve(l.dl)}</div>`; const n = $('.nd', l.el); if (n) n.scrollTop = c; l.dl.sauVe?.(l.el, l.dl); }
function dongLop(n) { for (let i = 0; i < (n || 1); i++) if (lop.length) history.back(); }
function boLopTren() { const l = lop.pop(); if (!l) return; l.el.remove(); l.dl.khiDong?.(); if (!lop.length) app.inert = false; }
addEventListener('popstate', e => { const n = e.state?.lop || 0; while (lop.length > n) boLopTren(); });
const dongHet = () => { const n = lop.length; if (n) history.go(-n); };
const dauLop = (t, phu) => `<div class="hd"><button class="nut-tron" data-a="dong" aria-label="Đóng">${bt('lui')}</button><h2>${t}${phu ? `<div class="nho mo" style="font-weight:400">${phu}</div>` : ''}</h2></div>`;
function hoi(tieu, noi, nut, xoa) { return new Promise(ok => { let k = false; const l = moLop(() => `<div class="nd chong"><h2>${h(tieu)}</h2><div>${noi}</div></div><div class="ft"><button class="nut" data-a="dong">Không</button><button class="nut ${xoa ? 'xoa' : 'chinh'}" data-a="dongy">${h(nut)}</button></div>`, { dongy() { k = true; dongLop(); }, khiDong() { ok(k); } }, 'nhoi'); }); }

/* ───── Trình bày chung ───── */
const chip = p => {
  const a = [];
  if (p.tt === 'xoa') a.push(`<span class="dien xoa">Đã xóa</span>`); else if (p.tt === 'ngoai') a.push(`<span class="dien xoa">Ngoài ${h(S.cd.tenKP)}</span>`); else a.push(`<span class="dien ${p.dien}">${{ TT: 'Thường trú', TAM: 'Tạm trú', CDK: 'Chưa đủ ĐK', KB: 'Khai báo cư trú', NN: 'Nước ngoài' }[p.dien]}</span>`);
  if (p.tt === 'o') {
    if (p.vang) a.push(`<span class="dien nhac">Ở nơi khác</span>`);
    if (p.tv) a.push('<span class="dien nhac">Tạm vắng</span>');
    if (p.dien === 'TAM' && p.han) { const c = N.cachNgay(homNay(), p.han); if (c < 0) a.push('<span class="dien xau">Hết hạn</span>'); else if (c <= S.cd.nhacHan) a.push(`<span class="dien nhac">Còn ${c} ngày</span>`); }
  }
  return `<span class="nh">${a.join('')}</span>`;
};
const cheSo = s => !s ? '' : hienSo ? s : s.slice(0, 3) + '••••••' + s.slice(-3);
const dongNg = (p, phu) => `<button class="d" data-a="xemNg" data-id="${p.id}"><span class="ten">${h(p.ten)}</span>${chip(p)}<span class="p">${p.ns ? h(hienNgay(p.ns)) : '<span class="xau">Chưa có ngày sinh</span>'} · ${h(p.gt || '?')}${p.ns ? ` · ${tuoi(p.ns)} tuổi` : ''}</span><span class="p">${phu ? h(phu) : `<b>${h(dc(p))}</b>`}</span></button>`;
const trong = (t, nut) => `<div class="khoi trong"><p>${t}</p>${nut || ''}</div>`;

/* ───── Tìm kiếm ───── */
function chiSo() { if (thu) return thu; const c = CM(); thu = new Map(); for (const p of S.p) { const x = c.h.get(p.hoId); thu.set(p.id, khongDau([p.ten, p.cc, p.cm, p.sdt, x?.dc, x?.so, p.noHT, p.gc].filter(Boolean).join(' | '))); } return thu; }
function timNg(q, ds) { const t = khongDau(q).split(' ').filter(Boolean), c = chiSo(); if (!t.length) return ds; const kq = ds.filter(p => { const s = c.get(p.id); return t.every(x => s.includes(x)); }), cum = khongDau(q); return kq.sort((a, b) => (khongDau(b.ten).includes(cum) ? 1 : 0) - (khongDau(a.ten).includes(cum) ? 1 : 0)); }

const LOC = {
  o: ['Tất cả', p => p.tt === 'o'], TT: ['Thường trú', p => p.tt === 'o' && p.dien === 'TT'], TAM: ['Tạm trú', p => p.tt === 'o' && p.dien === 'TAM'], CDK: ['Chưa đủ ĐK', p => p.tt === 'o' && (p.dien === 'CDK' || p.dien === 'KB')],
  vang: ['Ở nơi khác', p => p.tt === 'o' && !!p.vang], tv: ['Tạm vắng', p => p.tt === 'o' && !!p.tv], han: ['Tạm trú hết hạn', p => p.tt === 'o' && p.dien === 'TAM' && p.han && p.han < homNay()], NN: ['Người nước ngoài', p => p.tt === 'o' && p.dien === 'NN'], xoa: ['Đã xóa', p => p.tt === 'xoa'], ngoai: ['Ngoài khu phố', p => p.tt === 'ngoai'],
};
function dsNguoi() {
  const a = V.adv, n = homNay();
  let ds = S.p.filter(LOC[V.loc][1]);
  if (a.gt) ds = ds.filter(p => p.gt === a.gt);
  if (a.tu) ds = ds.filter(p => p.ns && tuoi(p.ns, n) >= +a.tu); if (a.den) ds = ds.filter(p => p.ns && tuoi(p.ns, n) <= +a.den);
  if (a.duong) ds = ds.filter(p => khongDau(N.tachNha(dc(p)).duong) === a.duong);
  if (a.pv) ds = ds.filter(p => (p.vang || p.nguon) === a.pv);
  if (a.ng) ds = ds.filter(p => a.ng.has(p.id));
  ds = V.tim ? timNg(V.tim, ds) : ds;
  if (!V.tim) ds.sort((x, y) => a.xep === 'ten' ? tenXep(x).localeCompare(tenXep(y)) : a.xep === 'tuoi' ? (x.ns || '9').localeCompare(y.ns || '9') : 0);
  return ds;
}
const tenXep = p => { const t = khongDau(p.ten).split(' '); return t[t.length - 1] + ' ' + t.join(' '); };
const dsDuong = () => { const m = new Map(); for (const n of CM().theoNha.values()) if (n.ho.some(x => (CM().theoHo.get(x.id) || []).some(p => p.tt === 'o'))) { const k = khongDau(n.duong); if (!m.has(k)) m.set(k, { k, ten: n.duong, n: 0 }); m.get(k).n++; } return [...m.values()].sort((a, b) => b.n - a.n); };

/* ───── Khung chính ───── */
const TAB = { tong: ['Tổng quan', 'tong'], nguoi: ['Nhân khẩu', 'nguoi'], ho: ['Hộ và nhà', 'nha'], bd: ['Biến động', 'dong'], bc: ['Báo cáo', 'bao'], kt: ['Kiểm tra dữ liệu', 'kiem'], xl: ['Nhập, xuất Excel', 'len'], sl: ['Sao lưu, chuyển máy', 'luu'], cd: ['Cài đặt', 'cai'], hd: ['Hướng dẫn', 'sach'] };
function veLai() { if (!S) return; veTab(); for (const l of lop) if (l.dl.veLai) veLop(l); }
function veTab() {
  const t = V.tab, m = Object.keys(TAB), phu = { tong: `Phường ${S.cd.phuong}`, nguoi: '', ho: '', bd: '', bc: '' }[t];
  const nut = k => `<button data-a="tab" data-t="${k}" class="${['tong', 'nguoi', 'ho', 'bd', 'bc'].includes(k) ? '' : 'rieng'}" ${k === t ? 'aria-current="page"' : ''}>${bt(TAB[k][1])}<span>${TAB[k][0]}</span></button>`;
  if (!$('.vo', app)) app.innerHTML = '<div class="vo"><nav class="menu" aria-label="Mục chính"></nav><header class="dau"></header><main class="than" id="than"></main></div>';
  $('.menu', app).innerHTML = `<div class="hieu"><b>Nhân hộ khẩu</b><span class="nho mo">${h(S.cd.tenKP)}, phường ${h(S.cd.phuong)}</span></div>${m.map(nut).join('')}<div class="cach"></div><button class="rieng" data-a="khoaLai">${bt('khoa')}<span>Khóa phần mềm</span></button>`;
  $('.dau', app).innerHTML = `<h1>${t === 'tong' ? h(S.cd.tenKP) : TAB[t][0]}${phu ? `<span class="phu">${h(phu)}</span>` : ''}</h1><button class="nut-tron chi-dt" data-a="khoaLai" aria-label="Khóa phần mềm">${bt('khoa')}</button><button class="nut-tron chi-dt" data-a="menuPhu" aria-label="Mục khác">${bt('them')}</button>`;
  $('#than').innerHTML = MAN[t](); sauVe[t]?.();
}
function toiTab(t) { V.tab = t; veTab(); scrollTo(0, 0); }

const MAN = {}, sauVe = {};
/* ── Tổng quan ── */
MAN.tong = () => {
  const ky = kyNay(), bc = N.baoCao(S, ky), n = bc.nay, vang = n.nk.VNT + n.nk.VNX + n.nk.VTX, hoV = (n.ho.VNT || 0) + (n.ho.VNX || 0) + (n.ho.VTX || 0), tamNK = n.nk.TNT + n.nk.TNX + n.nk.TTX, tamHo = (n.ho.TNT || 0) + (n.ho.TNX || 0) + (n.ho.TTX || 0), cdkN = n.nk.CDK + n.nk.KB, cdkH = (n.ho.CDK || 0) + (n.ho.KB || 0);
  const k = KIEM(), can = kyCanLam(), kc = N.khoangKy(can, S.cd.ngayChot), viec = [];
  const v = (sl, t, p, a, muc) => sl && viec.push([sl, t, p, a, muc]);
  if (can < ky) viec.push(['', `Chốt số liệu kỳ ${tenKy(can)}`, `Từ ${hienNgay(kc.tu)} đến ${hienNgay(kc.den)}, chưa chốt`, 'data-a="tab" data-t="bc"', 'xau']);
  for (const [m, muc] of [['hetHan', 'xau'], ['sapHan', 'nhac'], ['tvHet', 'nhac'], ['trungCC', 'xau'], ['thieuNguon', 'xau']]) v(k[m].length, LOI[m][0], LOI[m][1], `data-a="nhomLoi" data-k="${m}"`, muc);
  const khac = ['saiCC', 'trungTen', 'thieuNS', 'thieuGT', 'khongChu', 'nhieuChu', 'lechPV', 'thieuCC', 'thieuQH', 'quaDai', 'tuoiCao', 'raDiaChi'].reduce((s, m) => s + k[m].length, 0);
  v(khac, 'Thông tin cần bổ sung, rà soát', 'Thiếu quan hệ, sai số định danh, địa chỉ cần xác minh', 'data-a="tab" data-t="kt"', '');
  const du14 = S.p.filter(p => p.tt === 'o' && p.ns && !N.duTuoi(p.ns, 14, N.congNgay(bc.tu, -1)) && N.duTuoi(p.ns, 14, bc.den)); v(du14.length, 'Đủ 14 tuổi trong kỳ này', 'Nhắc gia đình làm thẻ căn cước', 'data-a="du14"', '');
  const tg = (c) => [bc.nk[c]?.tang.length || 0, bc.nk[c]?.giam.length || 0], [a1, a2] = tg('TT'), t2 = ['TNT', 'TNX', 'TTX'].reduce((s, c) => [s[0] + tg(c)[0], s[1] + tg(c)[1]], [0, 0]);
  const nay = homNay(), tuoiNhom = [['Dưới 6 tuổi', 0, 5], ['6 đến 13', 6, 13], ['14 đến 17', 14, 17], ['18 đến 59', 18, 59], ['60 đến 79', 60, 79], ['Từ 80 tuổi', 80, 200]].map(([t, a, b]) => { const x = S.p.filter(p => p.tt === 'o' && !p.vang && p.ns && tuoi(p.ns, nay) >= a && tuoi(p.ns, nay) <= b); return [t, x.length, x.filter(p => p.gt === 'Nữ').length, a, b]; });
  return `<div class="hai-cot"><div class="chong">
  <section class="tong" aria-label="Đang cư trú"><div class="lon"><div><b>${so(n.nk.TT - vang + tamNK + cdkN)}</b> <span>nhân khẩu đang cư trú</span></div><div><b>${so((n.ho.TT || 0) - hoV + tamHo + cdkH)}</b> <span>hộ</span></div></div>
  <div class="ba"><button data-a="locNg" data-l="TT"><b>${so(n.nk.TT)}</b><span>thường trú, ${so(n.ho.TT)} hộ<br>${so(vang)} người ở nơi khác</span></button><button data-a="locNg" data-l="TAM"><b>${so(tamNK + bc.khongRo.length)}</b><span>tạm trú<br>${so(tamHo)} hộ</span></button><button data-a="locNg" data-l="CDK"><b>${so(cdkN)}</b><span>chưa đủ điều kiện đăng ký</span></button></div></section>
  <div class="tim">${bt('tim')}<input type="search" placeholder="Tìm tên, số nhà, số định danh, điện thoại" aria-label="Tìm nhân khẩu" data-i="timNhanh" enterkeyhint="search"></div><div id="tim-nhanh"></div>
  <section class="khoi"><div class="t"><h2>Việc cần làm</h2></div><div class="viec">${viec.length ? viec.map(([sl, t, p, a, m]) => `<button ${a}><span><b>${h(t)}</b><br><span class="nho mo">${h(p)}</span></span><span class="sl ${m}">${sl === '' ? '' : so(sl)}</span><span class="mo2">${bt('toi')}</span></button>`).join('') : '<div class="trong">Không có việc nào đang chờ.</div>'}</div></section></div>
  <div class="chong"><section class="khoi"><div class="t"><h2>Kỳ ${tenKy(ky)}</h2><span class="nho mo">${hienNgay(bc.tu)} đến ${hienNgay(bc.den)}</span></div>
  <table class="sl"><thead><tr><th></th><th>Tăng</th><th>Giảm</th></tr></thead><tbody><tr><td>Thường trú</td><td>${a1}</td><td>${a2}</td></tr><tr><td>Tạm trú</td><td>${t2[0]}</td><td>${t2[1]}</td></tr><tr><td>Số lượt biến động đã ghi</td><td></td><td>${bc.bienDong.filter(e => LOAI[e.loai].nhom).length}</td></tr></tbody></table>
  <div class="n nut-hang"><button class="nut chinh" data-a="ghiBD">${bt('cong')} Ghi biến động</button><button class="nut" data-a="tab" data-t="bc">Xem báo cáo</button></div></section>
  <section class="khoi"><div class="t"><h2>Độ tuổi người đang ở tại khu phố</h2></div><table class="sl"><thead><tr><th></th><th>Nữ</th><th>Tổng</th></tr></thead><tbody>${tuoiNhom.map(x => `<tr><td>${x[0]}</td><td>${so(x[2])}</td><td><button data-a="locTuoi" data-tu="${x[3]}" data-den="${x[4]}">${so(x[1])}</button></td></tr>`).join('')}</tbody></table></section></div></div>`;
};
sauVe.tong = () => { KHO.tt().then(t => { const c = t.saoLuu ? Math.floor((Date.now() - t.saoLuu) / 864e5) : 99, g = $('.viec'); if (c >= 7 && g && V.tab === 'tong') g.insertAdjacentHTML('beforeend', `<button data-a="tab" data-t="sl"><span><b>Sao lưu dữ liệu</b><br><span class="nho mo">${t.saoLuu ? `Lần gần nhất cách đây ${c} ngày` : 'Máy này chưa sao lưu lần nào'}</span></span><span></span><span class="mo2">${bt('toi')}</span></button>`); }).catch(() => {}); };

/* ── Nhân khẩu ── */
MAN.nguoi = () => {
  const c = {}; for (const k in LOC) c[k] = S.p.filter(LOC[k][1]).length;
  const a = V.adv, soLoc = [a.gt, a.tu || a.den, a.duong, a.pv, a.ng, a.xep].filter(Boolean).length;
  return `<div class="tim">${bt('tim')}<input type="search" id="o-tim" value="${h(V.tim)}" placeholder="Tìm tên, số nhà, số định danh, điện thoại" aria-label="Tìm nhân khẩu" data-i="tim" enterkeyhint="search"></div>
  <div class="the-hang" style="margin-top:10px"><button class="the" data-a="moLoc" aria-pressed="${!!soLoc}">Bộ lọc${soLoc ? ' (' + soLoc + ')' : ''}</button>${Object.keys(LOC).filter(k => c[k] || k === V.loc).map(k => `<button class="the" data-a="locNg" data-l="${k}" aria-pressed="${V.loc === k}">${LOC[k][0]} <span class="so">${so(c[k])}</span></button>`).join('')}</div><div id="ds-ng"></div>`;
};
function veDsNg() {
  const o = $('#ds-ng'); if (!o) return; const ds = dsNguoi(), a = V.adv, ghi = a.ngTen ? ` · ${h(a.ngTen)}` : '';
  o.innerHTML = `<div class="dem"><span><b class="so">${so(ds.length)}</b> người${ghi}${a.ng || a.gt || a.tu || a.den || a.duong || a.pv ? ' · <button class="lk" data-a="boLoc">Bỏ lọc</button>' : ''}</span><span class="nut-hang"><button class="nut gon" data-a="xuatLoc">Xuất Excel</button><button class="nut gon chinh" data-a="themNg">${bt('cong')} Thêm</button></span></div>
  ${ds.length ? `<div class="ds rong">${ds.slice(0, V.sl).map(p => dongNg(p)).join('')}</div>${ds.length > V.sl ? `<div class="trong"><button class="nut" data-a="themNua">Xem thêm ${so(Math.min(60, ds.length - V.sl))} người</button></div>` : ''}` : trong('Không có ai khớp. Thử gõ ít chữ hơn hoặc bỏ bớt bộ lọc.')}`;
}
sauVe.nguoi = veDsNg;

/* ── Hộ và nhà ── */
MAN.ho = () => `<div class="tim">${bt('tim')}<input type="search" value="${h(V.hoTim)}" placeholder="Tìm số nhà, tên chủ hộ, số hồ sơ cư trú" aria-label="Tìm hộ" data-i="timHo" enterkeyhint="search"></div>
  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:10px"><div class="chon3" role="tablist"><button role="tab" data-a="hoKieu" data-k="nha" aria-selected="${V.hoKieu === 'nha'}">Theo nhà</button><button role="tab" data-a="hoKieu" data-k="ho" aria-selected="${V.hoKieu === 'ho'}">Theo hộ</button></div>
  <select data-i="hoDuong" aria-label="Đường"><option value="">Tất cả các đường</option>${dsDuong().map(d => `<option value="${h(d.k)}" ${V.hoDuong === d.k ? 'selected' : ''}>${h(d.ten)} (${d.n})</option>`).join('')}</select></div><div id="ds-ho"></div>`;
const songHo = id => (CM().theoHo.get(id) || []).filter(p => p.tt === 'o');
function veDsHo() {
  const o = $('#ds-ho'); if (!o) return; const c = CM(), q = khongDau(V.hoTim).split(' ').filter(Boolean);
  const khop = x => { const s = khongDau([x.dc, x.so, x.chu, N.tenChuHo(c, x)].join(' ')); return q.every(t => s.includes(t)); };
  if (V.hoKieu === 'nha') {
    let ds = [...c.theoNha.values()].map(n => ({ ...n, ho: n.ho.filter(x => songHo(x.id).length) })).filter(n => n.ho.length && (!V.hoDuong || khongDau(n.duong) === V.hoDuong) && (!q.length || n.ho.some(khop)));
    ds.sort((a, b) => khongDau(a.duong).localeCompare(khongDau(b.duong)) || N.soSanhSo(a.so, b.so));
    o.innerHTML = `<div class="dem"><span><b class="so">${so(ds.length)}</b> số nhà</span></div><div class="ds">${ds.slice(0, V.hoSl).map(n => { const p = n.ho.flatMap(x => songHo(x.id)), d = k => p.filter(x => x.dien === k).length, v = p.filter(x => x.vang).length; return `<button class="d" data-a="xemNha" data-k="${h(n.khoa)}"><span class="ten">${h((n.so + ' ' + n.duong).trim())}</span><span class="nho mo so">${n.ho.length} hộ</span><span class="p">${[d('TT') && `${d('TT')} thường trú${v ? ` (${v} ở nơi khác)` : ''}`, d('TAM') && `${d('TAM')} tạm trú`, d('CDK') + d('KB') && `${d('CDK') + d('KB')} chưa đủ điều kiện`, d('NN') && `${d('NN')} nước ngoài`].filter(Boolean).join(' · ')}</span></button>`; }).join('')}</div>${ds.length > V.hoSl ? '<div class="trong"><button class="nut" data-a="themHo">Xem thêm</button></div>' : ''}`;
  } else {
    let ds = S.h.filter(x => songHo(x.id).length && (!V.hoDuong || khongDau(N.tachNha(x.dc).duong) === V.hoDuong) && (!q.length || khop(x)));
    ds = ds.map(x => [N.tachNha(x.dc), x]).sort((a, b) => khongDau(a[0].duong).localeCompare(khongDau(b[0].duong)) || N.soSanhSo(a[0].so, b[0].so)).map(a => a[1]);
    o.innerHTML = `<div class="dem"><span><b class="so">${so(ds.length)}</b> hộ</span></div><div class="ds">${ds.slice(0, V.hoSl).map(x => dongHo(x)).join('')}</div>${ds.length > V.hoSl ? '<div class="trong"><button class="nut" data-a="themHo">Xem thêm</button></div>' : ''}`;
  }
}
const dongHo = x => { const a = songHo(x.id), v = a.filter(p => p.vang).length, t = N.tenChuHo(CM(), x); return `<button class="d" data-a="xemHo" data-id="${x.id}"><span class="ten">${t ? h(t) : '<span class="xau">Chưa có chủ hộ</span>'}</span><span class="nh"><span class="dien ${x.loai}">${{ TT: 'Thường trú', TAM: 'Tạm trú', CDK: 'Chưa đủ ĐK', KB: 'Khai báo', NN: 'Nước ngoài' }[x.loai]}</span></span><span class="p"><b>${h(x.dc)}</b> · ${a.length} người${v ? `, ${v} ở nơi khác` : ''}${x.so ? ` · HS ${h(x.so)}` : ''}</span></button>`; };
sauVe.ho = veDsHo;

/* ── Biến động ── */
const NHOM = ['Thường trú tăng', 'Thường trú giảm', 'Tạm trú', 'Chưa đăng ký cư trú', 'Đi, về và tạm vắng', 'Hộ và thông tin', 'Người nước ngoài'];
MAN.bd = () => {
  const ky = V.bdKy || (V.bdKy = kyNay()), k = N.khoangKy(ky, S.cd.ngayChot);
  const ds = S.e.filter(e => (e.ky || '') === ky || (V.bdKy === 'goc' && !e.ky)).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.t - a.t);
  return `<div class="khoi"><div class="t"><button class="nut-tron" data-a="bdKy" data-n="-1" aria-label="Kỳ trước">${bt('lui')}</button><div style="text-align:center;flex:1"><h2>Kỳ ${tenKy(ky)}</h2><div class="nho mo">${hienNgay(k.tu)} đến ${hienNgay(k.den)}${S.k[ky]?.chot ? ' · đã chốt' : ''}</div></div><button class="nut-tron" data-a="bdKy" data-n="1" aria-label="Kỳ sau">${bt('toi')}</button></div></div>
  <div class="dem"><span><b class="so">${ds.length}</b> lượt ghi</span><button class="nut chinh" data-a="ghiBD">${bt('cong')} Ghi biến động</button></div>
  ${ds.length ? `<div class="ds">${ds.map(dongBD).join('')}</div>` : trong('Kỳ này chưa ghi biến động nào.<br>Mỗi khi có người sinh, mất, chuyển đến, chuyển đi, đăng ký hay hết tạm trú, bạn ghi vào đây; báo cáo cuối kỳ sẽ tự ra số.')}`;
};
const tenNg = id => CM().p.get(id)?.ten || 'Người đã bị xóa khỏi danh sách';
const dongBD = e => { const n = e.ng.map(x => tenNg(x[0])), hd = e.h[0] && CM().h.get(e.h[0][0]); return `<button class="d" data-a="xemBD" data-id="${e.id}"><span class="ten">${h(LOAI[e.loai]?.ten || e.loai)}</span><span class="nho mo so">${hienNgay(e.ngay)}</span><span class="p">${n.length ? h(n.slice(0, 3).join(', ')) + (n.length > 3 ? ` và ${n.length - 3} người nữa` : '') : h(hd?.dc || '')}</span>${e.pv || e.noi || e.gc ? `<span class="p">${h([PV[e.pv], e.noi, e.gc].filter(Boolean).join(' · '))}</span>` : ''}</button>`; };

/* ── Báo cáo ── */
let bcNho = null;
function layBC(ky) { const v = S.t + '|' + ky; if (!bcNho || bcNho.v !== v || bcNho.S !== S) bcNho = { v, S, b: N.soLieuBieu(S, ky, mau) }; return bcNho.b; }
MAN.bc = () => {
  const ky = V.ky || (V.ky = kyCanLam()), b = layBC(ky), bc = b.bc, chot = S.k[ky]?.chot, k = KIEM(), o = b.o.CT12;
  const cb = [];
  if (chot) { const s = S.k[ky].so.CT12, x = N.CONG_DON.filter(([d, c]) => (s[c + (d + 3)] || 0) !== (o[c + (d + 3)] || 0)); cb.push(`<div class="bao t"><b>Kỳ này đã chốt ngày ${new Date(chot).toLocaleDateString('vi-VN')}.</b> Muốn sửa số thì mở lại kỳ ở cuối trang.</div>`); if (x.length) cb.push(`<div class="bao n"><b>Có ${x.length} ô khác với lúc chốt</b> vì dữ liệu của kỳ này đã thay đổi sau khi chốt.</div>`); }
  if (bc.khongRo.length) cb.push(`<div class="bao x"><b>${bc.khongRo.length} người tạm trú chưa rõ nơi thường trú</b> nên chưa vào cột nào của biểu. <button class="lk" data-a="nhomLoi" data-k="thieuNguon">Xem và bổ sung</button></div>`);
  if (b.canhBao.length) cb.push(`<div class="bao x"><b>${b.canhBao.length} ô "Kỳ này" không khớp danh sách</b> do có số được sửa tay: ${b.canhBao.slice(0, 5).map(x => `ô ${x.o} biểu ghi ${so(x.bieu)}, danh sách có ${so(x.that)}`).join('; ')}.</div>`);
  if (bc.dinhChinh) cb.push(`<div class="bao n"><b>${bc.dinhChinh} lần đính chính dữ liệu</b> làm thay đổi số liệu và đang nằm trong cột tăng, giảm. Bấm vào số tăng, giảm để xem là ai.</div>`);
  if (k.trungCC.length) cb.push(`<div class="bao n"><b>${new Set(k.trungCC.map(x => CM().p.get(x.id)?.cc)).size} người đang bị đếm hai lần</b> vì có hai dòng cùng số định danh. <button class="lk" data-a="nhomLoi" data-k="trungCC">Xem</button></div>`);
  if (k.hetHan.length) cb.push(`<div class="bao n"><b>${k.hetHan.length} người tạm trú đã quá hạn</b> vẫn đang được tính. <button class="lk" data-a="nhomLoi" data-k="hetHan">Xem</button></div>`);
  const than = V.bcXem === 'tat' ? bcTomTat(b) : V.bcXem === 'mau' ? bcMau(b, ky) : bcNhap(b, ky);
  return `<div class="khoi"><div class="t"><button class="nut-tron" data-a="bcKy" data-n="-1" aria-label="Kỳ trước">${bt('lui')}</button><div style="text-align:center;flex:1"><h2>Báo cáo tháng ${tenKy(ky)}</h2><div class="nho mo">${hienNgay(bc.tu)} đến ${hienNgay(bc.den)}</div></div><button class="nut-tron" data-a="bcKy" data-n="1" aria-label="Kỳ sau">${bt('toi')}</button></div>
  <div class="n chong"><div class="bao b"><span>Đang cư trú: <b class="so">${so(o.E4)}</b> hộ, <b class="so">${so(o.H4)}</b> nhân khẩu, <b class="so">${so(o.N4)}</b> nữ, <b class="so">${so(o.Q4)}</b> người từ đủ 14 tuổi.</span></div><div class="nut-hang"><button class="nut chinh" data-a="xuatBC">${bt('luu')} Xuất Excel báo cáo</button><button class="nut" data-a="xuatBD">Danh sách biến động</button></div></div></div>
  ${cb.length ? `<div class="chong" style="gap:8px;margin-top:12px">${cb.join('')}</div>` : ''}
  <div class="chon3" role="tablist" style="margin:14px 0">${[['tat', 'Tóm tắt'], ['mau', 'Theo mẫu'], ['nhap', 'Nhập số khác']].map(([v, t]) => `<button role="tab" data-a="bcXem" data-v="${v}" aria-selected="${V.bcXem === v}">${t}</button>`).join('')}</div>${than}
  <div class="khoi" style="margin-top:16px"><div class="n chong">${chot ? `<p>Kỳ ${tenKy(ky)} đã chốt, số "kỳ trước" của tháng sau lấy từ đây.</p><button class="nut" data-a="moKy">Mở lại kỳ ${tenKy(ky)}</button>` : `<p>Khi số liệu đã đúng và đã nộp báo cáo, bạn bấm chốt để giữ nguyên số của kỳ. Biến động ghi muộn sẽ tự tính sang kỳ sau.</p><button class="nut chinh" data-a="chotKy">Chốt kỳ ${tenKy(ky)}</button>`}</div></div>`;
};
function bcTomTat(b) {
  const o = b.o.CT12, r = (ten, c, d, l, t) => { const g = [0, 1, 2, 3].map(i => o[c + (d + i)] || 0); return `<tr><td>${ten}</td>${g.map((v, i) => `<td class="${i && !v ? 'k0' : ''}">${i && t ? `<button data-a="xemO" data-l="${l}" data-c="${t}" data-i="${i}" aria-label="${ten}, ${['', 'tăng', 'giảm', 'kỳ này'][i]}: ${v}">${so(v)}</button>` : so(v)}</td>`).join('')}</tr>`; };
  const bang = (t, ...n) => `<section class="khoi"><div class="t"><h2>${t}</h2></div><table class="sl"><thead><tr><th></th><th>Kỳ trước</th><th>Tăng</th><th>Giảm</th><th>Kỳ này</th></tr></thead><tbody>${n.join('')}</tbody></table></section>`;
  const nhom = t => `<tr class="nhom"><td colspan="5">${t}</td></tr>`;
  const bon = (d, c, m) => r('Hộ', c[0], d, 'ho', m) + r('Nhân khẩu', c[1], d, 'nk', m) + (c[2] ? r('Nữ', c[2], d, 'nk', m + '.nu') + r('Từ đủ 14 tuổi', c[3], d, 'nk', m + '.14') : '');
  const iv = [['C61', 'Trẻ mới sinh đăng ký thường trú', 'người'], ['E61', 'Chuyển đến thường trú từ ngoài tỉnh', 'người'], ['G61', 'Chuyển đến thường trú từ ngoài xã, trong tỉnh', 'người'], ['I61', 'Chuyển đến thường trú trong xã', 'người'], ['J61', 'Định cư ở nước ngoài về', 'người'], ['L61', 'Tách hộ', 'người'], ['O61', 'Xóa thường trú: chết, mất tích', 'người'], ['P61', 'Xóa thường trú: vắng từ 12 tháng', 'người'], ['Q61', 'Xóa thường trú: hủy bỏ đăng ký', 'người'], ['R61', 'Xóa thường trú: ra nước ngoài định cư', 'người'], ['S61', 'Xóa thường trú: quốc tịch', 'người'], ['T61', 'Xóa thường trú: không còn chỗ ở', 'người'], ['B68', 'Đăng ký tạm trú mới', 'người'], ['M68', 'Xóa đăng ký tạm trú', 'người'], ['U68', 'Gia hạn tạm trú', 'người'], ['G76', 'Khai báo thông tin cư trú', 'người'], ['I76', 'Điều chỉnh thông tin cư trú', 'người'], ['P76', 'Khai báo tạm vắng', 'người'], ['A76', 'Thông báo lưu trú', 'người'], ['M76', 'Xác nhận thông tin cư trú', 'lượt'], ['A85', 'Kiểm tra cư trú', 'lượt'], ['J85', 'Xử lý vi phạm', 'trường hợp']].filter(x => o[x[0]]);
  return `<div class="chong">${bang('Đăng ký thường trú', bon(14, 'BCDE', 'TT'))}
  ${bang('Không cư trú tại nơi thường trú', nhom('Đi ngoài tỉnh') + bon(14, 'JKLM', 'VNT'), nhom('Đi ngoài xã, trong tỉnh') + bon(14, 'NOPQ', 'VNX'), nhom('Trong xã') + bon(14, 'RSTU', 'VTX'))}
  ${bang('Đăng ký tạm trú', nhom('Ngoài tỉnh đến') + bon(24, 'FGIJ', 'TNT'), nhom('Ngoài xã, trong tỉnh đến') + bon(24, 'KLNO', 'TNX'), nhom('Trong xã') + bon(24, 'PQ', 'TTX'), nhom('Khai báo thông tin cư trú') + bon(24, 'ST', 'KB'))}
  ${bang('Chưa đăng ký thường trú, tạm trú', bon(36, 'ABDF', 'CDK'))}
  ${bang('Tạm vắng', r('Nhân khẩu', 'M', 36, 'nk', 'TV') + r('Nữ', 'O', 36, 'nk', 'TV.nu'))}
  <section class="khoi"><div class="t"><h2>Kết quả trong kỳ</h2></div>${iv.length ? `<table class="sl"><tbody>${iv.map(x => `<tr><td>${x[1]}</td><td>${so(o[x[0]])} ${x[2]}</td></tr>`).join('')}</tbody></table>` : '<div class="trong">Chưa có kết quả nào trong kỳ này.</div>'}</section></div>`;
}
const TENBIEU = { CT12: 'CT12', KV8: 'KV8', CV777: 'CV777' };
function bangMau(b, s, ky, sua, tu, den) {
  const k = mau['khung' + s] || (mau['khung' + s] = XL.khungMau(mau, s)), chu = N.chuTheoKy(S, ky, V.ngayLap), o = b.o[s], C = chu[s] || {}, W = s === 'KV8' ? 5.4 : 6.2;
  const cot = []; for (let c = 1; c <= k.cMax; c++) if (!k.an[c]) cot.push(Math.round((k.rong[c] || 9) * W));
  const kieu = { tu: 'tu', ct: 'ct', tay: 'tay', ke: 'ke', nhap: 'cho', khoa: 'kin' };
  return `<table style="width:${cot.reduce((a, c) => a + c, 0)}px"><colgroup>${cot.map(w => `<col style="width:${w}px">`).join('')}</colgroup>${k.hang.filter(r => !r.an && (!den || r.n >= tu && r.n <= den)).map(r => { let c = 1, x = ''; for (const e of r.o) { if (e.c > k.cMax) break; while (c < e.c) { if (!k.an[c] && !cheO(k, c, r.n)) x += '<td></td>'; c++; } const ref = s + '!' + e.ref, n = b.nguon[ref], v = C[e.ref] !== undefined ? C[e.ref] : n && n !== 'khoa' ? (o[e.ref] ?? '') : e.chu, so_ = n && C[e.ref] === undefined; x += `<td${e.rs > 1 ? ` rowspan="${e.rs}"` : ''}${e.cs > 1 ? ` colspan="${demCot(k, e.c, e.cs)}"` : ''} class="${[e.vien && 'v', e.giua && 'g', e.dam && 'dam', e.doc && 'doc', so_ && 'nhap ' + kieu[n]].filter(Boolean).join(' ')}"${so_ && sua && n !== 'khoa' ? ` data-a="suaO" data-r="${ref}" tabindex="0"` : ''}><span>${typeof v === 'number' ? so(v) : h(v)}</span></td>`; c = e.c + e.cs; } return `<tr style="height:${Math.round(r.cao * 1.15)}px">${x}</tr>`; }).join('')}</table>`;
}
const cheO = (k, c, r) => k.che.has(N.cotChu(c) + r);
const demCot = (k, c, n) => { let d = 0; for (let i = c; i < c + n; i++) if (!k.an[i]) d++; return d; };
const bcMau = (b, ky) => `<div class="chong"><div class="dem" style="margin:0"><div class="chon3" style="min-width:230px">${Object.keys(TENBIEU).map(s => `<button data-a="bieu" data-s="${s}" aria-pressed="${V.bieu === s}">${TENBIEU[s]}</button>`).join('')}</div><button class="nut gon" data-a="inMau">${bt('in')} In</button></div>
  <div class="chu-giai"><span><i style="background:#eef4ee"></i>Tự tính</span><span><i style="background:#f4f1ea"></i>Công thức</span><span><i style="background:#fff3c4"></i>Sửa tay</span><span><i style="background:#e8eefb"></i>Lấy lại kỳ trước</span><span><i style="background:#fff"></i>Chờ nhập</span></div>
  <div class="mau">${bangMau(b, V.bieu, ky, 1)}</div><p class="nho mo">Bấm vào một ô số để sửa. ${V.bieu === 'KV8' ? 'Các ô gạch chéo thuộc nghiệp vụ mật: phần mềm không lưu, bạn điền trực tiếp vào file Excel sau khi xuất.' : ''}</p></div>`;
function bcNhap(b, ky) {
  const nh = new Map(), NHAN = { CT12: 'CT12', KV8: 'KV8', CV777: 'CV777' }, cong = new Set(N.CONG_DON.flatMap(([d, c]) => [0, 1, 2].map(i => 'CT12!' + c + (d + i))));
  for (const [s, r, n, khoa] of mau.o) { const ref = s + '!' + r; if (khoa || cong.has(ref) || b.nguon[ref] === 'tu' && !/^CT12![I-LR-U]36$/.test(ref)) continue; const d = +r.replace(/\D/g, ''), kt = s === 'CT12' && d >= 36 && d <= 38 ? { 36: 'kỳ trước', 37: 'tăng', 38: 'giảm' }[d] + ': ' : '', t = s === 'KV8' && d >= 110 && d <= 114 ? 'Lực lượng quần chúng: ' + ['Lực lượng tham gia bảo vệ ANTT ở cơ sở', 'Tự quản', 'Hòa giải', 'Liên gia tự quản', 'Tổ chức khác'][d - 110] : `${n[0]}`; const k = NHAN[s] + ' · ' + t; if (!nh.has(k)) nh.set(k, []); const nh1 = kt + (n.slice(s === 'KV8' && d >= 110 ? 0 : 1).filter(x => !/^trong đó$/i.test(x)).join(', ') || n[0]); nh.get(k).push([ref, nh1[0].toUpperCase() + nh1.slice(1)]); }
  const chu = (ref, t, goi) => `<label class="o"><span>${t}</span><textarea data-i="oChu" data-r="${ref}" placeholder="${h(goi)}">${h(N.giaTriTay(S, ky, ref) ?? (N.KE_THUA.test(ref) ? N.keThua(S, ky, ref) : '') ?? '')}</textarea></label>`;
  return `<div class="chong"><p class="mo nho">Các số này không nằm trong danh sách nhân khẩu nên bạn nhập tay. Số màu nhạt là lấy lại của kỳ trước, để nguyên nếu không đổi.</p>${[...nh].map(([k, ds]) => { const co = ds.filter(([r]) => b.nguon[r] === 'tay').length; return `<details class="khoi" ${V.moNhom === k ? 'open' : ''} data-k="${h(k)}"><summary class="t" style="cursor:pointer"><h3>${h(k)}</h3><span class="nho mo">${co ? co + ' ô đã nhập' : ds.length + ' ô'}</span></summary>${ds.map(([r, t]) => { const n = b.nguon[r], v = n === 'tay' ? N.giaTriTay(S, ky, r) : ''; const [s, c] = r.split('!'); return `<label class="o-so"><span class="nho">${h(t)}</span><input type="text" inputmode="numeric" data-i="oSo" data-r="${r}" value="${h(v)}" placeholder="${n === 'ke' || n === 'tu' ? h(b.o[s][c] || 0) : '0'}"></label>`; }).join('')}</details>`; }).join('')}
  <section class="khoi"><div class="t"><h2>Phần chữ của KV8</h2></div><div class="n chong">${chu('KV8!A4', 'I. Tình hình an ninh, trật tự', 'Tình hình ANCT: …; tình hình TTXH: …')}${chu('KV8!A6', 'II. Tóm tắt công việc đã thực hiện', 'Mỗi việc một dòng, bắt đầu bằng dấu gạch')}${chu('KV8!A116', 'IV. Ý kiến đề xuất', 'Để trống nếu không có')}</div></section></div>`;
}

/* ── Kiểm tra dữ liệu ── */
MAN.kt = () => {
  const k = KIEM(), g = V.nhomLoi;
  if (g) {
    const a = k[g] || [];
    return `<button class="lk" data-a="nhomLoi" data-k="">Tất cả mục kiểm tra</button><h2 style="margin:10px 0 2px">${LOI[g][0]}</h2><p class="mo nho">${LOI[g][1]}</p><div class="dem"><span><b class="so">${so(a.length)}</b> trường hợp</span><button class="nut gon" data-a="xuatLoi" data-k="${g}">Xuất Excel</button></div>
    ${a.length ? `<div class="ds">${a.slice(0, V.sl).map(x => { if (x.ho) return dongHo(CM().h.get(x.ho)); const p = CM().p.get(x.id); return dongNg(p, `${dc(p)}${x.gc ? ' — ' + x.gc : ''}`); }).join('')}</div>${a.length > V.sl ? '<div class="trong"><button class="nut" data-a="themNua">Xem thêm</button></div>' : ''}` : trong('Không còn trường hợp nào.')}`;
  }
  const d = (m, t) => { const a = Object.keys(LOI).filter(x => LOI[x][2] === m && k[x].length); return a.length ? `<section class="khoi"><div class="t"><h2>${t}</h2></div><div class="viec">${a.map(x => `<button data-a="nhomLoi" data-k="${x}"><span><b>${LOI[x][0]}</b><br><span class="nho mo">${LOI[x][1]}</span></span><span class="sl ${m ? 'xau' : ''}">${so(k[x].length)}</span><span class="mo2">${bt('toi')}</span></button>`).join('')}</div></section>` : ''; };
  const s = d(1, 'Ảnh hưởng tới số liệu, nên xử lý trước') + d(0, 'Bổ sung dần khi rà soát tại hộ');
  return `<div class="chong">${s || trong('Dữ liệu sạch, không có mục nào cần xử lý.')}</div>`;
};

/* ── Nhập, xuất Excel ── */
MAN.xl = () => `<div class="hai-cot"><section class="khoi"><div class="t"><h2>Xuất danh sách ra Excel</h2></div><div class="viec">${[['so', 'Sổ danh sách hộ gia đình, nhân khẩu thường trú', 'Đủ 18 cột, chia theo từng hộ như file bạn đang dùng'], ['tam', 'Danh sách tạm trú', 'Có thời hạn, nơi thường trú, phạm vi'], ['cdk', 'Danh sách chưa đủ điều kiện đăng ký', ''], ['vang', 'Danh sách không cư trú tại nơi thường trú', 'Có nơi ở hiện tại và phạm vi'], ['ho', 'Danh sách chủ hộ', 'Mỗi hộ một dòng, có số người'], ['nam', 'Tổng hợp biến động theo tháng', 'Tăng, giảm từng tháng trong năm'], ['het', 'Toàn bộ dữ liệu', 'Tất cả danh sách trong một file']].map(([k, t, p]) => `<button data-a="xuatDS" data-k="${k}"><span><b>${t}</b>${p ? `<br><span class="nho mo">${p}</span>` : ''}</span><span></span><span class="mo2">${bt('luu')}</span></button>`).join('')}</div></section>
  <section class="khoi"><div class="t"><h2>Cập nhật từ file Excel</h2></div><div class="n chong"><p>Chọn file quản lý nhân khẩu của khu phố, hoặc một danh sách bất kỳ có dòng tiêu đề. Phần mềm so với dữ liệu đang có và cho bạn xem trước, không tự xóa ai.</p><label class="nut chinh" tabindex="0">${bt('len')} Chọn file Excel<input type="file" accept=".xlsx" hidden data-i="chonExcel"></label><p class="nho mo">Người chuyển đến, chuyển đi, sinh, mất nên ghi ở mục Biến động để báo cáo có đúng lý do.</p></div></section></div>`;

/* ── Sao lưu ── */
MAN.sl = () => `<div class="hai-cot"><section class="khoi"><div class="t"><h2>Sao lưu và chuyển sang máy khác</h2></div><div class="n chong"><p>File sao lưu đã được mã hóa, gửi qua Zalo hay USB đều được. Máy nhận mở bằng <b>mật khẩu của máy này</b>.</p><button class="nut chinh" data-a="saoLuu">${bt('luu')} Tạo file sao lưu</button><hr style="width:100%;border:0;border-top:1px solid var(--vien2)"><p>Nhận dữ liệu từ máy kia: phần mềm gộp hai bên, cái nào sửa sau thì giữ.</p><label class="nut" tabindex="0">${bt('len')} Chọn file sao lưu<input type="file" accept=".txt,.json,text/plain,application/json" hidden data-i="chonSL"></label></div></section>
  <section class="khoi"><div class="t"><h2>Bản tự lưu trên máy này</h2></div><div id="ban"></div><div class="n nho mo">Mỗi ngày làm việc phần mềm tự giữ một bản đầu ngày, tối đa 5 bản.</div></section></div>`;
sauVe.sl = async () => { const b = (await KHO.banTuDong()).reverse(), o = $('#ban'); if (o) o.innerHTML = b.length ? `<div class="viec">${b.map(k => `<button data-a="phucHoi" data-k="${k}"><span>Đầu ngày <b>${hienNgay(k.slice(4))}</b></span><span class="lk">Quay lại bản này</span><span></span></button>`).join('')}</div>` : '<div class="trong">Chưa có bản nào.</div>'; };

/* ── Cài đặt ── */
const CAI = [['tenKP', 'Tên khu phố'], ['soKP', 'Số của khu phố (để nhận ra trong địa chỉ)'], ['phuong', 'Phường'], ['tinh', 'Tỉnh, thành phố'], ['canBo', 'Họ tên cán bộ lập biểu'], ['lanhDao', 'Họ tên lãnh đạo ký'], ['tenNgan', 'Tên ghi ở biểu CV777']];
MAN.cd = () => { const c = S.cd; return `<div class="hai-cot"><section class="khoi"><div class="t"><h2>Địa bàn và báo cáo</h2></div><form class="n luoi" data-f="cai">${CAI.map(([k, t]) => `<label class="o ${['tinh', 'soKP', 'canBo', 'lanhDao'].includes(k) ? 'ca' : ''}"><span>${t}</span><input type="text" name="${k}" value="${h(c[k])}"></label>`).join('')}
  <label class="o"><span>Ngày chốt hằng tháng</span><input type="text" inputmode="numeric" name="ngayChot" value="${c.ngayChot}"></label><label class="o"><span>Nhắc trước hạn tạm trú (ngày)</span><input type="text" inputmode="numeric" name="nhacHan" value="${c.nhacHan}"></label>
  <label class="o ca"><span>Hộ không cư trú tại nơi thường trú</span><select name="cachHoVang"><option value="het" ${c.cachHoVang === 'het' ? 'selected' : ''}>Chỉ đếm hộ mà cả hộ đã đi</option><option value="tung" ${c.cachHoVang === 'tung' ? 'selected' : ''}>Đếm hộ có ít nhất một người đi (như file Excel cũ)</option></select></label>
  <label class="o ca"><span>Dòng chữ tên mẫu ở góc biểu CT12</span><textarea name="mauCT12">${h(c.mauCT12)}</textarea></label><label class="o ca"><span>Tự khóa sau số phút không dùng</span><input type="text" inputmode="numeric" name="khoaSau" value="${c.khoaSau}"></label><button class="nut chinh ca">Lưu cài đặt</button></form></section>
  <div class="chong"><section class="khoi"><div class="t"><h2>Mật khẩu của máy này</h2></div><form class="n chong" data-f="doiMK"><label class="o"><span>Mật khẩu đang dùng</span><input type="password" name="cu" autocomplete="current-password" required></label><label class="o"><span>Mật khẩu mới, ít nhất 8 ký tự</span><input type="password" name="moi" autocomplete="new-password" minlength="8" required></label><button class="nut">Đổi mật khẩu</button></form></section>
  <section class="khoi"><div class="t"><h2>Xóa dữ liệu khỏi máy này</h2></div><div class="n chong"><p>Dùng khi đổi máy hoặc cho người khác mượn máy. Nhớ tạo file sao lưu trước.</p><button class="nut xoa" data-a="xoaMay">Xóa dữ liệu trên máy này</button></div></section></div></div>`; };

/* ── Hướng dẫn ── */
MAN.hd = () => `<div class="chong" style="max-width:760px">${[['Mỗi khi có thay đổi', 'Vào <b>Biến động</b>, bấm <b>Ghi biến động</b>, chọn loại rồi chọn người. Cũng có thể mở người đó ra và bấm <b>Ghi biến động</b>. Ghi nhầm thì mở lại dòng đó và bấm <b>Hủy biến động</b>, mọi thứ trở về như trước.'], ['Cuối kỳ báo cáo', `Kỳ tháng tính từ ngày ${S.cd.ngayChot} tháng trước đến hết ngày ${S.cd.ngayChot - 1 || 'cuối tháng'} tháng này. Vào <b>Báo cáo</b>, xem các dòng cảnh báo, bấm vào số tăng, giảm để kiểm tên từng người. Vào <b>Nhập số khác</b> để điền lưu trú, kiểm tra, xử lý vi phạm. Sau đó <b>Xuất Excel báo cáo</b> và <b>Chốt kỳ</b>.`], ['Sửa thông tin sai', 'Mở người đó, bấm <b>Sửa thông tin</b>. Trước lần chốt kỳ đầu tiên, sửa chữa được coi là chỉnh số liệu gốc. Từ lần chốt sau, sửa chữa làm đổi số sẽ hiện thành <b>Đính chính dữ liệu</b> trong báo cáo.'], ['Dùng cả điện thoại và máy tính', 'Hai máy không tự nối với nhau. Làm xong ở máy này thì vào <b>Sao lưu, chuyển máy</b>, tạo file rồi gửi sang máy kia và chọn file đó để gộp.'], ['Tìm nhanh', 'Gõ không dấu cũng được: <b>tran van</b>, <b>1234/56</b>, mấy số cuối căn cước, hay số điện thoại. Ghép được: <b>nguyen quang trung</b>.'], ['Giữ an toàn', 'Dữ liệu chỉ nằm trên máy này và luôn được mã hóa. Quên mật khẩu thì không ai mở được, chỉ có thể nhận lại từ file sao lưu hoặc mã kích hoạt.']].map(([t, n]) => `<section class="khoi"><div class="t"><h2>${t}</h2></div><div class="n">${n}</div></section>`).join('')}</div>`;

/* ───────── Lớp chi tiết ───────── */
const dong = (t, v) => v ? `<dt>${t}</dt><dd>${v}</dd>` : '';
function lopNguoi(d) {
  const p = CM().p.get(d.id); if (!p) return dauLop('Không còn trong danh sách') + '<div class="nd"></div>';
  const x = hoCua(p), nha = (CM().theoHo.get(p.hoId) || []).filter(q => q.id !== p.id && q.tt === 'o'), ls = S.e.filter(e => e.ng.some(n => n[0] === p.id)).sort((a, b) => b.t - a.t), l = N.loiSoDinhDanh(p), thieu = [!p.ns && 'ngày sinh', !p.cc && 'số định danh', !p.qh && p.dien === 'TT' && 'quan hệ với chủ hộ', !p.sdt && 'điện thoại', !p.nghe && 'nghề nghiệp', !p.que && 'quê quán', !p.dt && 'dân tộc'].filter(Boolean);
  const canh = Object.keys(LOI).filter(k => k !== 'thieuQH' && KIEM()[k].some(y => y.id === p.id)).map(k => [k, KIEM()[k].find(y => y.id === p.id).gc]);
  return `${dauLop(h(p.ten), p.ns ? `${tuoi(p.ns)} tuổi, ${p.gt === 'Nữ' ? 'nữ' : 'nam'}` : '')}<div class="nd chong"><div class="nut-hang" style="align-items:center">${chip(p)}</div>
  ${canh.map(([k, g]) => `<div class="bao ${LOI[k][2] ? 'x' : 'n'}"><b>${LOI[k][0]}</b>${g ? `<span>${h(g)}</span>` : ''}<span class="nut-hang">${k === 'trungCC' ? `<button class="lk" data-a="xoaTrung" data-id="${p.id}">Đây là dòng thừa, bỏ đi</button>` : ''}${['saiCC', 'thieuCC', 'trungTen', 'trungCC', 'quaDai', 'tuoiCao', 'raDiaChi', 'lechPV'].includes(k) ? `<button class="lk" data-a="boQua" data-id="${p.id}" data-k="${k}">Đã kiểm tra, không nhắc nữa</button>` : ''}</span></div>`).join('')}
  <div class="nut-hang">${p.tt === 'o' ? `<button class="nut chinh" data-a="ghiBD" data-id="${p.id}">Ghi biến động</button>` : ''}<button class="nut" data-a="suaNg" data-id="${p.id}">Sửa thông tin</button>${p.sdt ? `<a class="nut" href="tel:${h(p.sdt)}" style="text-decoration:none;color:inherit">${bt('goi')} ${h(p.sdt)}</a>` : ''}</div>
  <section class="khoi"><dl class="tt-ds n" style="margin:0">${dong('Ngày sinh', h(hienNgay(p.ns)))}${dong('Số định danh', p.cc ? `<button class="lk so" data-a="hienSo">${h(cheSo(p.cc))}</button>${l ? `<div class="nho xau">${h(l)}</div>` : ''}` : '')}${dong('Diện', DIEN[p.dien])}${dong('Quan hệ với chủ hộ', h(p.qh))}${dong(p.dien === 'TAM' ? 'Nơi tạm trú' : 'Địa chỉ', h(x?.dc))}
  ${dong('Đang ở tại', p.vang ? `${h(p.noHT || 'chưa rõ')}<div class="nho mo">${PV[p.vang]}${p.vangTu ? ', từ ' + hienNgay(p.vangTu) : ''}</div>` : h(p.noHT))}${p.dien === 'TAM' ? dong('Nơi thường trú', p.noTT ? `${h(p.noTT)}<div class="nho mo">${PV[p.nguon] || '<span class="xau">chưa rõ phạm vi</span>'}</div>` : '<span class="xau">Chưa có</span>') + dong('Tạm trú', `${hienNgay(p.tu)} đến ${hienNgay(p.han) || 'chưa rõ'}`) : ''}${dong('Ngày đăng ký thường trú', p.dien === 'TT' ? hienNgay(p.ndk) : '')}${p.dien !== 'TAM' && p.dien !== 'TT' ? dong('Ở từ ngày', hienNgay(p.tu)) + dong('Nơi ở trước', h(p.noTruoc)) : ''}
  ${p.tv ? dong('Tạm vắng', `Điểm ${h(p.tv.diem)}, từ ${hienNgay(p.tv.tu)}${p.tv.den ? ' đến ' + hienNgay(p.tv.den) : ''}${p.tv.noi ? `<div class="nho mo">${h(p.tv.noi)}</div>` : ''}`) : ''}${dong('Cha', h(p.cha))}${dong('Mẹ', h(p.me))}${dong('Quê quán', h(p.que))}${dong('Dân tộc', h(p.dt))}${dong('Tôn giáo', h(p.tg))}${dong('Quốc tịch', h(p.qt))}${dong('Nghề nghiệp, nơi làm việc', h(p.nghe))}${dong('Diện đặc biệt', (p.dac || []).map(k => DAC[k]).join(', '))}${p.tt === 'xoa' ? dong('Đã xóa', `${h(LOAI[p.lyDoXoa]?.ten || (p.lyDoXoa === 'TRUNG' ? 'Dòng trùng' : 'Không rõ lý do'))}${p.ngayXoa ? ', ' + hienNgay(p.ngayXoa) : ''}${p.noDen ? `<div class="nho mo">${h(p.noDen)}</div>` : ''}`) : ''}${dong('Khu phố khác', h(p.kpKhac))}${dong('Ghi chú', h(p.gc))}</dl></section>
  ${thieu.length ? `<p class="nho mo">Chưa có: ${thieu.join(', ')}.</p>` : ''}
  ${x ? `<section class="khoi"><div class="t"><h3>Cùng hộ</h3><button class="lk nho" data-a="xemHo" data-id="${x.id}">Mở hộ</button></div>${nha.length ? `<div class="ds" style="border:0;border-radius:0">${nha.map(q => `<button class="d" data-a="xemNg" data-id="${q.id}"><span class="ten">${h(q.ten)}</span><span class="nho mo">${h(q.qh || '')}</span><span class="p">${hienNgay(q.ns)}${q.vang ? ' · ở nơi khác' : ''}</span></button>`).join('')}</div>` : '<div class="n mo nho">Không còn ai khác.</div>'}</section>` : ''}
  ${ls.length ? `<section class="khoi"><div class="t"><h3>Lịch sử thay đổi</h3></div><div class="ds" style="border:0;border-radius:0">${ls.map(dongBD).join('')}</div></section>` : ''}
  ${p.tt !== 'o' ? `<button class="nut" data-a="khoiPhuc" data-id="${p.id}">Đưa lại vào danh sách đang quản lý</button>` : ''}</div>`;
}
function lopHo(d) {
  const x = CM().h.get(d.id); if (!x) return dauLop('Không còn hộ này') + '<div class="nd"></div>';
  const a = CM().theoHo.get(x.id) || [], s = a.filter(p => p.tt === 'o'), cu = a.filter(p => p.tt !== 'o'), n = CM().theoNha.get(N.tachNha(x.dc).khoa), cung = (n?.ho || []).filter(y => y.id !== x.id && songHo(y.id).length), k = KIEM();
  const canh = ['khongChu', 'nhieuChu'].filter(m => k[m].some(y => y.ho === x.id));
  return `${dauLop(h(N.tenChuHo(CM(), x) || 'Hộ chưa có chủ hộ'), h(x.dc))}<div class="nd chong">${canh.map(m => `<div class="bao x"><b>${LOI[m][0]}</b><button class="lk" data-a="ghiBD" data-l="DC-CHU" data-ho="${x.id}">Chọn chủ hộ</button></div>`).join('')}
  <div class="nut-hang"><button class="nut chinh" data-a="ghiBD" data-ho="${x.id}">Ghi biến động</button><button class="nut" data-a="suaHo" data-id="${x.id}">Sửa hộ</button><button class="nut" data-a="inHo" data-id="${x.id}">${bt('in')} In</button></div>
  <section class="khoi"><dl class="tt-ds n" style="margin:0">${dong('Địa chỉ', h(x.dc))}${dong('Số hồ sơ cư trú', h(x.so))}${dong('Diện', DIEN[x.loai])}${dong('Tổ dân phố', h(x.to))}${dong('Loại nhà', h(x.nha))}${dong('Số người', `${s.length}${s.some(p => p.vang) ? `, đang ở ${s.filter(p => !p.vang).length}` : ''}`)}${dong('Ghi chú', h(x.gc))}${x.ul ? dong('Lưu ý', 'Gom theo địa chỉ, chưa chắc là một hộ') : ''}</dl></section>
  <div class="ds">${s.map(p => `<button class="d" data-a="xemNg" data-id="${p.id}"><span class="ten">${h(p.ten)}</span>${chip(p)}<span class="p"><b>${h(p.qh || 'chưa ghi quan hệ')}</b> · ${hienNgay(p.ns)} · ${h(p.gt)}</span></button>`).join('')}</div>
  <button class="nut" data-a="themNg" data-ho="${x.id}">${bt('cong')} Thêm người vào hộ</button>
  ${cung.length ? `<section class="khoi"><div class="t"><h3>Hộ khác cùng số nhà</h3></div><div class="ds" style="border:0;border-radius:0">${cung.map(dongHo).join('')}</div></section>` : ''}
  ${cu.length ? `<details class="khoi"><summary class="t" style="cursor:pointer"><h3>Đã xóa khỏi hộ</h3><span class="mo">${cu.length}</span></summary><div class="ds" style="border:0;border-radius:0">${cu.map(p => dongNg(p, LOAI[p.lyDoXoa]?.ten || 'Đã xóa')).join('')}</div></details>` : ''}</div>`;
}
function lopNha(d) { const n = CM().theoNha.get(d.k), a = (n?.ho || []).filter(x => songHo(x.id).length); return `${dauLop(h(n ? n.so + ' ' + n.duong : 'Nhà'), `${a.length} hộ, ${a.reduce((s, x) => s + songHo(x.id).length, 0)} người`)}<div class="nd chong">${a.map(x => `<section class="khoi"><div class="t"><h3>${h(N.tenChuHo(CM(), x) || 'Chưa có chủ hộ')}</h3><button class="lk nho" data-a="xemHo" data-id="${x.id}">Mở hộ</button></div><div class="ds" style="border:0;border-radius:0">${songHo(x.id).map(p => `<button class="d" data-a="xemNg" data-id="${p.id}"><span class="ten">${h(p.ten)}</span>${chip(p)}<span class="p">${h(p.qh || '')}${p.qh ? ' · ' : ''}${hienNgay(p.ns)} · ${h(p.gt)}</span></button>`).join('')}</div></section>`).join('')}<button class="nut" data-a="hoMoiTai" data-dc="${h(a[0]?.dc || '')}">${bt('cong')} Thêm hộ mới tại nhà này</button></div>`; }
function lopBD(d) {
  const e = S.e.find(x => x.id === d.id); if (!e) return dauLop('Đã hủy') + '<div class="nd"></div>';
  const L = LOAI[e.loai], TT = NHAP.TEN_TRUONG, xem = (k, v) => v === null || v === undefined ? '(trống)' : ['ns', 'tu', 'han', 'ndk'].includes(k) ? hienNgay(v) : PV[v] || (typeof v === 'object' ? '…' : String(v));
  const nhieu = e.ng.length > 60;
  return `${dauLop(h(L.ten), `Ngày ${hienNgay(e.ngay)}${e.ky ? ', tính vào kỳ ' + tenKy(e.ky) : ', chỉnh số liệu gốc'}`)}<div class="nd chong"><section class="khoi"><dl class="tt-ds n" style="margin:0">${dong('Số người', so(N.soNguoi(e)))}${dong('Tính số hộ', e.ho ? so(e.ho) : '')}${dong('Phạm vi', PV[e.pv])}${dong('Nơi đến hoặc đi', h(e.noi))}${dong('Lý do', h(e.lyDo))}${dong('Ghi chú', h(e.gc))}</dl></section>
  <div class="ds">${e.ng.slice(0, 60).map(([i, cu]) => { const p = CM().p.get(i); if (!p) return ''; const t = cu ? Object.keys(cu).filter(k => TT[k]).map(k => `${TT[k]}: ${xem(k, cu[k])} → ${xem(k, p[k])}`).join('; ') : 'Thêm mới vào danh sách'; return dongNg(p, t || dc(p)); }).join('')}</div>${nhieu ? `<p class="mo nho">Còn ${e.ng.length - 60} người nữa.</p>` : ''}
  <button class="nut xoa" data-a="huyBD" data-id="${e.id}">Hủy biến động này</button></div>`;
}

/* ───────── Biểu mẫu ───────── */
const oN = (ten, nhan, gt, c = {}) => `<label class="o ${c.ca ? 'ca' : ''}"><span>${nhan}${c.can ? ' <i>*</i>' : ''}</span><input type="text" name="${ten}" value="${h(gt)}" ${c.so ? 'inputmode="numeric"' : ''} ${c.ngay ? 'inputmode="numeric" placeholder="ngày/tháng/năm" data-i="oNgay" maxlength="10"' : ''} ${c.goi ? `placeholder="${h(c.goi)}"` : ''} ${c.ds ? `list="${c.ds}"` : ''} autocomplete="off"></label>`;
const oC = (ten, nhan, gt, ds, c = {}) => `<label class="o ${c.ca ? 'ca' : ''}"><span>${nhan}${c.can ? ' <i>*</i>' : ''}</span><select name="${ten}"><option value="">${h(c.trong || 'Chưa chọn')}</option>${ds.map(x => Array.isArray(x) ? x : [x, x]).map(([v, t]) => `<option value="${h(v)}" ${v === (gt ?? '') ? 'selected' : ''}>${h(t)}</option>`).join('')}</select></label>`;
const QH = ['Chủ hộ', 'Vợ', 'Chồng', 'Con', 'Con dâu', 'Con rể', 'Cha', 'Mẹ', 'Cháu', 'Cháu nội', 'Cháu ngoại', 'Anh', 'Chị', 'Em', 'Ông', 'Bà', 'Chắt', 'Cô', 'Chú', 'Bác', 'Dì', 'Cậu', 'Anh em họ', 'Người ở nhờ', 'Người thuê nhà', 'Khác'];
const qhDS = v => v && !QH.includes(v) ? [v, ...QH] : QH;
const DTOC = ['Kinh', 'Hoa', 'Khmer', 'Tày', 'Thái', 'Mường', 'Nùng', 'Ê Đê', 'Chăm', 'Khác'];
const docForm = f => { const o = {}; for (const e of f.elements) if (e.name && e.type !== 'file') { if (e.type === 'checkbox') { if (e.dataset.nhom) { (o[e.dataset.nhom] = o[e.dataset.nhom] || []); if (e.checked) o[e.dataset.nhom].push(e.value); } else o[e.name] = e.checked; } else o[e.name] = gon(e.value) === e.value.trim() ? e.value.trim() : e.value.trim(); } return o; };
function ngayTuO(s, ten, can) { s = gon(s); if (!s) { if (can) throw new Error(`Chưa nhập ${ten}`); return ''; } const d = N.docNgay(s); if (!d || (can === 2 && d.length === 4)) throw new Error(`${ten[0].toUpperCase() + ten.slice(1)} "${s}" không đúng. Gõ theo dạng 05/09/1986`); return d; }

function formNguoi(p, moi) {
  const d = p.dien;
  return `<div class="luoi">${oN('ten', 'Họ và tên', p.ten, { ca: 1, can: 1 })}${oN('ns', 'Ngày sinh', hienNgay(p.ns), { ngay: 1, can: moi })}${oC('gt', 'Giới tính', p.gt, ['Nam', 'Nữ'], { can: 1 })}${oN('cc', 'Số định danh (12 số)', p.cc, { so: 1 })}${oC('qh', 'Quan hệ với chủ hộ', p.qh, qhDS(p.qh))}${oN('sdt', 'Điện thoại', p.sdt, { so: 1 })}
  ${d === 'TT' && !moi ? oN('ndk', 'Ngày đăng ký thường trú', hienNgay(p.ndk), { ngay: 1 }) : ''}${d === 'TAM' ? (moi ? '' : oN('tu', 'Tạm trú từ ngày', hienNgay(p.tu), { ngay: 1 }) + oN('han', 'Đến ngày', hienNgay(p.han), { ngay: 1 })) + oN('noTT', 'Nơi thường trú', p.noTT, { ca: 1, goi: 'Số nhà, phường xã, tỉnh thành' }) + (moi ? '' : oC('nguon', 'Phạm vi nơi thường trú', p.nguon, Object.entries(PV), { ca: 1, trong: 'Tự nhận theo địa chỉ' })) : ''}
  ${(d === 'CDK' || d === 'KB') && !moi ? oN('tu', 'Ở từ ngày', hienNgay(p.tu), { ngay: 1 }) + oN('noTruoc', 'Nơi ở trước', p.noTruoc) : ''}${d === 'TT' && !moi ? oC('vang', 'Thực tế có ở đây không', p.vang, Object.entries(PV).map(([k, t]) => [k, 'Ở nơi khác: ' + t.toLowerCase()]), { trong: 'Đang ở đây', ca: 1 }) + oN('noHT', 'Nơi ở hiện tại (nếu ở nơi khác)', p.noHT, { ca: 1 }) : ''}
  ${oN('cha', 'Họ tên cha', p.cha)}${oN('me', 'Họ tên mẹ', p.me)}</div><details ${moi ? '' : 'open'} style="margin-top:14px"><summary class="lk" style="cursor:pointer;min-height:36px">Thông tin thêm</summary><div class="luoi" style="margin-top:10px">${oN('que', 'Quê quán', p.que, { ca: 1 })}${oN('dt', 'Dân tộc', p.dt, { ds: 'ds-dt' })}${oN('tg', 'Tôn giáo', p.tg, { goi: 'Không' })}${oN('nghe', 'Nghề nghiệp, nơi làm việc', p.nghe, { ca: 1 })}${oN('qt', 'Quốc tịch (nếu không phải Việt Nam)', p.qt, { ca: 1 })}${oN('gc', 'Ghi chú', p.gc, { ca: 1 })}<fieldset class="ca" style="border:0;padding:0;margin:0"><legend class="nho" style="font-weight:600;color:var(--chu2);padding:0">Diện đặc biệt</legend>${Object.entries(DAC).map(([k, t]) => `<label class="dau-tich"><input type="checkbox" name="dac_${k}" data-nhom="dac" value="${k}" ${(p.dac || []).includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></div></details><datalist id="ds-dt">${DTOC.map(x => `<option value="${x}">`).join('')}</datalist>`;
}
function docNguoi(o, moi) {
  const r = { ...o, ten: gon(o.ten).toUpperCase() }; if (!r.ten) throw new Error('Chưa nhập họ tên');
  r.ns = ngayTuO(o.ns, `ngày sinh của ${r.ten}`, moi); if (r.ns > homNay()) throw new Error('Ngày sinh ở tương lai'); if (!r.gt) throw new Error(`Chưa chọn giới tính của ${r.ten}`);
  r.cc = gon(o.cc).replace(/\s/g, ''); if (r.cc && !/^\d{9}$|^\d{12}$/.test(r.cc)) throw new Error('Số định danh phải đủ 12 chữ số (hoặc 9 số nếu là CMND cũ)');
  for (const k of ['ndk', 'tu', 'han']) if (k in o) r[k] = ngayTuO(o[k], { ndk: 'ngày đăng ký', tu: 'ngày bắt đầu', han: 'ngày hết hạn' }[k]);
  if ('noTT' in r && !r.nguon && r.noTT) { const v = N.phanLoaiNoiO(r.noTT, S.cd); r.nguon = v === 'O' ? 'TX' : v; }
  if (r.vang === '') r.vangTu = ''; if (!r.dac?.length) r.dac = '';
  return r;
}
const lopSuaNg = d => { const p = CM().p.get(d.id); return `${dauLop('Sửa thông tin', h(p.ten))}<form class="nd" data-f="suaNg" id="f-sua">${formNguoi(p)}<p class="nho mo" style="margin-top:14px">Chỉ dùng để sửa chỗ ghi sai hoặc bổ sung. Nếu người này vừa chuyển đi, về lại, gia hạn tạm trú… thì ghi ở Biến động để báo cáo đúng.</p></form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-sua">Lưu</button></div>`; };
const lopSuaHo = d => { const x = CM().h.get(d.id); return `${dauLop('Sửa hộ', h(x.dc))}<form class="nd luoi" data-f="suaHo" id="f-ho">${oN('dc', 'Địa chỉ', x.dc, { ca: 1, can: 1 })}${oN('so', 'Số hồ sơ cư trú', x.so)}${oN('to', 'Tổ dân phố', x.to)}${oC('nha', 'Loại nhà', x.nha, [...new Set([x.nha, 'Nhà ở của gia đình', 'Nhà cho thuê', 'Phòng trọ', 'Chung cư', 'Ở nhờ', 'Cơ sở kinh doanh', 'Khác'].filter(Boolean))], { ca: 1 })}${x.loai !== 'TT' ? oN('chu', 'Chủ hộ hoặc chủ nhà (nếu không có trong danh sách)', x.chu, { ca: 1 }) : ''}${oN('gc', 'Ghi chú', x.gc, { ca: 1 })}</form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-ho">Lưu</button></div>`; };

/* ── Ghi biến động ── */
function loaiHop(p, x) {       // loại biến động hợp với người hoặc hộ đang mở
  return Object.keys(LOAI).filter(k => { const L = LOAI[k]; if (!L.nhom || L.kieu === 'cung') return false; if (x) return L.kieu !== 'them' ? (!L.dien || songHo(x.id).some(q => q.dien === L.dien)) && (k !== 'KCT-' || songHo(x.id).some(q => q.vang)) && (k !== 'TV-' || songHo(x.id).some(q => q.tv)) : L.dien === x.loai; if (!p) return true;
    if (L.kieu === 'them') return p.dien !== L.dien && L.dien !== 'NN' && k !== 'TT+SINH' && k !== 'KBCT'; if (k === 'KCT+') return p.dien === 'TT' && !p.vang; if (k === 'KCT-') return !!p.vang; if (k === 'TV-') return !!p.tv; if (L.kieu === 'tamvang') return !p.tv && (p.dien === 'TT' || p.dien === 'TAM'); return !L.dien || L.dien === p.dien; });
}
const TEN_NGAN = { 'TT+SINH': 'Trẻ mới sinh', 'TT+DEN': 'Chuyển đến đăng ký thường trú', 'TT+NN': 'Người định cư ở nước ngoài về', 'TT-DI': 'Chuyển thường trú đi nơi khác', 'XTT-CHET': 'Chết, mất tích', 'XTT-12T': 'Vắng mặt từ 12 tháng trở lên', 'XTT-HUY': 'Hủy bỏ đăng ký thường trú', 'XTT-NN': 'Ra nước ngoài định cư', 'XTT-QT': 'Thôi, hủy, tước quốc tịch', 'XTT-CHO': 'Không còn chỗ ở hợp pháp', TACH: 'Tách hộ', 'KCT+': 'Đi khỏi, ở nơi khác', 'KCT-': 'Đã về lại', 'TAM+': 'Đăng ký tạm trú mới', 'XTAM-KHAC': 'Xóa tạm trú: chuyển đi, hết hạn', 'XTAM-CHET': 'Xóa tạm trú: chết, mất tích', 'XTAM-6T': 'Xóa tạm trú: vắng từ 6 tháng', 'XTAM-HUY': 'Xóa tạm trú: hủy bỏ đăng ký', 'XTAM-QT': 'Xóa tạm trú: quốc tịch', 'XTAM-CHO': 'Xóa tạm trú: không còn chỗ ở', GH: 'Gia hạn tạm trú', 'CDK+': 'Đến ở nhưng chưa đủ điều kiện đăng ký', 'CDK-': 'Không còn ở nữa (diện chưa đủ điều kiện)', KBCT: 'Khai báo thông tin về cư trú', 'KBCT-': 'Thôi khai báo thông tin cư trú', 'TV-a': 'Khai báo tạm vắng, điểm a', 'TV-b': 'Khai báo tạm vắng, điểm b', 'TV-c': 'Khai báo tạm vắng, điểm c', 'TV-d': 'Khai báo tạm vắng, điểm d', 'TV-': 'Kết thúc tạm vắng', 'DC-CHU': 'Thay đổi chủ hộ', 'DC-HT': 'Thay đổi thông tin hộ tịch', 'DC-DG': 'Đổi địa chỉ do điều chỉnh địa giới', 'NN+': 'Người nước ngoài đến ở', 'NN-': 'Người nước ngoài đi khỏi' };
const lopLoai = d => { const p = d.id && CM().p.get(d.id), x = d.ho && CM().h.get(d.ho), a = loaiHop(p, x); return `${dauLop('Ghi biến động', p ? h(p.ten) : x ? h(x.dc) : 'Chọn loại')}<div class="nd chong">${NHOM.map(n => { const b = a.filter(k => LOAI[k].nhom === n); return b.length ? `<section class="khoi"><div class="t"><h3>${n}</h3></div><div class="viec">${b.map(k => `<button data-a="chonLoai" data-l="${k}"><span><b>${TEN_NGAN[k]}</b>${LOAI[k].kieu === 'tamvang' ? `<br><span class="nho mo">${N.DIEM_TV[k.slice(3)]}</span>` : ''}</span><span></span><span class="mo2">${bt('toi')}</span></button>`).join('')}</div></section>` : ''; }).join('')}</div>`; };
/* d: {loai, chon:Set, moi:[], hoId, hoMoi, ...} giữ nguyên khi vẽ lại */
function lopBienDong(d) {
  const L = LOAI[d.loai], c = CM(), v = d.v, chon = [...d.chon].map(i => c.p.get(i)).filter(Boolean), ten = TEN_NGAN[d.loai];
  const pv = L.pv ? `<div class="o ca"><span class="nhan">${L.kieu === 'them' ? 'Từ đâu đến' : 'Đi đâu'} <i class="xau" style="font-style:normal">*</i></span><div class="chon3">${Object.entries(PV).map(([k, t]) => `<button type="button" data-a="pv" data-v="${k}" aria-pressed="${v.pv === k}">${t}</button>`).join('')}</div></div>` : '';
  const noi = L.pv || L.noi ? oN('noi', L.noi || (d.loai === 'TAM+' ? 'Nơi thường trú' : 'Nơi ở trước đó'), v.noi, { ca: 1, goi: 'Số nhà, phường xã, tỉnh thành' }) : '';
  const chonNg = (loc, nhan) => `<div class="ca chong" style="gap:8px"><span class="nhan nho" style="font-weight:600;color:var(--chu2)">${nhan} <span class="xau">*</span></span>${chon.length ? `<div class="ds">${chon.map(p => `<div class="d"><span class="ten">${h(p.ten)}</span><button type="button" class="nut-tron" style="width:36px;height:36px" data-a="boNg" data-id="${p.id}" aria-label="Bỏ ${h(p.ten)}">${bt('dong2')}</button><span class="p">${hienNgay(p.ns)} · ${h(dc(p))}</span></div>`).join('')}</div>` : ''}
    ${chon.length === 1 || d.ho ? caHo(d, chon, loc) : ''}<div class="tim">${bt('tim')}<input type="search" data-i="timChon" data-loc="${loc}" placeholder="${chon.length ? 'Thêm người khác' : 'Gõ tên hoặc số nhà'}" autocomplete="off" aria-label="Tìm người"></div><div class="kq-tim"></div></div>`;
  let t = '';
  if (L.kieu === 'them') {
    const x = d.hoId && c.h.get(d.hoId);
    t = pv + noi + (L.dien === 'TAM' ? oN('han', 'Thời hạn tạm trú đến ngày', v.han, { ngay: 1, ca: 1 }) : '') +
      `<div class="ca chong" style="gap:8px"><span class="nhan nho" style="font-weight:600;color:var(--chu2)">Vào hộ nào <span class="xau">*</span></span><div class="chon3"><button type="button" data-a="hoCach" data-v="cu" aria-pressed="${!d.hoMoi}">Hộ đã có</button><button type="button" data-a="hoCach" data-v="moi" aria-pressed="${!!d.hoMoi}">Lập hộ mới</button></div>
      ${d.hoMoi ? `<div class="luoi">${oN('hm_dc', 'Địa chỉ', d.hoMoi.dc, { ca: 1, can: 1, goi: '1234/56 Quang Trung, ' + S.cd.tenKP })}${oN('hm_so', 'Số hồ sơ cư trú', d.hoMoi.so)}${oN('hm_chu', 'Chủ hộ hoặc chủ nhà (nếu là người khác)', d.hoMoi.chu)}</div>` : `${x ? `<div class="ds"><div class="d"><span class="ten">${h(N.tenChuHo(c, x) || 'Chưa có chủ hộ')}</span><span class="dien ${x.loai}">${DIEN[x.loai]}</span><span class="p">${h(x.dc)} · ${songHo(x.id).length} người</span></div></div>` : ''}<div class="tim">${bt('tim')}<input type="search" data-i="timHoChon" data-dien="${L.dien}" placeholder="${x ? 'Chọn hộ khác' : 'Gõ số nhà hoặc tên chủ hộ'}" autocomplete="off" aria-label="Tìm hộ"></div><div class="kq-ho"></div>`}</div>
      ${d.loai !== 'TT+SINH' ? chonNg('co:' + L.dien, 'Người đã có trong danh sách khác (nếu có)').replace(' <span class="xau">*</span></span>', '</span>') : ''}
      ${chon.length ? `<div class="ca luoi">${chon.map(p => oC('qh_' + p.id, `Quan hệ: ${h(p.ten)}`, d.qh?.[p.id] ?? '', QH, { ca: 1 })).join('')}</div>` : ''}
      ${d.moi.map((m, i) => `<fieldset class="ca khoi" data-moi="${i}"><div class="t"><h3>Người mới ${d.moi.length > 1 ? i + 1 : ''}</h3>${d.moi.length > 1 || chon.length ? `<button type="button" class="lk nho" data-a="boMoi" data-i2="${i}">Bỏ</button>` : ''}</div><div class="n">${formNguoi({ ...m, dien: L.dien === 'TAM' ? 'x' : L.dien }, 1).replace(/ name="/g, ` name="m${i}_`)}</div></fieldset>`).join('')}<button type="button" class="nut ca" data-a="themMoi">${bt('cong')} Thêm người mới</button>`;
  } else if (L.kieu === 'chuho') {
    const x = d.hoId && c.h.get(d.hoId), a = x ? songHo(x.id) : [];
    t = x ? `<div class="ca"><div class="bao b"><b>${h(x.dc)}</b></div></div>${oC('chuMoi', 'Chủ hộ mới', v.chuMoi, a.map(p => [p.id, `${p.ten} (${hienNgay(p.ns)})`]), { ca: 1, can: 1 })}<div class="ca luoi">${a.map(p => oC('qh_' + p.id, `Quan hệ mới: ${h(p.ten)}`, d.qh?.[p.id] ?? (p.qh === 'Chủ hộ' ? '' : p.qh), qhDS(p.qh).filter(q => q !== 'Chủ hộ'), { ca: 1 })).join('')}</div>` : chonHo('');
  } else if (L.kieu === 'tach') {
    t = chonNg('TT', 'Những người tách ra') + (chon.length ? oC('chuMoi', 'Chủ hộ của hộ mới', v.chuMoi, chon.map(p => [p.id, p.ten]), { ca: 1, can: 1 }) + `<div class="ca luoi">${chon.map(p => oC('qh_' + p.id, `Quan hệ với chủ hộ mới: ${h(p.ten)}`, d.qh?.[p.id] ?? '', QH.slice(1), { ca: 1 })).join('')}</div>` : '') + oN('hm_so', 'Số hồ sơ cư trú mới', v.hm_so) + oN('hm_dc', 'Địa chỉ hộ mới', v.hm_dc || (chon[0] ? dc(chon[0]) : ''), { can: 1 });
  } else if (L.kieu === 'hotich') {
    t = chonNg('', 'Người thay đổi') + (chon.length === 1 ? `<div class="ca luoi">${oN('ht_ten', 'Họ và tên', v.ht_ten ?? chon[0].ten, { ca: 1 })}${oN('ht_ns', 'Ngày sinh', v.ht_ns ?? hienNgay(chon[0].ns), { ngay: 1 })}${oC('ht_gt', 'Giới tính', v.ht_gt ?? chon[0].gt, ['Nam', 'Nữ'])}${oN('ht_cha', 'Họ tên cha', v.ht_cha ?? chon[0].cha)}${oN('ht_me', 'Họ tên mẹ', v.ht_me ?? chon[0].me)}${oN('ht_dt', 'Dân tộc', v.ht_dt ?? chon[0].dt)}${oN('ht_cc', 'Số định danh', v.ht_cc ?? chon[0].cc, { so: 1 })}</div>` : '');
  } else if (L.kieu === 'diagioi') {
    const x = d.hoId && c.h.get(d.hoId); t = x ? `<div class="ca bao b"><b>${h(N.tenChuHo(c, x))}</b><span>Địa chỉ đang ghi: ${h(x.dc)}</span></div>${oN('dcMoi', 'Địa chỉ mới', v.dcMoi, { ca: 1, can: 1 })}` : chonHo('');
  } else {
    const loc = d.loai === 'KCT-' ? 'vang' : d.loai === 'TV-' ? 'tv' : L.dien || '';
    t = chonNg(loc, 'Người') + pv + noi + (L.kieu === 'giahan' ? oN('han', 'Thời hạn mới đến ngày', v.han, { ngay: 1, ca: 1, can: 1 }) : '') + (L.kieu === 'tamvang' ? oN('den', 'Hẹn về ngày', v.den, { ngay: 1, ca: 1 }) : '') + (L.kieu === 'bot' ? oN('lyDo', 'Giấy tờ, căn cứ', v.lyDo, { ca: 1, goi: 'Ví dụ: giấy chứng tử, thông báo chuyển đi' }) : '');
  }
  const nut = `<div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-bd">Ghi lại</button></div>`;
  return `${dauLop(h(ten), h(L.ten))}<form class="nd luoi" data-f="bienDong" id="f-bd">${oN('ngay', 'Ngày biến động', v.ngay ?? hienNgay(homNay()), { ngay: 1, can: 1 })}${oN('ho', 'Tính số hộ', v.ho, { so: 1, goi: 'Tự tính' })}${t}${oN('gc', 'Ghi chú', v.gc, { ca: 1 })}</form>${nut}`;
}
const chonHo = dien => `<div class="ca chong" style="gap:8px"><span class="nhan nho" style="font-weight:600;color:var(--chu2)">Chọn hộ</span><div class="tim">${bt('tim')}<input type="search" data-i="timHoChon" data-dien="${dien}" placeholder="Gõ số nhà hoặc tên chủ hộ" autocomplete="off" aria-label="Tìm hộ"></div><div class="kq-ho"></div></div>`;
function hopLoc(p, loc) { if (loc.startsWith('co:')) return p.dien !== loc.slice(3) || p.tt !== 'o'; if (p.tt !== 'o') return false; return loc === 'vang' ? !!p.vang : loc === 'tv' ? !!p.tv : !loc || p.dien === loc; }
function caHo(d, chon, loc) { const id = chon[0]?.hoId || d.ho, a = songHo(id).filter(p => !d.chon.has(p.id) && hopLoc(p, loc)); if (loc.startsWith('co:') || !a.length) return ''; return `<div class="khoi"><div class="t"><h3>Người cùng hộ</h3><button type="button" class="lk nho" data-a="caHo" data-ids="${a.map(p => p.id).join(',')}">Chọn cả hộ</button></div><div style="padding:0 14px">${a.map(p => `<label class="dau-tich"><input type="checkbox" data-i="tichNg" value="${p.id}"><span>${h(p.ten)} <span class="mo nho">${h(p.qh || '')}, ${hienNgay(p.ns)}</span></span></label>`).join('')}</div></div>`; }
/* Giữ lại những gì đã gõ trước khi vẽ lại biểu mẫu */
function giuForm(l) {
  const f = $('form', l.el), d = l.dl; if (!f) return; const o = docForm(f);
  d.qh = d.qh || {}; for (const k in o) {
    const m = k.match(/^m(\d+)_(.+)$/);
    if (k.startsWith('qh_')) d.qh[k.slice(3)] = o[k]; else if (m) { if (!m[2].startsWith('dac_')) (d.moi[m[1]] = d.moi[m[1]] || {})[m[2]] = m[2] === 'ns' ? (N.docNgay(o[k]) || o[k]) : o[k]; } else if (d.hoMoi && k.startsWith('hm_')) d.hoMoi[k.slice(3)] = o[k]; else d.v[k] = o[k];
  }
  $$('fieldset[data-moi]', f).forEach(s => { const i = +s.dataset.moi; if (d.moi[i]) d.moi[i].dac = $$('input[data-nhom=dac]:checked', s).map(x => x.value); });
}
const veLaiBD = f => { const l = lop[lop.length - 1]; giuForm(l); f(l.dl); veLop(l); };
function moGhi(loai, o) {
  const L = LOAI[loai], d = { loai, v: {}, chon: new Set(o.id ? [o.id] : []), moi: [], qh: {}, ho: o.ho, hoId: o.ho || (o.id && ['chuho', 'diagioi'].includes(L.kieu) ? CM().p.get(o.id).hoId : ''), khongTat: 1 };
  if (L.kieu === 'them') { if (!o.id) d.moi.push({}); if (o.hoMoi) d.hoMoi = { dc: o.hoMoi }; if (o.id && L.dien === 'TT') d.hoMoi = { dc: dc(CM().p.get(o.id)) }; }
  if (o.id && CM().p.get(o.id).noTT && loai === 'TT+DEN') { d.v.noi = CM().p.get(o.id).noTT; d.v.pv = CM().p.get(o.id).nguon; }
  if (loai === 'GH') d.v.ngay = hienNgay(homNay());
  if (loai === 'KCT-' && o.ho) for (const p of songHo(o.ho)) if (p.vang) d.chon.add(p.id);
  moLop(lopBienDong, d, 'rong');
}

/* ───────── Xuất tệp ───────── */
const cat = s => s.replace(/[\\/:*?"<>|]/g, '-');
async function giaoTep(ten, noi, kieu) {
  const b = new Blob([noi], { type: kieu }), f = typeof File === 'function' ? new File([b], ten, { type: kieu }) : null, gui = f && navigator.canShare && matchMedia('(pointer:coarse)').matches && navigator.canShare({ files: [f] });
  const tai = () => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = ten; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  if (!gui) { tai(); nhac('Đã tải: ' + ten); return; }
  moLop(() => `<div class="nd chong"><h2>File đã sẵn sàng</h2><p class="nho mo">${h(ten)}</p><button class="nut chinh" data-a="gui">Gửi qua Zalo, email…</button><button class="nut" data-a="tai">Lưu vào điện thoại</button></div>`, { gui() { navigator.share({ files: [f], title: ten }).then(() => dongLop(), () => {}); }, tai() { tai(); dongLop(); nhac('Đã lưu vào thư mục Tải về'); } }, 'nhoi');
}
const XLSX_ = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const C = (ten, rong, kieu) => ({ ten, rong, kieu });
function xepNha(ds) { const m = new Map(); const k = p => { if (!m.has(p.hoId)) m.set(p.hoId, N.tachNha(dc(p))); return m.get(p.hoId); }; return [...ds].sort((a, b) => { const x = k(a), y = k(b); return khongDau(x.duong).localeCompare(khongDau(y.duong)) || N.soSanhSo(x.so, y.so) || String(a.hoId).localeCompare(String(b.hoId)); }); }
function trangSo() {
  const hang = [], nhom = new Set(), a = S.h.filter(x => songHo(x.id).some(p => p.dien === 'TT')); let i = 0;
  a.map(x => [N.tachNha(x.dc), x]).sort((x, y) => khongDau(x[0].duong).localeCompare(khongDau(y[0].duong)) || N.soSanhSo(x[0].so, y[0].so)).forEach(([, x]) => {
    nhom.add(hang.length); hang.push([`Hộ gia đình/diện cư trú khác: Hộ gia đình     -     Số hồ sơ cư trú: ${x.so || ''}     -     Địa chỉ cư trú: ${x.dc}`]);
    for (const p of songHo(x.id).filter(p => p.dien === 'TT')) hang.push([++i, p.ten, p.qh || '', p.gt === 'Nữ' ? '' : hienNgay(p.ns), p.gt === 'Nữ' ? hienNgay(p.ns) : '', p.que || '', p.cc || '', p.dt || '', p.qt || 'Việt Nam', p.tg || '', p.nghe || '', p.den || '', p.vang ? `${p.noHT || ''}${p.vangTu ? ', từ ' + hienNgay(p.vangTu) : ''} (${PV[p.vang]})` : '', '', '', '', p.sdt || '', [p.vang ? 'Không thực tế cư trú' : 'Thực tế cư trú', p.gc].filter(Boolean).join('. ')]);
  });
  return { ten: 'Thường trú', nhom, loc: false, tieuDe: ['DANH SÁCH HỘ GIA ĐÌNH, NHÂN KHẨU THƯỜNG TRÚ', `${S.cd.tenKP}, Phường ${S.cd.phuong}. Lập ngày ${hienNgay(homNay())}`], cot: [C('TT', 6, 'giua'), C('Họ và tên', 28), C('Quan hệ với chủ hộ/ người đại diện', 13), C('Ngày sinh (Nam)', 12, 'giua'), C('Ngày sinh (Nữ)', 12, 'giua'), C('Quê quán', 20), C('Số định danh cá nhân', 16, 'so'), C('Dân tộc', 9), C('Quốc tịch', 10), C('Tôn giáo', 10), C('Nghề nghiệp, nơi làm việc', 20), C('Ở đâu đến', 22), C('Chuyển đi đâu', 30), C('Thái độ chính trị', 10), C('Thực tế sinh sống nhưng không đủ điều kiện', 14), C('Quan hệ xã hội cần chú ý', 12), C('Số điện thoại', 14, 'so'), C('Ghi chú', 30)], hang };
}
const trangTam = () => { const d = xepNha(S.p.filter(p => p.tt === 'o' && p.dien === 'TAM')); return { ten: 'Tạm trú', tieuDe: ['DANH SÁCH NHÂN KHẨU TẠM TRÚ', `${S.cd.tenKP}, Phường ${S.cd.phuong}. Lập ngày ${hienNgay(homNay())}`], cot: [C('STT', 6, 'giua'), C('Họ và tên', 28), C('Ngày sinh', 12, 'giua'), C('Giới tính', 8, 'giua'), C('Số định danh', 16, 'so'), C('Chủ hộ', 26), C('Quan hệ với chủ hộ', 12), C('Nơi tạm trú', 32), C('Từ ngày', 12, 'giua'), C('Thời hạn tạm trú', 12, 'giua'), C('Tình trạng', 16), C('Nơi thường trú', 44), C('Phạm vi', 18), C('Số điện thoại', 14, 'so'), C('Ghi chú', 24)], hang: d.map((p, i) => { const n = p.han ? N.cachNgay(homNay(), p.han) : null; return [i + 1, p.ten, hienNgay(p.ns), p.gt, p.cc, N.tenChuHo(CM(), hoCua(p)), p.qh, dc(p), hienNgay(p.tu), hienNgay(p.han), n === null ? 'Chưa rõ' : n < 0 ? 'Đã hết hạn' : n <= S.cd.nhacHan ? `Còn ${n} ngày` : 'Còn hạn', p.noTT, PV[p.nguon], p.sdt, p.gc]; }) }; };
const trangCDK = () => { const d = xepNha(S.p.filter(p => p.tt === 'o' && (p.dien === 'CDK' || p.dien === 'KB'))); return { ten: 'Chưa đủ điều kiện', tieuDe: ['DANH SÁCH THỰC TẾ CƯ TRÚ CHƯA ĐĂNG KÝ THƯỜNG TRÚ, TẠM TRÚ', `${S.cd.tenKP}, Phường ${S.cd.phuong}. Lập ngày ${hienNgay(homNay())}`], cot: [C('STT', 6, 'giua'), C('Họ và tên', 28), C('Ngày sinh', 12, 'giua'), C('Giới tính', 8, 'giua'), C('Số định danh', 16, 'so'), C('Nơi ở hiện nay', 34), C('Ngày đăng ký', 12, 'giua'), C('Diện', 24), C('Nơi ở trước', 28), C('Số điện thoại', 14, 'so'), C('Ghi chú', 30)], hang: d.map((p, i) => [i + 1, p.ten, hienNgay(p.ns), p.gt, p.cc, dc(p), hienNgay(p.tu), DIEN[p.dien], p.noTruoc, p.sdt, p.gc]) }; };
const trangVang = () => { const d = xepNha(S.p.filter(p => p.tt === 'o' && p.vang)); return { ten: 'Ở nơi khác', tieuDe: ['DANH SÁCH KHÔNG CƯ TRÚ TẠI NƠI ĐĂNG KÝ THƯỜNG TRÚ', `${S.cd.tenKP}, Phường ${S.cd.phuong}. Lập ngày ${hienNgay(homNay())}`], cot: [C('STT', 6, 'giua'), C('Họ và tên', 28), C('Ngày sinh', 12, 'giua'), C('Giới tính', 8, 'giua'), C('Số định danh', 16, 'so'), C('Chủ hộ', 26), C('Quan hệ với chủ hộ', 12), C('Số hồ sơ cư trú', 16), C('Nơi thường trú', 32), C('Nơi ở hiện tại', 44), C('Phạm vi', 18), C('Số điện thoại', 14, 'so')], hang: d.map((p, i) => [i + 1, p.ten, hienNgay(p.ns), p.gt, p.cc, N.tenChuHo(CM(), hoCua(p)), p.qh, hoCua(p)?.so, dc(p), p.noHT, PV[p.vang], p.sdt]) }; };
const trangHo = () => { const a = S.h.filter(x => songHo(x.id).length).sort((x, y) => N.soSanhNha(x.dc, y.dc)); return { ten: 'Chủ hộ', tieuDe: ['DANH SÁCH CHỦ HỘ', `${S.cd.tenKP}, Phường ${S.cd.phuong}. Lập ngày ${hienNgay(homNay())}`], cot: [C('STT', 6, 'giua'), C('Chủ hộ', 28), C('Diện', 18), C('Số hồ sơ cư trú', 16), C('Địa chỉ', 34), C('Số nhân khẩu', 11, 'giua'), C('Đang ở', 10, 'giua'), C('Nữ', 8, 'giua'), C('Từ đủ 14 tuổi', 10, 'giua'), C('Số điện thoại', 14, 'so')], hang: a.map((x, i) => { const s = songHo(x.id), c = N.chuHo(CM(), x.id); return [i + 1, N.tenChuHo(CM(), x), DIEN[x.loai], x.so, x.dc, s.length, s.filter(p => !p.vang).length, s.filter(p => p.gt === 'Nữ').length, s.filter(p => N.duTuoi(p.ns, 14, homNay())).length, c?.sdt]; }) }; };
function trangNam() { const nam = (V.ky || kyNay()).slice(0, 4), hang = []; for (let m = 1; m <= 12; m++) { const ky = `${nam}-${String(m).padStart(2, '0')}`; if (ky > kyNay() || (S.goi?.ky && ky < S.goi.ky)) continue; const b = N.baoCao(S, ky), t = (k, c, x) => b[k][c]?.[x].length || 0, tam = (k, x) => ['TNT', 'TNX', 'TTX'].reduce((s, c) => s + t(k, c, x), 0); hang.push([tenKy(ky), t('ho', 'TT', 'tang'), t('nk', 'TT', 'tang'), t('ho', 'TT', 'giam'), t('nk', 'TT', 'giam'), b.nay.ho.TT || 0, b.nay.nk.TT, tam('nk', 'tang'), tam('nk', 'giam'), ['TNT', 'TNX', 'TTX'].reduce((s, c) => s + b.nay.nk[c], 0), t('nk', 'CDK', 'tang'), t('nk', 'CDK', 'giam'), b.nay.nk.CDK, S.k[ky]?.chot ? 'Đã chốt' : '']); } return { ten: 'Theo tháng ' + nam, tieuDe: [`TỔNG HỢP BIẾN ĐỘNG DÂN CƯ NĂM ${nam}`, `${S.cd.tenKP}, Phường ${S.cd.phuong}. Kỳ tháng tính từ ngày ${S.cd.ngayChot} tháng trước`], cot: [C('Kỳ', 10, 'giua'), C('Thường trú tăng (hộ)', 11, 'giua'), C('Thường trú tăng (NK)', 11, 'giua'), C('Thường trú giảm (hộ)', 11, 'giua'), C('Thường trú giảm (NK)', 11, 'giua'), C('Thường trú cuối kỳ (hộ)', 12, 'giua'), C('Thường trú cuối kỳ (NK)', 12, 'giua'), C('Tạm trú tăng', 10, 'giua'), C('Tạm trú giảm', 10, 'giua'), C('Tạm trú cuối kỳ', 10, 'giua'), C('Chưa ĐK tăng', 10, 'giua'), C('Chưa ĐK giảm', 10, 'giua'), C('Chưa ĐK cuối kỳ', 10, 'giua'), C('Ghi chú', 12)], hang }; }
function trangBD(ky) { const ds = S.e.filter(e => e.ky === ky).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.t - b.t), hang = []; for (const e of ds) { const dau = LOAI[e.loai].dau; e.ng.forEach(([i], j) => { const p = CM().p.get(i); if (p) hang.push([hang.length + 1, hienNgay(e.ngay), LOAI[e.loai].ten, p.ten, hienNgay(p.ns), p.gt, p.cc, hoCua(p)?.so, dc(p), e.noi, PV[e.pv], j ? '' : e.ho || '', dau > 0 ? 'Tăng' : dau < 0 ? 'Giảm' : '', [e.lyDo, e.gc].filter(Boolean).join('. ')]); }); if (!e.ng.length) hang.push([hang.length + 1, hienNgay(e.ngay), LOAI[e.loai].ten, '', '', '', '', '', CM().h.get(e.h[0]?.[0])?.dc, '', '', e.ho || '', '', e.gc]); } const k = N.khoangKy(ky, S.cd.ngayChot); return { ten: 'Biến động ' + ky, tieuDe: [`DANH SÁCH CHI TIẾT BIẾN ĐỘNG DÂN CƯ KỲ ${tenKy(ky)}`, `${S.cd.tenKP}, Phường ${S.cd.phuong}. Từ ngày ${hienNgay(k.tu)} đến ngày ${hienNgay(k.den)}`], cot: [C('STT', 6, 'giua'), C('Ngày', 12, 'giua'), C('Loại biến động', 30), C('Họ và tên', 28), C('Ngày sinh', 12, 'giua'), C('Giới tính', 8, 'giua'), C('Số định danh', 16, 'so'), C('Số hồ sơ cư trú', 16), C('Địa chỉ tại khu phố', 30), C('Đến từ / đi đến', 34), C('Phạm vi', 18), C('Tính hộ', 8, 'giua'), C('Tăng/Giảm', 10, 'giua'), C('Ghi chú', 26)], hang }; }
const trangNg = (ten, ds) => ({ ten: ten.slice(0, 31), tieuDe: [ten.toUpperCase(), `${S.cd.tenKP}, Phường ${S.cd.phuong}. Lập ngày ${hienNgay(homNay())}`], cot: [C('STT', 6, 'giua'), C('Họ và tên', 28), C('Ngày sinh', 12, 'giua'), C('Giới tính', 8, 'giua'), C('Số định danh', 16, 'so'), C('Diện', 18), C('Quan hệ với chủ hộ', 12), C('Chủ hộ', 26), C('Số hồ sơ cư trú', 16), C('Địa chỉ tại khu phố', 32), C('Nơi ở hiện tại', 36), C('Số điện thoại', 14, 'so'), C('Ghi chú', 34)], hang: ds.map(([p, g], i) => [i + 1, p.ten, hienNgay(p.ns), p.gt, p.cc, DIEN[p.dien], p.qh, N.tenChuHo(CM(), hoCua(p)), hoCua(p)?.so, dc(p), p.noHT, p.sdt, g || p.gc]) });
const TRANGDS = { so: () => [trangSo()], tam: () => [trangTam()], cdk: () => [trangCDK()], vang: () => [trangVang()], ho: () => [trangHo()], nam: () => [trangNam()], het: () => [trangSo(), trangTam(), trangCDK(), trangVang(), trangHo(), trangNam()] };
const TENDS = { so: 'So thuong tru', tam: 'Danh sach tam tru', cdk: 'Danh sach chua du dieu kien', vang: 'Danh sach o noi khac', ho: 'Danh sach chu ho', nam: 'Tong hop theo thang', het: 'Nhan khau toan bo' };
function inRa(html) { $('#in').innerHTML = html; setTimeout(() => print(), 60); }

/* ───────── Hành động ───────── */
const HD = {
  dong: () => dongLop(), tab: e => { V.nhomLoi = ''; const m = lop.length; if (m) dongHet(); toiTab(e.dataset.t); }, khoaLai: () => khoaMay(),
  menuPhu: () => moLop(() => `<div class="nd"><div class="viec">${['kt', 'xl', 'sl', 'cd', 'hd'].map(k => `<button data-a="tab" data-t="${k}"><span style="display:flex;gap:12px;align-items:center">${bt(TAB[k][1])}<b>${TAB[k][0]}</b></span><span></span><span class="mo2">${bt('toi')}</span></button>`).join('')}</div></div><div class="ft"><button class="nut" data-a="dong">Đóng</button></div>`, {}, 'nhoi'),
  locNg: e => { V.loc = e.dataset.l; V.sl = 60; if (V.tab !== 'nguoi') { V.tim = ''; V.adv = {}; toiTab('nguoi'); } else veTab(); },
  locTuoi: e => { V.loc = 'o'; V.tim = ''; const t = +e.dataset.tu, d = +e.dataset.den, n = homNay(); V.adv = { ng: new Set(S.p.filter(p => p.tt === 'o' && !p.vang && p.ns && tuoi(p.ns, n) >= t && tuoi(p.ns, n) <= d).map(p => p.id)), ngTen: d > 150 ? `từ ${t} tuổi, đang ở tại khu phố` : `từ ${t} đến ${d} tuổi, đang ở tại khu phố` }; toiTab('nguoi'); },
  du14: () => { const k = N.khoangKy(kyNay(), S.cd.ngayChot); V.loc = 'o'; V.tim = ''; V.adv = { ng: new Set(S.p.filter(p => p.tt === 'o' && p.ns && !N.duTuoi(p.ns, 14, N.congNgay(k.tu, -1)) && N.duTuoi(p.ns, 14, k.den)).map(p => p.id)), ngTen: 'đủ 14 tuổi trong kỳ này' }; toiTab('nguoi'); },
  boLoc: () => { V.adv = {}; V.sl = 60; veTab(); }, themNua: () => { V.sl += 60; V.tab === 'nguoi' ? veDsNg() : veTab(); }, themHo: () => { V.hoSl += 60; veDsHo(); },
  hoKieu: e => { V.hoKieu = e.dataset.k; V.hoSl = 60; veTab(); },
  moLoc: () => moLop(() => { const a = V.adv; return `${dauLop('Bộ lọc')}<form class="nd luoi" data-f="loc" id="f-loc">${oC('gt', 'Giới tính', a.gt, ['Nam', 'Nữ'], { trong: 'Cả hai', ca: 1 })}${oN('tu', 'Từ tuổi', a.tu, { so: 1 })}${oN('den', 'Đến tuổi', a.den, { so: 1 })}${oC('duong', 'Đường', a.duong, dsDuong().map(d => [d.k, d.ten]), { trong: 'Tất cả', ca: 1 })}${oC('pv', 'Phạm vi (nơi đến ở hoặc quê của người tạm trú)', a.pv, Object.entries(PV), { trong: 'Tất cả', ca: 1 })}${oC('xep', 'Sắp xếp', a.xep, [['ten', 'Theo tên A đến Z'], ['tuoi', 'Lớn tuổi trước']], { trong: 'Theo danh sách gốc', ca: 1 })}</form><div class="ft"><button class="nut" data-a="boLoc2">Bỏ hết</button><button class="nut chinh" form="f-loc">Lọc</button></div>`; }),
  boLoc2: () => { V.adv = {}; dongLop(); veTab(); },
  xemNg: e => moLop(lopNguoi, { id: e.dataset.id, veLai: 1 }), xemHo: e => moLop(lopHo, { id: e.dataset.id, veLai: 1 }), xemNha: e => moLop(lopNha, { k: e.dataset.k, veLai: 1 }), xemBD: e => moLop(lopBD, { id: e.dataset.id, veLai: 1 }),
  hienSo: () => { hienSo = !hienSo; for (const l of lop) if (l.dl.veLai) veLop(l); },
  suaNg: e => moLop(lopSuaNg, { id: e.dataset.id, khongTat: 1 }), suaHo: e => moLop(lopSuaHo, { id: e.dataset.id, khongTat: 1 }),
  themNg: e => moLop(() => `${dauLop('Thêm người', 'Người này thuộc diện nào?')}<div class="nd"><div class="khoi viec">${[['TT+SINH', 'Trẻ mới sinh', 'Đăng ký thường trú theo cha mẹ'], ['TT+DEN', 'Chuyển đến đăng ký thường trú', ''], ['TAM+', 'Đăng ký tạm trú', ''], ['CDK+', 'Đến ở nhưng chưa đủ điều kiện đăng ký', ''], ['NN+', 'Người nước ngoài', '']].map(([k, t, p]) => `<button data-a="chonLoai" data-l="${k}"><span><b>${t}</b>${p ? `<br><span class="nho mo">${p}</span>` : ''}</span><span></span><span class="mo2">${bt('toi')}</span></button>`).join('')}<button data-a="soSot"><span><b>Người đã ở từ trước, bị sót trong danh sách</b><br><span class="nho mo">Bổ sung vào số liệu gốc, không tính là tăng trong kỳ${N.kyDaChot(S) ? ' nếu chưa chốt kỳ đầu; nay sẽ hiện thành đính chính' : ''}</span></span><span></span><span class="mo2">${bt('toi')}</span></button></div></div>`, { ho: e.dataset.ho }),
  soSot: () => { const ho = lop[lop.length - 1].dl.ho; dongLop(); setTimeout(() => moLop(lopSot, { ho, khongTat: 1 }), 60); },
  hoMoiTai: e => { const d = e.dataset.dc; moLop(() => `${dauLop('Thêm hộ mới', h(d))}<div class="nd"><div class="khoi viec">${[['TT+DEN', 'Hộ thường trú'], ['TAM+', 'Hộ tạm trú'], ['CDK+', 'Hộ chưa đủ điều kiện đăng ký'], ['NN+', 'Người nước ngoài']].map(([k, t]) => `<button data-a="chonLoai" data-l="${k}"><span><b>${t}</b></span><span></span><span class="mo2">${bt('toi')}</span></button>`).join('')}</div></div>`, { hoMoi: d }); },
  ghiBD: e => { const o = { id: e.dataset.id, ho: e.dataset.ho }; if (e.dataset.l) moGhi(e.dataset.l, o); else moLop(lopLoai, o); },
  chonLoai: e => { const d = lop[lop.length - 1].dl, o = { id: d.id, ho: d.ho, hoMoi: d.hoMoi }; dongLop(); setTimeout(() => moGhi(e.dataset.l, o), 60); },
  pv: e => veLaiBD(d => { d.v.pv = e.dataset.v; }), boNg: e => veLaiBD(d => { d.chon.delete(e.dataset.id); }), caHo: e => veLaiBD(d => { e.dataset.ids.split(',').forEach(i => d.chon.add(i)); }), themMoi: () => veLaiBD(d => { d.moi.push({}); }), boMoi: e => veLaiBD(d => { d.moi.splice(+e.dataset.i2, 1); }),
  hoCach: e => veLaiBD(d => { if (e.dataset.v === 'moi') d.hoMoi = d.hoMoi || { dc: d.hoId ? CM().h.get(d.hoId)?.dc || '' : '' }; else d.hoMoi = null; }),
  layNg: e => veLaiBD(d => { d.chon.add(e.dataset.id); }), layHo: e => veLaiBD(d => { d.hoId = e.dataset.id; d.ho = d.ho && e.dataset.id; }),
  huyBD: async e => { const id = e.dataset.id; if (!await hoi('Hủy biến động này?', 'Thông tin của những người liên quan trở về như trước khi ghi.', 'Hủy biến động', 1)) return; N.huyBienDong(S, id); dongLop(); doi(); nhac('Đã hủy biến động'); },
  boQua: e => { const p = CM().p.get(e.dataset.id); p.bq = [...(p.bq || []), e.dataset.k]; p.u = ++S.t; doi(); },
  xoaTrung: async e => { const p = CM().p.get(e.dataset.id), khac = S.p.filter(q => q.cc === p.cc && q.id !== p.id && q.tt === 'o'); if (!khac.length) return nhac('Không còn dòng nào trùng'); if (!await hoi('Bỏ dòng này?', `<b>${h(p.ten)}</b>, ${h({ TT: 'thường trú', TAM: 'tạm trú', CDK: 'chưa đủ điều kiện' }[p.dien])} tại ${h(dc(p))}.<br>Còn giữ lại: ${khac.map(q => `${h(DIEN[q.dien]).toLowerCase()} tại ${h(dc(q))}`).join('; ')}.`, 'Bỏ dòng này', 1)) return; const ev = N.sua(S, p.id, { tt: 'xoa', lyDoXoa: 'TRUNG', ngayXoa: homNay() }); dongLop(); doi(); nhac('Đã bỏ dòng trùng', 'Hoàn tác', () => { try { N.huyBienDong(S, ev.id); doi(); } catch (x) { loi(x); } }); },
  khoiPhuc: async e => { const p = CM().p.get(e.dataset.id); if (!await hoi('Đưa lại vào danh sách?', `${h(p.ten)} sẽ được tính vào số liệu ${h(DIEN[p.dien]).toLowerCase()} của khu phố.`, 'Đưa lại')) return; N.sua(S, p.id, { tt: 'o', lyDoXoa: '', ngayXoa: '', kpKhac: '' }); doi(); nhac('Đã đưa lại vào danh sách'); },
  bdKy: e => { V.bdKy = N.dichKy(V.bdKy, +e.dataset.n); veTab(); }, bcKy: e => { V.ky = N.dichKy(V.ky, +e.dataset.n); veTab(); }, bcXem: e => { V.bcXem = e.dataset.v; veTab(); }, bieu: e => { V.bieu = e.dataset.s; veTab(); },
  xemO: e => { const { l, c, i } = e.dataset, bc = layBC(V.ky).bc, ten = ['', 'Tăng trong kỳ', 'Giảm trong kỳ', 'Đang có'][i]; let ds;
    if (i === '3') { const m = N.trangThaiCuoiKy(S, V.ky), id = new Set(); if (l === 'nk') { const den = bc.den; for (const p of S.p) { const r = m.get(p.id); if (r && r.tt === 'o' && thuocCot(r, c, den)) id.add(p.id); } V.adv = { ng: id, ngTen: `ở ô đang xem của báo cáo ${tenKy(V.ky)}` }; V.loc = 'o'; V.tim = ''; if ([...id].some(x => CM().p.get(x)?.tt !== 'o')) LOC.o[1] = p => p.tt === 'o' || id.has(p.id) && V.adv.ng === id; toiTab('nguoi'); return; } return nhac('Số hộ: xem danh sách ở mục Hộ và nhà'); }
    const g = bc[l][c]?.[i === '1' ? 'tang' : 'giam'] || []; if (!g.length) return;
    const lyDo = ev => ev === '14' ? 'Đủ 14 tuổi trong kỳ' : (x => x ? `${LOAI[x.loai].ten}, ${hienNgay(x.ngay)}` : '')(S.e.find(x => x.id === ev));
    moLop(() => `${dauLop(ten, `${g.length} ${l === 'ho' ? 'hộ' : 'người'}`)}<div class="nd"><div class="ds">${g.map(([id, ev]) => { if (l === 'ho') { const x = CM().h.get(id); return x ? `<button class="d" data-a="xemHo" data-id="${id}"><span class="ten">${h(N.tenChuHo(CM(), x) || x.dc)}</span><span></span><span class="p">${h(x.dc)}</span><span class="p">${h(lyDo(ev))}</span></button>` : ''; } const p = CM().p.get(id); return p ? dongNg(p, lyDo(ev)) : ''; }).join('')}</div></div>`); },
  suaO: e => { const ref = e.dataset.r, b = layBC(V.ky), [s, r] = ref.split('!'), m = mau.o.find(x => x[0] === s && x[1] === r); if (S.k[V.ky]?.chot) return nhac('Kỳ này đã chốt. Mở lại kỳ rồi mới sửa'); const n = b.nguon[ref], tay = n === 'tay';
    moLop(() => `<form class="nd chong" data-f="suaO" id="f-o"><h2>Ô ${h(r)}, biểu ${h(s)}</h2><p class="nho mo">${h(m ? m[2].join(' · ') : 'Ô tính theo công thức của mẫu')}</p>${n === 'tu' || n === 'ct' ? `<div class="bao b">Phần mềm tính ra <b class="so">${so(b.o[s][r])}</b></div>` : ''}<label class="o"><span>Số ghi vào báo cáo</span><input type="text" inputmode="numeric" name="v" value="${h(tay || n === 'ke' ? b.o[s][r] : '')}" placeholder="${h(b.o[s][r] ?? 0)}" autofocus></label></form><div class="ft">${tay ? '<button class="nut" data-a="tuTinh">Để tự tính</button>' : '<button class="nut" data-a="dong">Thôi</button>'}<button class="nut chinh" form="f-o">Ghi</button></div>`, { ref, tuTinh() { N.datTay(S, V.ky, ref, null); dongLop(); doi(); } }, 'nhoi'); },
  xuatBC: () => { const ky = V.ky, b = layBC(ky); moLop(() => `<form class="nd chong" data-f="xuatBC" id="f-x"><h2>Xuất báo cáo tháng ${tenKy(ky)}</h2><p class="mo nho">Một file Excel gồm ba biểu CT12, KV8 và CV777, giữ nguyên công thức.</p>${oN('ngay', 'Ngày ký báo cáo', hienNgay(homNay()), { ngay: 1 })}${b.canhBao.length || b.bc.khongRo.length ? '<div class="bao n">Còn cảnh báo chưa xử lý ở đầu trang Báo cáo.</div>' : ''}</form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-x">Xuất Excel</button></div>`, {}, 'nhoi'); },
  xuatBD: async () => { const t = trangBD(V.ky); if (!t.hang.length) return nhac('Kỳ này chưa có biến động nào'); await giaoTep(cat(`Bien dong ${S.cd.tenNgan} thang ${tenKy(V.ky)}.xlsx`), await XL.ghiDanhSach([t, trangNam()]), XLSX_); },
  inMau: () => {
    const b = layBC(V.ky), o = $('#in'); bangMau(b, V.bieu, V.ky, 0); const n = [0, ...mau['khung' + V.bieu].ngat, 999];
    o.innerHTML = n.slice(1).map((d, i) => `<div class="bm">${bangMau(b, V.bieu, V.ky, 0, n[i] + 1, d)}</div>`).join(''); o.className = 'do';
    for (const t of $$('table', o)) t.style.zoom = Math.min(1.15, 1040 / t.offsetWidth, 700 / t.offsetHeight).toFixed(3);      // vừa một trang A4 ngang
    o.className = ''; setTimeout(() => print(), 60);
  },
  inHo: e => { const x = CM().h.get(e.dataset.id), s = songHo(x.id); inRa(`<h1>THÔNG TIN HỘ GIA ĐÌNH</h1><p>${h(x.dc)}${x.so ? '. Số hồ sơ cư trú: ' + h(x.so) : ''}. In ngày ${hienNgay(homNay())}</p><table class="ds-in"><thead><tr>${['STT', 'Họ và tên', 'Ngày sinh', 'Giới tính', 'Số định danh', 'Quan hệ', 'Diện', 'Nơi ở hiện tại', 'Điện thoại', 'Ghi chú khi kiểm tra'].map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${s.map((p, i) => `<tr><td>${i + 1}</td><td>${h(p.ten)}</td><td>${hienNgay(p.ns)}</td><td>${h(p.gt)}</td><td>${h(p.cc)}</td><td>${h(p.qh)}</td><td>${h(DIEN[p.dien])}</td><td>${h(p.vang ? p.noHT : '')}</td><td>${h(p.sdt)}</td><td></td></tr>`).join('')}</tbody></table>`); },
  chotKy: async () => { const ky = V.ky, b = layBC(ky), den = b.bc.den, som = homNay() <= den; if (!await hoi(`Chốt kỳ ${tenKy(ky)}?`, `${som ? `<div class="bao n" style="margin-bottom:10px">Kỳ này đến hết ngày ${hienNgay(den)} mới kết thúc. Chốt sớm thì biến động ghi thêm sẽ tính sang kỳ sau.</div>` : ''}Số liệu được giữ nguyên làm "kỳ trước" cho tháng sau.${b.canhBao.length || b.bc.khongRo.length ? ' Hiện còn cảnh báo chưa xử lý.' : ''}`, 'Chốt kỳ')) return; N.chotKy(S, ky, mau); doi(); nhac(`Đã chốt kỳ ${tenKy(ky)}`); },
  moKy: async () => { if (!await hoi(`Mở lại kỳ ${tenKy(V.ky)}?`, 'Bạn sẽ sửa và hủy được biến động của kỳ này. Nhớ chốt lại sau khi sửa.', 'Mở lại')) return; N.moKy(S, V.ky); doi(); },
  nhomLoi: e => { V.nhomLoi = e.dataset.k; V.sl = 60; toiTab('kt'); },
  xuatLoi: async e => { const k = e.dataset.k, a = KIEM()[k].flatMap(x => x.ho ? songHo(x.ho).map(p => [p, x.gc]) : [[CM().p.get(x.id), x.gc]]); await giaoTep(cat(`Can kiem tra - ${N.khongDau(LOI[k][0])}.xlsx`), await XL.ghiDanhSach([trangNg(LOI[k][0], a)]), XLSX_); },
  xuatLoc: async () => { const d = dsNguoi(); if (!d.length) return nhac('Danh sách đang trống'); await giaoTep(cat(`Danh sach nhan khau ${homNay()}.xlsx`), await XL.ghiDanhSach([trangNg('Danh sách nhân khẩu', xepNha(d).map(p => [p]))]), XLSX_); },
  xuatDS: async e => { const k = e.dataset.k; nhac('Đang tạo file…'); await new Promise(r => setTimeout(r, 40)); await giaoTep(cat(`${TENDS[k]} ${S.cd.tenNgan} ${homNay()}.xlsx`), await XL.ghiDanhSach(TRANGDS[k]()), XLSX_); },
  saoLuu: async () => { nhac('Đang tạo file sao lưu…'); const t = await KHO.saoLuu(S, { tep: mau.tep, o: mau.o }); await giaoTep(`sao-luu-nhan-khau-${homNay()}.txt`, t, 'text/plain'); await KHO.datTt({ saoLuu: Date.now() }); },
  phucHoi: async e => { const k = e.dataset.k; if (!await hoi('Quay lại bản này?', `Mọi thay đổi từ đầu ngày ${hienNgay(k.slice(4))} đến nay sẽ mất. Nên tạo file sao lưu trước.`, 'Quay lại bản này', 1)) return; S = await KHO.docBan(k); S.t = Date.now(); doi(); nhac('Đã quay lại bản đã chọn'); },
  xoaMay: () => moLop(() => `<form class="nd chong" data-f="xoaMay" id="f-xm"><h2>Xóa dữ liệu trên máy này?</h2><p>Dữ liệu trên máy khác và file sao lưu không bị ảnh hưởng.</p><label class="o"><span>Nhập mật khẩu để xác nhận</span><input type="password" name="mk" autocomplete="current-password" autofocus></label></form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut xoa" form="f-xm">Xóa hết</button></div>`, {}, 'nhoi'),
  apNhap: e => { const l = lop[lop.length - 1], f = $('form', l.el), o = docForm(f), ev = NHAP.apDung(S, l.dl.kq, { them: o.them, cach: o.cach, tenFile: l.dl.ten }); dongLop(); if (!ev) return nhac('Không có gì cần thay đổi'); doi(); nhac(`Đã cập nhật ${so(ev.ng.length)} người`, 'Hoàn tác', () => { try { N.huyBienDong(S, ev.id); doi(); nhac('Đã hoàn tác'); } catch (x) { loi(x); } }); },
  xemVang: () => { const l = lop[lop.length - 1]; V.loc = 'o'; V.tim = ''; V.adv = { ng: new Set(l.dl.kq.vang), ngTen: 'không có trong file vừa chọn' }; dongLop(); toiTab('nguoi'); },
};
const thuocCot = (r, c, den) => { const [k, d] = c.split('.'), v = k[0] === 'V' ? r.dien === 'TT' && r.vang === k.slice(1) : k === 'TV' ? !!r.tv : /^T(NT|NX|TX)$/.test(k) ? r.dien === 'TAM' && r.nguon === k.slice(1) : r.dien === k; return v && (!d || (d === 'nu' ? r.gt === 'Nữ' : d === '14' ? N.duTuoi(r.ns, 14, den) : true)); };
const lopSot = d => { const x = d.ho && CM().h.get(d.ho), dien = d.dien || x?.loai || 'TT'; return `${dauLop('Bổ sung người bị sót', x ? h(x.dc) : '')}<form class="nd chong" data-f="sot" id="f-sot">${x ? `<input type="hidden" name="dien" value="${x.loai}">` : `<div class="luoi">${oC('dien', 'Diện', dien, Object.entries(DIEN), { ca: 1, can: 1 })}${oN('hm_dc', 'Địa chỉ', '', { ca: 1, can: 1, goi: '1234/56 Quang Trung, ' + S.cd.tenKP })}${oN('hm_so', 'Số hồ sơ cư trú', '', { ca: 1 })}</div>`}${formNguoi({ dien }, 0)}</form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-sot">Lưu</button></div>`; };

const FORM = {
  loc: o => { V.adv = { gt: o.gt, tu: o.tu, den: o.den, duong: o.duong, pv: o.pv, xep: o.xep }; V.sl = 60; dongLop(); veTab(); },
  suaNg: (o, l) => { const r = docNguoi(o), e = N.sua(S, l.dl.id, r); dongLop(); if (e) { doi(); nhac('Đã lưu'); } else nhac('Không có gì thay đổi'); },
  suaHo: (o, l) => { if (!gon(o.dc)) throw new Error('Chưa nhập địa chỉ'); const e = N.suaHo(S, l.dl.id, { ...o, dc: gon(o.dc) }); dongLop(); if (e) { doi(); nhac('Đã lưu'); } },
  sot: (o, l) => { const { hm_dc, hm_so, dien, ...ng } = o; let hoId = l.dl.ho, hMoi = []; if (!dien) throw new Error('Chưa chọn diện'); if (!hoId) { if (!gon(hm_dc)) throw new Error('Chưa nhập địa chỉ'); const co = hm_so && S.h.find(x => x.so === hm_so); if (co) hoId = co.id; else { hMoi = [{ id: N.maMoi('h'), loai: dien, dc: gon(hm_dc), so: hm_so }]; hoId = hMoi[0].id; } } const r = docNguoi(ng, 1); if (dien === 'TAM' && !r.nguon) throw new Error('Chưa rõ nơi thường trú của người tạm trú'); N.ghi(S, { loai: 'SUA', ngay: homNay(), gc: 'Bổ sung người bị sót', hMoi, pMoi: [{ ...r, dien, hoId }] }); dongLop(); doi(); nhac('Đã bổ sung ' + r.ten); },
  bienDong: (o, l) => {
    giuForm(l); const d = l.dl, L = LOAI[d.loai], v = { loai: d.loai, pv: d.v.pv, noi: gon(d.v.noi), lyDo: d.v.lyDo, gc: d.v.gc, chon: [...d.chon], hoId: d.hoId, quanHe: d.qh, chuMoi: d.v.chuMoi, dcMoi: d.v.dcMoi };
    v.ngay = ngayTuO(d.v.ngay, 'ngày biến động', 2); if (v.ngay > homNay()) throw new Error('Ngày biến động ở tương lai'); if (gon(d.v.ho) !== '') { if (!/^\d+$/.test(d.v.ho)) throw new Error('Số hộ phải là chữ số'); v.ho = +d.v.ho; }
    if (d.v.han !== undefined) v.han = ngayTuO(d.v.han, 'thời hạn'); if (d.v.den) v.den = ngayTuO(d.v.den, 'ngày hẹn về');
    if (L.kieu === 'them') { v.moi = d.moi.filter(m => gon(m.ten) || gon(m.ns) || !d.chon.size).map(m => docNguoi({ ...m, ns: hienNgay(m.ns || '') }, 1)); if (d.hoMoi) v.hoMoi = { dc: gon(d.hoMoi.dc), so: d.hoMoi.so, chu: d.hoMoi.chu }; const cc = v.moi.map(m => m.cc).filter(Boolean), tr = S.p.find(p => p.tt === 'o' && p.cc && cc.includes(p.cc) && !d.chon.has(p.id)); if (tr) throw new Error(`Số định danh này đang có trong danh sách: ${tr.ten}, ${DIEN[tr.dien].toLowerCase()} tại ${dc(tr)}. Hãy tìm và chọn người đó thay vì nhập mới`); }
    if (L.kieu === 'tach') v.hoMoi = { dc: gon(d.v.hm_dc), so: d.v.hm_so };
    if (L.kieu === 'hotich') { const p = CM().p.get(v.chon[0]); if (p) { const m = { ten: gon(d.v.ht_ten).toUpperCase(), ns: ngayTuO(d.v.ht_ns, 'ngày sinh'), gt: d.v.ht_gt, cha: d.v.ht_cha, me: d.v.ht_me, dt: d.v.ht_dt, cc: gon(d.v.ht_cc) }; v.dat = {}; for (const k in m) if ((m[k] || '') !== (p[k] || '')) v.dat[k] = m[k]; } }
    const e = N.lapBienDong(S, v), k = N.kyCua(v.ngay, S.cd.ngayChot); dongLop(); doi();
    nhac(e.ky !== k ? `Kỳ ${tenKy(k)} đã chốt nên tính vào kỳ ${tenKy(e.ky)}` : `Đã ghi, tính vào kỳ ${tenKy(e.ky)}`, 'Hoàn tác', () => { try { N.huyBienDong(S, e.id); doi(); nhac('Đã hoàn tác'); } catch (x) { loi(x); } });
  },
  suaO: (o, l) => { const t = o.v.replace(/[.\s]/g, ''); if (t !== '' && !/^\d+$/.test(t)) throw new Error('Chỉ nhập chữ số'); N.datTay(S, V.ky, l.dl.ref, t === '' ? null : +t); dongLop(); doi(); },
  xuatBC: async o => { const ky = V.ky; V.ngayLap = ngayTuO(o.ngay, 'ngày ký', 2) || homNay(); const b = N.soLieuBieu(S, ky, mau), u = await XL.ghiMau(mau, b, N.chuTheoKy(S, ky, V.ngayLap)); dongLop(); setTimeout(() => giaoTep(cat(`Bao cao CT12 KV8 ${S.cd.tenNgan} thang ${tenKy(ky)}.xlsx`), u, XLSX_), 80); },
  cai: o => { const c = { ...S.cd }; for (const k in o) c[k] = o[k]; c.ngayChot = +o.ngayChot; c.nhacHan = +o.nhacHan; c.khoaSau = +o.khoaSau; if (!(c.ngayChot >= 1 && c.ngayChot <= 28)) throw new Error('Ngày chốt phải từ 1 đến 28'); if (!(c.nhacHan >= 0 && c.nhacHan <= 365)) throw new Error('Số ngày nhắc trước không đúng'); if (!(c.khoaSau >= 1 && c.khoaSau <= 240)) throw new Error('Số phút tự khóa phải từ 1 đến 240'); if (c.ngayChot !== S.cd.ngayChot && N.kyDaChot(S)) throw new Error('Đã có kỳ được chốt nên không đổi ngày chốt được nữa'); if (c.ngayChot !== S.cd.ngayChot) for (const e of S.e) if (e.ky) { e.ky = N.kyCua(e.ngay, c.ngayChot); e.u = S.t; } c.u = ++S.t; S.cd = c; doi(); nhac('Đã lưu cài đặt'); },
  doiMK: async (o, l, f) => { if (o.moi.length < 8) throw new Error('Mật khẩu mới cần ít nhất 8 ký tự'); if (!await KHO.thu(o.cu)) throw new Error('Mật khẩu đang dùng không đúng'); await KHO.doiMatKhau(o.moi); f.reset(); nhac('Đã đổi mật khẩu'); },
  xoaMay: async o => { if (!await KHO.thu(o.mk)) throw new Error('Mật khẩu không đúng'); dongHet(); S = mau = null; await KHO.xoaHet(); manKhoa(); },
  moKhoa: async o => { const r = await KHO.mo(o.mk); vao(r); },
  kichHoat: async o => { if (N.chuanMa(o.ma).length !== 20) throw new Error('Mã kích hoạt gồm 20 ký tự, chia 5 nhóm'); kiemMK(o); const g = await KHO.moGoiNhung(goi(), o.ma); await KHO.khoiTao(o.mk, g.S, g.mau); navigator.storage?.persist?.(); vao({ S: g.S, mau: g.mau }); nhac('Đã mở phần mềm trên máy này'); },
  nhanFile: async (o, l, f) => { const t = f.tep; if (!t) throw new Error('Chưa chọn file sao lưu'); const g = await KHO.moSaoLuu(await t.text(), o.mkf); await KHO.khoiTao(o.mkf, g.S, g.mau); vao(g); nhac('Đã nhận dữ liệu. Máy này dùng chung mật khẩu với máy cũ'); },
  gopFile: async (o, l) => { const g = await KHO.moSaoLuu(l.dl.chu, o.mkf); if (o.cach === 'thay') { S = g.S; S.t = Math.max(S.t, Date.now()); dongLop(); doi(); return nhac('Đã thay bằng dữ liệu trong file'); } const r = N.gop(S, g.S); S = r.S; dongLop(); doi(); nhac(r.kq.them || r.kq.moi ? `Đã gộp: thêm ${so(r.kq.them)} mục, cập nhật ${so(r.kq.moi)} mục` : 'Hai máy đã giống nhau, không có gì mới'); },
};
const kiemMK = o => { if ((o.mk || '').length < 8) throw new Error('Mật khẩu cần ít nhất 8 ký tự'); if (o.mk !== o.mk2) throw new Error('Hai lần nhập mật khẩu không giống nhau'); };

const NHAPO = {
  tim: e => { V.tim = e.value; V.sl = 60; cham(veDsNg); }, timHo: e => { V.hoTim = e.value; V.hoSl = 60; cham(veDsHo); }, hoDuong: e => { V.hoDuong = e.value; V.hoSl = 60; veDsHo(); },
  timNhanh: e => { const q = e.value; cham(() => { const o = $('#tim-nhanh'); if (!o) return; if (khongDau(q).length < 2) { o.innerHTML = ''; return; } const d = timNg(q, S.p.filter(p => p.tt !== 'ngoai')); o.innerHTML = d.length ? `<div class="ds">${d.slice(0, 8).map(p => dongNg(p)).join('')}</div>${d.length > 8 ? `<div class="dem"><span>${so(d.length)} người</span><button class="lk" data-a="xemHet">Xem hết</button></div>` : ''}` : trong('Không thấy ai khớp.'); }); },
  oNgay: (e, ev) => { if (ev.inputType && ev.inputType.startsWith('delete')) return; const s = e.value.replace(/[^\d]/g, ''), co = /[\/.\-]/.test(e.value); if (co && !/^\d{2}\/(\d{2}\/)?\d*$/.test(e.value)) return; e.value = s.length > 4 ? `${s.slice(0, 2)}/${s.slice(2, 4)}/${s.slice(4, 8)}` : s.length > 2 && !(s.length === 4 && +s > 1850) ? `${s.slice(0, 2)}/${s.slice(2)}` : s; },
  timChon: e => cham(() => { const o = e.closest('.chong').querySelector('.kq-tim'), l = lop[lop.length - 1].dl; if (!o) return; if (khongDau(e.value).length < 2) { o.innerHTML = ''; return; } const d = timNg(e.value, S.p.filter(p => hopLoc(p, e.dataset.loc) && !l.chon.has(p.id))); o.innerHTML = d.length ? `<div class="ds">${d.slice(0, 8).map(p => dongNg(p).replace('data-a="xemNg"', 'type="button" data-a="layNg"')).join('')}</div>` : '<p class="nho mo">Không thấy ai khớp.</p>'; }),
  timHoChon: e => cham(() => { const o = e.closest('.chong').querySelector('.kq-ho'), q = khongDau(e.value).split(' ').filter(Boolean), dien = e.dataset.dien; if (!o) return; if (!q.length || q.join('').length < 2) { o.innerHTML = ''; return; } const d = S.h.filter(x => (!dien || x.loai === dien) && songHo(x.id).length && q.every(t => khongDau([x.dc, x.so, x.chu, N.tenChuHo(CM(), x)].join(' ')).includes(t))); o.innerHTML = d.length ? `<div class="ds">${d.slice(0, 8).map(x => dongHo(x).replace('data-a="xemHo"', 'type="button" data-a="layHo"')).join('')}</div>` : '<p class="nho mo">Không thấy hộ nào. Có thể chọn Lập hộ mới.</p>'; }),
};
HD.xemHet = () => { V.tim = $('[data-i=timNhanh]').value; V.loc = 'o'; V.adv = {}; toiTab('nguoi'); };
const DOI = {
  tichNg: e => veLaiBD(d => { e.checked ? d.chon.add(e.value) : d.chon.delete(e.value); }),
  oSo: e => { if (S.k[V.ky]?.chot) { e.value = ''; return nhac('Kỳ này đã chốt. Mở lại kỳ rồi mới sửa'); } const t = e.value.replace(/[.\s]/g, ''); if (t !== '' && !/^\d+(,\d+)?$/.test(t)) return nhac('Chỉ nhập chữ số'); V.moNhom = e.closest('details').dataset.k; N.datTay(S, V.ky, e.dataset.r, t === '' ? null : parseFloat(t.replace(',', '.'))); cm = kiem = null; KHO.luu(); },
  oChu: e => { if (S.k[V.ky]?.chot) return nhac('Kỳ này đã chốt. Mở lại kỳ rồi mới sửa'); N.datTay(S, V.ky, e.dataset.r, e.value.trim() || null); KHO.luu(); },
  chonTep: e => { const f = e.form, t = e.files[0]; f.tep = t; $('.ten-tep', f).textContent = t ? t.name : ''; },
  chonExcel: async e => { const t = e.files[0]; e.value = ''; if (!t) return; if (/\.xls$/i.test(t.name)) throw new Error('File .xls đời cũ. Hãy mở bằng Excel và lưu lại thành .xlsx'); nhac('Đang đọc file…'); const tr = await XL.docExcel(new Uint8Array(await t.arrayBuffer())); $('#bao').replaceChildren(); if (NHAP.laFileQuanLy(tr)) xemNhap(NHAP.docFileQuanLy(tr, S.cd).dong, t.name); else moLop(lopCot, { tr, ten: t.name, t: Math.max(0, tr.findIndex(x => !x.an && x.hang.length > 2)), dien: 'TT', khongTat: 1 }, 'rong'); },
  chonSL: async e => { const t = e.files[0]; e.value = ''; if (!t) return; const chu = await t.text(); moLop(() => `<form class="nd chong" data-f="gopFile" id="f-g"><h2>Nhận dữ liệu từ máy kia</h2><p class="nho mo">${h(t.name)}</p><label class="o"><span>Mật khẩu của máy đã tạo file</span><input type="password" name="mkf" autofocus required></label>${oC('cach', 'Cách nhận', 'gop', [['gop', 'Gộp với dữ liệu đang có'], ['thay', 'Thay hẳn dữ liệu trên máy này']]).replace('<option value="">Chưa chọn</option>', '')}</form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-g">Nhận dữ liệu</button></div>`, { chu }, 'nhoi'); },
  cotDoi: e => { const l = lop[lop.length - 1], d = l.dl, o = docForm($('form', l.el)); if (e.name === 't' || e.name === 'dien') { d.t = +o.t; d.dien = o.dien; if (e.name === 't') d.c = null; } else { d.c = d.c || {}; for (const [k] of NHAP.COT) d.c[k] = o['c_' + k] === '' ? -1 : +o['c_' + k]; } veLop(l); },
};
/* Ghép cột cho bảng Excel bất kỳ */
function lopCot(d) {
  const t = d.tr[d.t], g = NHAP.doanCot(t.hang); if (!d.c) d.c = g.cot; const dau = t.hang[g.dong] || [], ds = NHAP.docBang(t.hang, g.dong, d.c, d.dien, S.cd); d.ds = ds;
  return `${dauLop('Ghép cột', h(d.ten))}<form class="nd chong" data-f="ghepCot" id="f-c"><div class="luoi">${oC('t', 'Trang trong file', String(d.t), d.tr.map((x, i) => [String(i), `${x.ten} (${x.hang.length} dòng)`])).replace('<option value="">Chưa chọn</option>', '').replace('<select', '<select data-i="cotDoi"')}${oC('dien', 'Danh sách này thuộc diện', d.dien, Object.entries(DIEN)).replace('<option value="">Chưa chọn</option>', '').replace('<select', '<select data-i="cotDoi"')}</div><div class="bao ${ds.length ? 't' : 'x'}">${ds.length ? `Đọc được <b>${so(ds.length)}</b> người. Ví dụ: ${h(ds.slice(0, 2).map(p => `${p.ten}, ${hienNgay(p.ns) || 'chưa có ngày sinh'}, ${p.dc || 'chưa có địa chỉ'}`).join('; '))}` : 'Chưa đọc được ai. Chọn đúng cột Họ và tên ở dưới.'}</div><div class="luoi">${NHAP.COT.map(([k, n]) => oC('c_' + k, n, d.c[k] >= 0 ? String(d.c[k]) : '', dau.map((x, i) => [String(i), `${N.cotChu(i + 1)}: ${gon(x).slice(0, 40)}`]).filter(x => x), { trong: 'Không có' }).replace('<select', '<select data-i="cotDoi"')).join('')}</div></form><div class="ft"><button class="nut" data-a="dong">Thôi</button><button class="nut chinh" form="f-c" ${ds.length ? '' : 'disabled'}>Xem trước</button></div>`;
}
FORM.ghepCot = (o, l) => { const ds = l.dl.ds, t = l.dl.ten; dongLop(); setTimeout(() => xemNhap(ds, t), 60); };
function xemNhap(dong, ten) {
  const kq = NHAP.soSanh(S, dong), T = NHAP.TEN_TRUONG;
  moLop(() => `${dauLop('So với dữ liệu đang có', h(ten))}<form class="nd chong"><section class="khoi"><table class="sl"><tbody><tr><td>Giống hệt, không cần làm gì</td><td>${so(kq.giu)}</td></tr><tr><td>Có thông tin khác</td><td>${so(kq.doi.length)}</td></tr><tr><td>Chưa có trong phần mềm</td><td>${so(kq.moi.length)}</td></tr><tr><td>Đang ở diện khác</td><td>${so(kq.khacDien.length)}</td></tr><tr><td>Có trong phần mềm, không có trong file</td><td>${kq.vang.length ? `<button type="button" data-a="xemVang">${so(kq.vang.length)}</button>` : 0}</td></tr></tbody></table></section>
  ${kq.doi.length ? oC('cach', 'Với người có thông tin khác', 'trong', [['trong', 'Chỉ điền vào chỗ đang trống'], ['moi', 'Lấy theo file mới']], { trong: 'Giữ nguyên, không sửa' }) + `<div class="ds">${kq.doi.slice(0, 15).map(({ id, d }) => { const p = CM().p.get(id); return `<div class="d"><span class="ten">${h(p.ten)}</span><span></span><span class="p">${Object.keys(d).map(k => `${T[k]}: ${h(['ns', 'tu', 'han', 'ndk'].includes(k) ? hienNgay(p[k]) : PV[p[k]] || p[k] || '(trống)')} → ${h(['ns', 'tu', 'han', 'ndk'].includes(k) ? hienNgay(d[k]) : PV[d[k]] || d[k] || '(trống)')}`).join('; ')}</span></div>`; }).join('')}</div>${kq.doi.length > 15 ? `<p class="nho mo">Còn ${so(kq.doi.length - 15)} người nữa.</p>` : ''}` : ''}
  ${kq.moi.length ? `<label class="dau-tich"><input type="checkbox" name="them"><span>Thêm ${so(kq.moi.length)} người chưa có. Nếu họ mới đến trong kỳ thì nên ghi ở Biến động thay vì thêm ở đây.</span></label><div class="ds">${kq.moi.slice(0, 15).map(r => `<div class="d"><span class="ten">${h(r.ten)}</span><span></span><span class="p">${hienNgay(r.ns)} · ${h(r.dc)}</span></div>`).join('')}</div>` : ''}
  ${kq.vang.length ? '<div class="bao n">Người không có trong file có thể đã chuyển đi. Bấm vào con số để xem và ghi biến động cho từng người.</div>' : ''}</form><div class="ft"><button class="nut" data-a="dong">Thôi</button>${kq.doi.length || kq.moi.length ? '<button class="nut chinh" data-a="apNhap">Cập nhật</button>' : ''}</div>`, { kq, ten, khongTat: 1 }, 'rong');
}

let henTim; const cham = f => { clearTimeout(henTim); henTim = setTimeout(f, 120); };
document.addEventListener('click', e => {
  khoaLuc = Date.now(); const t = e.target.closest('[data-a]'); if (!t || t.disabled) return; const a = t.dataset.a, l = lop[lop.length - 1]; if (t.tagName !== 'A') e.preventDefault();
  try { const f = l?.dl[a] && l.el.contains(t) && typeof l.dl[a] === 'function' ? l.dl[a] : HD[a]; const r = f && f(t); r?.catch?.(loi); } catch (x) { loi(x); }
});
document.addEventListener('keydown', e => { khoaLuc = Date.now(); if (e.key === 'Escape' && lop.length && !lop[lop.length - 1].dl.khongTat) dongLop(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('td[data-a],label.nut')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e => { khoaLuc = Date.now(); const k = e.target.dataset?.i; if (NHAPO[k]) NHAPO[k](e.target, e); });
document.addEventListener('change', e => { const k = e.target.dataset?.i; if (DOI[k]) try { DOI[k](e.target)?.catch?.(loi); } catch (x) { loi(x); } });
document.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, k = f.dataset.f, n = $$('button', f).concat($$(`button[form="${f.id}"]`)).filter(b => !b.dataset.a); if (!FORM[k] || f.dang) return; f.dang = 1; n.forEach(b => b.disabled = true); const v = $('.vach', f); if (v) v.hidden = false; try { await FORM[k](docForm(f), lop[lop.length - 1], f); } catch (x) { const o = $('.loi', f); if (o) { o.textContent = x.message; o.hidden = false; } else loi(x); } finally { f.dang = 0; n.forEach(b => b.disabled = false); if (v) v.hidden = true; } });
document.addEventListener('toggle', e => { if (e.target.matches?.('details[data-k]') && e.target.open) V.moNhom = e.target.dataset.k; }, true);

/* ───────── Khóa, mở ───────── */
const goi = () => { const t = $('#goi').textContent.trim(); return t.startsWith('{') ? JSON.parse(t) : null; };
function vao(r) { S = r.S; mau = r.mau; cm = kiem = thu = bcNho = null; hienSo = false; khoaLuc = Date.now(); V.ky = V.bdKy = ''; V.tab = 'tong'; V.nhomLoi = ''; app.innerHTML = ''; veTab(); }
async function khoaMay() { if (!S) return; await KHO.ghiNgay(); while (lop.length) boLopTren(); history.replaceState(null, ''); S = mau = cm = kiem = thu = bcNho = null; KHO.dongKhoa(); $('#in').innerHTML = ''; $('#bao').innerHTML = ''; manKhoa(); }
const oMK = (ten, nhan, tu, them) => `<label class="o"><span>${nhan}</span><input type="password" name="${ten}" autocomplete="${tu}" required ${them || ''}></label>`;
const bia = (than) => `<div class="khoa"><div class="bia"><div class="mat"><svg class="bt" viewBox="0 0 24 24" aria-hidden="true">${HINH.sach}</svg><b>Quản lý nhân hộ khẩu</b></div>${than}</div></div>`;
async function manKhoa(kieu) {
  let co; try { co = await KHO.coDuLieu(); } catch (e) { app.innerHTML = bia('<div class="n"><div class="bao x"><b>Trình duyệt không cho lưu dữ liệu</b><span>Hãy tắt chế độ ẩn danh, hoặc mở bằng Chrome, Edge, Safari bản mới.</span></div></div>'); return; }
  if (!goc_()) { app.innerHTML = bia('<div class="n"><div class="bao x"><b>Trình duyệt quá cũ</b><span>Cần Chrome 103, Edge 103, Safari 16.4 trở lên. Hãy cập nhật trình duyệt.</span></div></div>'); return; }
  const dangChay = '<div class="vach" hidden><i></i></div><div class="bao x loi" hidden role="alert"></div>';
  if (co) app.innerHTML = bia(`<form class="n" data-f="moKhoa">${oMK('mk', 'Mật khẩu của máy này', 'current-password', 'autofocus')}${dangChay}<button class="nut chinh">Mở phần mềm</button><details><summary class="lk nho" style="cursor:pointer">Quên mật khẩu</summary><p class="nho mo" style="margin:8px 0 10px">Không ai khôi phục được mật khẩu. Bạn có thể xóa dữ liệu trên máy này rồi kích hoạt lại, hoặc nhận từ file sao lưu. Những gì chưa sao lưu sẽ mất.</p><button type="button" class="nut xoa gon" data-a="quenMK">Xóa và làm lại từ đầu</button></details></form>`);
  else if (kieu === 'file' || !goi()) app.innerHTML = bia(`<form class="n" data-f="nhanFile"><p>Chọn file sao lưu lấy từ máy đang dùng phần mềm.</p><label class="nut" tabindex="0">Chọn file sao lưu<input type="file" hidden data-i="chonTep"></label><p class="nho mo ten-tep"></p>${oMK('mkf', 'Mật khẩu của máy đã tạo file', 'current-password')}${dangChay}<button class="nut chinh">Nhận dữ liệu</button>${goi() ? '<button type="button" class="lk nho" data-a="dungMa">Dùng mã kích hoạt</button>' : ''}</form>`);
  else app.innerHTML = bia(`<form class="n" data-f="kichHoat"><p>Lần đầu mở trên máy này. Nhập mã kích hoạt, rồi đặt mật khẩu riêng cho máy.</p><label class="o"><span>Mã kích hoạt (20 ký tự)</span><input type="text" name="ma" class="so" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" data-i="oMa" required></label>${oMK('mk', 'Mật khẩu mới, ít nhất 8 ký tự', 'new-password', 'minlength="8"')}${oMK('mk2', 'Nhập lại mật khẩu', 'new-password')}${dangChay}<button class="nut chinh">Kích hoạt</button><button type="button" class="lk nho" data-a="dungFile">Tôi có file sao lưu từ máy khác</button></form>`);
  $('[autofocus]', app)?.focus();
}
const goc_ = () => !!(globalThis.crypto?.subtle && globalThis.CompressionStream && globalThis.DecompressionStream);
NHAPO.oMa = (e, ev) => { if (ev.inputType && ev.inputType.startsWith('delete')) return; const s = N.chuanMa(e.value).slice(0, 20); e.value = (s.match(/.{1,4}/g) || []).join('-'); };
HD.dungFile = () => { manKhoa('file'); }; HD.dungMa = () => { manKhoa(); };
HD.quenMK = async () => { if (!await hoi('Xóa dữ liệu trên máy này?', 'Mọi thay đổi chưa sao lưu sẽ mất và không lấy lại được.', 'Xóa', 1)) return; await KHO.xoaHet(); setTimeout(() => manKhoa(), 80); };
KHO.theo(() => S, e => nhac('Chưa lưu được: ' + (e.name === 'QuotaExceededError' ? 'máy hết chỗ trống' : e.message), '', null, 1));
document.addEventListener('visibilitychange', () => { if (document.hidden) KHO.ghiNgay(); else if (S && Date.now() - khoaLuc > S.cd.khoaSau * 6e4) khoaMay(); });
addEventListener('pagehide', () => KHO.ghiNgay());
addEventListener('beforeunload', e => { if (KHO.conCho()) { KHO.ghiNgay(); e.preventDefault(); } });
addEventListener('pointermove', () => { khoaLuc = Date.now(); }, { passive: true });
setInterval(() => { if (S && Date.now() - khoaLuc > S.cd.khoaSau * 6e4) khoaMay(); }, 15000);

/* Mở hai thẻ cùng lúc dễ ghi đè nhau nên chỉ cho một thẻ chạy */
async function chay() {
  history.replaceState(null, '');
  if (navigator.locks) { let giu; const duoc = await new Promise(ok => navigator.locks.request('nhan-ho-khau', { ifAvailable: true }, k => { ok(!!k); return k ? new Promise(() => {}) : undefined; }).catch(() => ok(true))); if (!duoc) { app.innerHTML = bia('<div class="n"><p>Phần mềm đang mở ở một thẻ khác. Hãy dùng thẻ đó, hoặc đóng nó rồi tải lại trang này.</p><button class="nut chinh" onclick="location.reload()">Tải lại</button></div>'); return; } }
  await manKhoa();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
chay().catch(e => { app.innerHTML = bia(`<div class="n"><div class="bao x"><b>Không mở được phần mềm</b><span>${h(e.message)}</span></div></div>`); });
})();
