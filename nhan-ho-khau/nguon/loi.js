/* Lõi của phần mềm quản lý nhân hộ khẩu: ngày tháng, kỳ báo cáo, phân loại địa bàn,
   ghi biến động, tính số liệu CT12/KV8/CV777, kiểm tra dữ liệu, gộp hai máy, mã hóa.
   Không đụng tới giao diện nên chạy được cả trong trình duyệt lẫn Node (để kiểm thử). */
(function (goc) {
'use strict';

/* ───────── Chữ và ngày tháng ───────── */
const khongDau = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const gon = s => String(s == null ? '' : s).replace(/[\u00a0\s]+/g, ' ').trim();
const hai = n => String(n).padStart(2, '0');
const maMoi = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function docNgay(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number') {
    if (v > 1850 && v < 2200 && Number.isInteger(v)) return String(v);
    if (v < 1 || v > 80000) return '';
    const d = new Date(Math.round((Math.floor(v) - 25569) * 864e5));
    return d.toISOString().slice(0, 10);
  }
  const s = gon(v);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return ngayDung(+m[1], +m[2], +m[3]);
  m = s.match(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/);
  if (m) return ngayDung(+m[3], +m[2], +m[1]);
  m = s.match(/^\D{0,3}(\d{4})$/);
  if (m) return m[1];
  if (/^\d{5}(\.\d+)?$/.test(s)) return docNgay(parseFloat(s));
  return '';
}
function ngayDung(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  if (y < 1850 || y > 2200 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return '';
  return `${y}-${hai(m)}-${hai(d)}`;
}
const hienNgay = s => { if (!s) return ''; const a = s.split('-'); return a.length === 3 ? `${a[2]}/${a[1]}/${a[0]}` : s; };
function congNgay(s, n) { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function congThang(s, n) {
  const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + n, 1));
  const cuoi = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${hai(t.getUTCMonth() + 1)}-${hai(Math.min(d, cuoi))}`;
}
const cachNgay = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
function homNay() { const d = new Date(); return `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}`; }
/* Đủ n tuổi tính đến ngày den. Chỉ có năm sinh thì tính theo năm. */
function duTuoi(ns, n, den) {
  if (!ns) return false;
  if (ns.length === 4) return +ns + n <= +den.slice(0, 4);
  return `${+ns.slice(0, 4) + n}${ns.slice(4)}` <= den;
}
function tuoi(ns, den) {
  if (!ns) return null;
  den = den || homNay();
  let t = +den.slice(0, 4) - +ns.slice(0, 4);
  if (ns.length === 10 && den.slice(5) < ns.slice(5)) t--;
  return t;
}

/* ───────── Kỳ báo cáo ─────────
   Tên kỳ 'YYYY-MM'. Kỳ tháng m chạy từ ngày chốt tháng m-1 đến trước ngày chốt tháng m
   (đúng quy ước trong file Excel của Khu phố 10). Ngày chốt = 1 nghĩa là theo tháng dương lịch. */
function dichKy(ky, n) { let [y, m] = ky.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${hai(m)}`; }
function kyCua(ngay, chot) { const k = ngay.slice(0, 7); return chot > 1 && +ngay.slice(8, 10) >= chot ? dichKy(k, 1) : k; }
function khoangKy(ky, chot) {
  if (chot <= 1) return { tu: ky + '-01', den: congNgay(dichKy(ky, 1) + '-01', -1) };
  return { tu: dichKy(ky, -1) + '-' + hai(chot), den: congNgay(ky + '-' + hai(chot), -1) };
}
const tenKy = ky => `${ky.slice(5)}/${ky.slice(0, 4)}`;

/* ───────── Địa chỉ ───────── */
const NUOC_NGOAI = ['hop chung quoc', 'hoa ky', 'cong hoa', 'xingapo', 'singapore', 'oxtraylia', 'australia', 'vuong quoc', 'dai loan', 'han quoc', 'nhat ban', 'trung quoc', 'canada', 'nuoc ngoai', 'phap quoc', 'cong hoa lien bang duc'];
function cungKhuPho(s, kp) { return new RegExp('(^|[^a-z0-9])(khu pho|khu|kp)\\.?\\s*0?' + kp + '(?![0-9a-z])').test(s); }
/* Trả về: 'O' (ở tại khu phố), 'NT' ngoài tỉnh, 'NX' ngoài xã trong tỉnh, 'TX' trong xã */
function phanLoaiNoiO(dc, cd, dcGoc) {
  const s = khongDau(dc);
  if (!s) return '';
  if (dcGoc) {
    const g = khongDau(dcGoc);
    if (s === g || s.split(',')[0].trim() === g.split(',')[0].trim()) return 'O';
  }
  const ph = khongDau(cd.phuong), kp = String(cd.soKP), tinh = khongDau(cd.tinh).replace(/^(thanh pho|tinh|tp\.?)\s*/, '');
  const trongTinh = s.includes(tinh) || /tp\.?\s*hcm/.test(s);
  if (!trongTinh && NUOC_NGOAI.some(x => new RegExp('(^|[^a-z])' + x + '($|[^a-z])').test(s))) return 'NT';
  if (!trongTinh && /(^|[,\s])(tinh|thanh pho|tp\.)\s+[a-z]/.test(s)) return 'NT';
  // tên phường/xã sau chữ "phường", "xã", "đặc khu"
  const cu = s.match(/(?:^|[,\s\-])(?:phuong|xa|dac khu|p\.)\s*([a-z0-9 ]+?)\s*(?:,|$|-)/g) || [];
  const ten = cu.map(x => x.replace(/^[,\s\-]*(phuong|xa|dac khu|p\.)\s*/, '').replace(/[,\-\s]+$/, ''));
  const laPhuongNha = ten.some(t => t === ph) || s.includes('quan ' + ph);
  const khac = ten.filter(t => t !== ph && !/^\d+$/.test(t) && !cungTenDuong(t));
  if (laPhuongNha) return cungKhuPho(s, kp) ? 'O' : 'TX';
  if (khac.length || (trongTinh && ten.length)) return 'NX';
  if (cungKhuPho(s, kp)) return 'O';
  return trongTinh && !s.includes(ph) && s.split(',').length > 2 ? 'NX' : 'TX';
}
const cungTenDuong = t => /\d+ .*(quang trung|phan van tri|le duc tho)/.test(t);

/* Tách "1234/56 Quang Trung, Khu phố 10" thành số nhà và đường, để gom theo nhà và sắp thứ tự */
function tachNha(dc) {
  let s = gon(dc).replace(/^địa chỉ\s*:?\s*/i, '').replace(/^(số nhà|số|nhà số|sn)\s*:?\s*/i, '');
  s = s.replace(/^([0-9][0-9A-Za-zĐđ\/.\-]*)\s*,\s*/, '$1 ');            // "7/8, Quang Trung" → "7/8 Quang Trung"
  s = s.split(',')[0].replace(/\s*[-–.]\s*(khu phố|kp|khu)\b.*$/i, '');
  const m = s.match(/^([0-9][0-9A-Za-zĐđ\/.\-]*(?:\s+bis)?)(?=\s)\s*[-–]?\s*(.*)$/i);
  let so = m ? m[1].toUpperCase().replace(/\s+/g, ' ') : '', duong = (m ? m[2] : s).replace(/^(đường|đ\.)\s+/i, '').replace(/[\s.\-–]+$/, '').trim();
  duong = duong.replace(/\s*,?\s*(tổ|khu phố|kp)\s*\d+.*$/i, '');
  if (duong === duong.toUpperCase()) duong = duong.toLowerCase().replace(/(^|\s)(\S)/g, (a, b, c) => b + c.toUpperCase());
  return { so, duong, khoa: khongDau(duong) + '|' + so };
}
function soSanhSo(a, b) {
  const x = String(a).match(/\d+|[A-Za-z]+/g) || [], y = String(b).match(/\d+|[A-Za-z]+/g) || [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === undefined) return -1; if (y[i] === undefined) return 1;
    const p = /^\d/.test(x[i]), q = /^\d/.test(y[i]);
    if (p && q) { if (+x[i] !== +y[i]) return x[i] - y[i]; }
    else if (p !== q) return p ? 1 : -1;
    else if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  }
  return 0;
}
const soSanhNha = (a, b) => { const x = tachNha(a), y = tachNha(b), d = khongDau(x.duong).localeCompare(khongDau(y.duong)); return d || soSanhSo(x.so, y.so); };

/* ───────── Danh mục ───────── */
const DIEN = { TT: 'Thường trú', TAM: 'Tạm trú', CDK: 'Chưa đủ điều kiện đăng ký', KB: 'Khai báo thông tin cư trú', NN: 'Người nước ngoài' };
const PV = { NT: 'Ngoài tỉnh', NX: 'Ngoài xã, trong tỉnh', TX: 'Trong xã' };
const DAC = { DCNN: 'Định cư ở nước ngoài về', TON: 'Ở cơ sở tôn giáo, tín ngưỡng', XH: 'Ở cơ sở trợ giúp xã hội', TAU: 'Sống trên tàu, thuyền', BG: 'Ở khu vực biên giới' };
const DIEM_TV = {
  a: 'Bị can, bị cáo tại ngoại; người bị kết án phạt tù đang tại ngoại, hoãn hoặc tạm đình chỉ; án treo, quản chế, cải tạo không giam giữ…',
  b: 'Người bị áp dụng giáo dục tại phường, đang được hoãn hoặc tạm đình chỉ biện pháp đưa vào cơ sở giáo dục, cai nghiện, trường giáo dưỡng',
  c: 'Người trong độ tuổi nghĩa vụ quân sự hoặc có nghĩa vụ khác với Nhà nước, đi khỏi nơi cấp huyện từ 3 tháng',
  d: 'Người đi khỏi phạm vi cấp xã nơi thường trú từ 12 tháng liên tục trở lên',
};
/* nhom: nhóm hiện khi chọn; kieu: cách thay đổi danh sách; dien: diện áp dụng; ten: đúng tên trong file Excel */
const LOAI = {
  'TT+SINH': { ten: 'ĐKTT - Trẻ mới sinh', nhom: 'Thường trú tăng', kieu: 'them', dien: 'TT', dau: 1 },
  'TT+DEN': { ten: 'ĐKTT - Chuyển đến', nhom: 'Thường trú tăng', kieu: 'them', dien: 'TT', dau: 1, pv: 1 },
  'TT+NN': { ten: 'ĐKTT - Người định cư ở nước ngoài về', nhom: 'Thường trú tăng', kieu: 'them', dien: 'TT', dau: 1 },
  'TT-DI': { ten: 'TT giảm - Chuyển khẩu đi nơi khác', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1, pv: 1, noi: 'Chuyển đến nơi nào' },
  'XTT-CHET': { ten: 'Xóa ĐKTT - Chết, mất tích', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-12T': { ten: 'Xóa ĐKTT - Vắng mặt từ 12 tháng trở lên', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-HUY': { ten: 'Xóa ĐKTT - Hủy bỏ đăng ký', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-NN': { ten: 'Xóa ĐKTT - Ra nước ngoài định cư', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-QT': { ten: 'Xóa ĐKTT - Thôi, hủy, tước quốc tịch', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-CHO': { ten: 'Xóa ĐKTT - Không còn chỗ ở hợp pháp', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'TACH': { ten: 'Tách hộ', nhom: 'Hộ và thông tin', kieu: 'tach', dien: 'TT', dau: 0 },
  'KCT+': { ten: 'Không cư trú tại nơi ĐKTT - Đi khỏi (tăng)', nhom: 'Đi, về và tạm vắng', kieu: 'vang', dien: 'TT', dau: 0, pv: 1, noi: 'Nơi ở hiện tại' },
  'KCT-': { ten: 'Không cư trú tại nơi ĐKTT - Đã về lại (giảm)', nhom: 'Đi, về và tạm vắng', kieu: 've', dien: 'TT', dau: 0 },
  'TAM+': { ten: 'ĐK tạm trú mới', nhom: 'Tạm trú', kieu: 'them', dien: 'TAM', dau: 1, pv: 1 },
  'XTAM-KHAC': { ten: 'Xóa tạm trú - Chuyển đi / hết hạn (lý do khác)', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-CHET': { ten: 'Xóa tạm trú - Chết, mất tích', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-6T': { ten: 'Xóa tạm trú - Vắng mặt từ 6 tháng trở lên', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-HUY': { ten: 'Xóa tạm trú - Hủy bỏ đăng ký', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-DKTT': { ten: 'Xóa tạm trú - Đã ĐKTT tại chính nơi tạm trú', nhom: 'Tạm trú', kieu: 'cung', dien: 'TAM', dau: -1 },
  'XTAM-QT': { ten: 'Xóa tạm trú - Thôi, hủy, tước quốc tịch', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-CHO': { ten: 'Xóa tạm trú - Không còn chỗ ở hợp pháp', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'GH': { ten: 'Gia hạn tạm trú', nhom: 'Tạm trú', kieu: 'giahan', dien: 'TAM', dau: 0 },
  'CDK+': { ten: 'Chưa ĐK cư trú (thực tế cư trú) - Tăng', nhom: 'Chưa đăng ký cư trú', kieu: 'them', dien: 'CDK', dau: 1 },
  'CDK-': { ten: 'Chưa ĐK cư trú (thực tế cư trú) - Giảm', nhom: 'Chưa đăng ký cư trú', kieu: 'bot', dien: 'CDK', dau: -1 },
  'KBCT': { ten: 'Khai báo thông tin về cư trú', nhom: 'Chưa đăng ký cư trú', kieu: 'them', dien: 'KB', dau: 1 },
  'KBCT-': { ten: 'Khai báo thông tin về cư trú - Giảm', nhom: 'Chưa đăng ký cư trú', kieu: 'bot', dien: 'KB', dau: -1 },
  'TV-a': { ten: 'Tạm vắng - Điểm a K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-b': { ten: 'Tạm vắng - Điểm b K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-c': { ten: 'Tạm vắng - Điểm c K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-d': { ten: 'Tạm vắng - Điểm d K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-': { ten: 'Tạm vắng - Kết thúc (giảm)', nhom: 'Đi, về và tạm vắng', kieu: 'hetvang', dau: 0 },
  'DC-CHU': { ten: 'Điều chỉnh - Thay đổi chủ hộ', nhom: 'Hộ và thông tin', kieu: 'chuho', dau: 0 },
  'DC-HT': { ten: 'Điều chỉnh - Thay đổi thông tin hộ tịch', nhom: 'Hộ và thông tin', kieu: 'hotich', dau: 0 },
  'DC-DG': { ten: 'Điều chỉnh - Thay đổi địa chỉ do điều chỉnh địa giới', nhom: 'Hộ và thông tin', kieu: 'diagioi', dau: 0 },
  'NN+': { ten: 'Người nước ngoài - Đến cư trú', nhom: 'Người nước ngoài', kieu: 'them', dien: 'NN', dau: 1 },
  'NN-': { ten: 'Người nước ngoài - Đi khỏi', nhom: 'Người nước ngoài', kieu: 'bot', dien: 'NN', dau: -1 },
  'SUA': { ten: 'Đính chính dữ liệu', kieu: 'tudong', dau: 0 },
  'NHAP': { ten: 'Nhập từ file Excel', kieu: 'tudong', dau: 0 },
};

const CD_MAC_DINH = {
  tenKP: 'Khu phố 10', soKP: '10', phuong: 'Gò Vấp', tinh: 'Thành phố Hồ Chí Minh', ngayChot: 10, canBo: '', lanhDao: '',
  cachHoVang: 'het', nhacHan: 30, khoaSau: 10, tenNgan: 'KP10',
  mauCT12: 'Mẫu CT12 ban hành\n theo TT số 53/2025/TT-BCA\nngày 01/7/2025',
};
const trangTrong = () => ({ v: 1, cd: { ...CD_MAC_DINH }, p: [], h: [], e: [], k: {}, tay: {}, x: {}, t: Date.now() });

/* Các trường ảnh hưởng tới số liệu báo cáo */
const TRUONG_BC = ['tt', 'dien', 'hoId', 'gt', 'ns', 'vang', 'nguon', 'tv', 'dac', 'qh'];

/* ───────── Tra cứu nhanh ───────── */
function chiMuc(S) {
  const p = new Map(), h = new Map(), theoHo = new Map(), theoNha = new Map();
  for (const x of S.h) { h.set(x.id, x); theoHo.set(x.id, []); }
  for (const x of S.p) { p.set(x.id, x); if (x.hoId) { if (!theoHo.has(x.hoId)) theoHo.set(x.hoId, []); theoHo.get(x.hoId).push(x); } }
  const thu = { 'Chủ hộ': 0, 'Vợ': 1, 'Chồng': 1, 'Cha': 2, 'Mẹ': 2 };
  for (const a of theoHo.values()) a.sort((x, y) => (thu[x.qh] ?? 5) - (thu[y.qh] ?? 5) || (x.ns || '9').localeCompare(y.ns || '9'));
  for (const x of S.h) {
    const n = tachNha(x.dc); if (!n.so && !n.duong) continue;
    if (!theoNha.has(n.khoa)) theoNha.set(n.khoa, { khoa: n.khoa, so: n.so, duong: n.duong, dc: x.dc, ho: [] });
    theoNha.get(n.khoa).ho.push(x);
  }
  return { p, h, theoHo, theoNha };
}
const chuHo = (cm, hoId) => { const a = cm.theoHo.get(hoId) || []; return a.find(x => x.tt === 'o' && x.qh === 'Chủ hộ') || a.find(x => x.qh === 'Chủ hộ') || null; };
const tenChuHo = (cm, ho) => { if (!ho) return ''; const c = chuHo(cm, ho.id); return c ? c.ten : (ho.chu || ''); };

/* ───────── Áp dụng thay đổi và ghi biến động ───────── */
function kyDaChot(S) { return Object.keys(S.k).filter(k => S.k[k].chot).sort().pop() || ''; }
function kyMo(S, ngay) {           // kỳ mà một thay đổi có ngày `ngay` được tính vào
  const k = kyCua(ngay, S.cd.ngayChot), c = kyDaChot(S);
  return c && k <= c ? dichKy(c, 1) : k;
}
/* Kỳ sớm nhất chưa chốt; trước lần chốt đầu tiên thì '' (mọi sửa chữa là chỉnh số liệu gốc) */
function kyDinhChinh(S) { const c = kyDaChot(S); return c ? dichKy(c, 1) : ''; }

const bang = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
function vaBanGhi(o, dat, luc) {    // trả về giá trị cũ của các trường đã đổi
  const cu = {}; let co = false;
  for (const k in dat) if (!bang(o[k], dat[k] === '' ? undefined : dat[k]) && !(o[k] === undefined && (dat[k] === '' || dat[k] === null))) {
    cu[k] = o[k] === undefined ? null : o[k]; co = true;
    if (dat[k] === '' || dat[k] === null || dat[k] === undefined) delete o[k]; else o[k] = dat[k];
  }
  if (co) o.u = luc;
  return co ? cu : null;
}
/* th: {loai, ngay, pv, noi, lyDo, gc, ho, pMoi:[...], pSua:[{id,dat}], hMoi:[...], hSua:[{id,dat}]} */
function ghi(S, th) {
  const cm = chiMuc(S), luc = Math.max(Date.now(), (S.t || 0) + 1);
  S.t = luc;
  const e = { id: maMoi('e'), t: luc, u: luc, ngay: th.ngay, loai: th.loai, ng: [], h: [] };
  const tuDong = th.loai === 'SUA' || th.loai === 'NHAP';
  e.ky = tuDong ? kyDinhChinh(S) : kyMo(S, th.ngay);
  for (const k of ['pv', 'noi', 'lyDo', 'gc', 'cung']) if (th[k]) e[k] = th[k];
  for (const x of th.hMoi || []) { const o = { ...x, id: x.id || maMoi('h'), u: luc }; x.id = o.id; S.h.push(o); e.h.push([o.id, null]); }
  for (const x of th.pMoi || []) { const o = { tt: 'o', ...x, id: x.id || maMoi('p'), u: luc }; x.id = o.id; for (const k in o) if (o[k] === '' || o[k] == null) delete o[k]; S.p.push(o); e.ng.push([o.id, null]); }
  const trong = {};
  for (const x of th.pSua || []) { const o = cm.p.get(x.id); if (!o) continue; const cu = vaBanGhi(o, x.dat, luc); if (cu || x.giu) e.ng.push([o.id, cu || {}]); if (cu) trong[x.id] = 1; }
  for (const x of th.hSua || []) { const o = cm.h.get(x.id); if (!o) continue; const cu = vaBanGhi(o, x.dat, luc); if (cu) e.h.push([o.id, cu]); }
  if (th.ho !== undefined) e.ho = th.ho;
  if (!e.ng.length && !e.h.length) return null;
  S.e.push(e);
  return e;
}
/* Số hộ mà một nhóm người làm tăng (hộ mới có) hoặc làm giảm (hộ hết người) trong diện `dien` */
function demHoDoi(S, dien, ids, huong) {
  const cm = chiMuc(S), nhom = new Set(ids), ho = new Set(ids.map(i => cm.p.get(i)?.hoId).filter(Boolean));
  let n = 0;
  for (const h of ho) {
    const con = (cm.theoHo.get(h) || []).filter(x => x.tt === 'o' && x.dien === dien && !nhom.has(x.id));
    if (!con.length) n++;
  }
  return n;
}
function sua(S, id, dat, ngay) { return ghi(S, { loai: 'SUA', ngay: ngay || homNay(), pSua: [{ id, dat }] }); }
function suaHo(S, id, dat, ngay) { return ghi(S, { loai: 'SUA', ngay: ngay || homNay(), hSua: [{ id, dat }] }); }

/* Một cửa cho mọi loại biến động người dùng nhập.
   v: {loai, ngay, pv, noi, lyDo, gc, chon:[id], moi:[người], hoId, hoMoi:{...}, ho, han, tu, den, chuMoi, quanHe:{id:qh}, dat:{...}, dcMoi} */
function lapBienDong(S, v) {
  const L = LOAI[v.loai], cm = chiMuc(S);
  if (!L) throw new Error('Không rõ loại biến động');
  if (!/^\d{4}-\d\d-\d\d$/.test(v.ngay || '')) throw new Error('Chưa chọn ngày biến động');
  if (L.pv && !PV[v.pv]) throw new Error('Chưa chọn phạm vi (ngoài tỉnh, ngoài xã trong tỉnh hay trong xã)');
  const chon = (v.chon || []).filter(i => cm.p.has(i)), moi = v.moi || [];
  const th = { loai: v.loai, ngay: v.ngay, pv: v.pv, noi: v.noi, lyDo: v.lyDo, gc: v.gc, pMoi: [], pSua: [], hMoi: [], hSua: [] };
  const can = (n, s) => { if (!n) throw new Error(s); };
  let phu = null;

  if (L.kieu === 'them') {
    can(chon.length + moi.length, 'Chưa có người nào. Hãy nhập người mới hoặc chọn người có sẵn');
    let hoId = v.hoId, tinhHo = 0;
    if (v.hoMoi) { can(gon(v.hoMoi.dc), 'Chưa nhập địa chỉ của hộ mới'); const h = { loai: L.dien, ...v.hoMoi, id: maMoi('h') }; th.hMoi.push(h); hoId = h.id; tinhHo = 1; }
    can(hoId, 'Chưa chọn hộ');
    const dich = v.hoMoi ? th.hMoi[0] : cm.h.get(hoId);
    if (!v.hoMoi && !(cm.theoHo.get(hoId) || []).some(x => x.tt === 'o' && x.dien === L.dien && !chon.includes(x.id))) tinhHo = 1;
    const chung = { dien: L.dien, hoId, tt: 'o' };
    if (L.dien === 'TT') chung.ndk = v.ngay;
    if (L.dien === 'TAM') { chung.tu = v.tu || v.ngay; chung.han = v.han || ''; chung.nguon = v.pv; }
    if (L.dien === 'CDK' || L.dien === 'KB') chung.tu = v.tu || v.ngay;
    if (v.loai === 'TT+NN') chung.dac = ['DCNN'];
    for (const m of moi) {
      can(gon(m.ten), 'Có người chưa nhập họ tên'); can(m.gt, `Chưa chọn giới tính của ${m.ten}`); can(m.ns, `Chưa nhập ngày sinh của ${m.ten}`);
      const o = { ...m, ten: gon(m.ten).toUpperCase(), ...chung }; if (v.noi && L.dien === 'TAM' && !o.noTT) o.noTT = v.noi; if (v.noi && L.dien !== 'TAM' && !o.den) o.den = v.noi; th.pMoi.push(o);
    }
    const tuTam = [];
    for (const id of chon) {
      const o = cm.p.get(id), dat = { ...chung, qh: (v.quanHe || {})[id] ?? '', vang: '', noHT: '', lyDoXoa: '', ngayXoa: '' };
      if (L.dien === 'TAM' && v.noi) dat.noTT = v.noi;
      if (L.dien !== 'TAM') { dat.han = ''; dat.nguon = ''; }
      if (o.dien === 'TAM' && o.tt === 'o' && L.dien === 'TT') tuTam.push(o);
      th.pSua.push({ id, dat });
    }
    if (tuTam.length) { const nha = tachNha(dich.dc).khoa, cung = tuTam.filter(o => tachNha(cm.h.get(o.hoId)?.dc || '').khoa === nha); phu = { loai: cung.length ? 'XTAM-DKTT' : 'XTAM-KHAC', ids: tuTam.map(o => o.id), ho: demHoDoi(S, 'TAM', tuTam.map(o => o.id)) }; }
    th.ho = v.ho ?? tinhHo;
  } else if (L.kieu === 'bot') {
    can(chon.length, 'Chưa chọn người');
    th.ho = v.ho ?? demHoDoi(S, L.dien, chon);
    for (const id of chon) th.pSua.push({ id, dat: { tt: 'xoa', lyDoXoa: v.loai, ngayXoa: v.ngay, noDen: v.noi || '', tv: null } });
  } else if (L.kieu === 'tach') {
    can(chon.length, 'Chưa chọn người tách ra'); can(v.hoMoi && gon(v.hoMoi.dc), 'Chưa nhập địa chỉ của hộ mới'); can(v.chuMoi && chon.includes(v.chuMoi), 'Chưa chọn chủ hộ của hộ mới');
    const h = { loai: 'TT', ...v.hoMoi, id: maMoi('h') }; th.hMoi.push(h);
    for (const id of chon) th.pSua.push({ id, dat: { hoId: h.id, qh: id === v.chuMoi ? 'Chủ hộ' : ((v.quanHe || {})[id] || '') } });
    th.ho = v.ho ?? 1;
  } else if (L.kieu === 'vang') {
    can(chon.length, 'Chưa chọn người');
    for (const id of chon) th.pSua.push({ id, dat: { vang: v.pv, noHT: v.noi || '', vangTu: v.ngay }, giu: 1 });
    th.ho = v.ho ?? demHoDoi(S, 'TT', chon.concat(S.p.filter(x => x.vang && x.tt === 'o').map(x => x.id)).filter(i => chon.some(c => cm.p.get(c).hoId === cm.p.get(i).hoId)));
  } else if (L.kieu === 've') {
    can(chon.length, 'Chưa chọn người');
    const hetVang = new Set(chon.map(i => cm.p.get(i).hoId).filter(h => (cm.theoHo.get(h) || []).filter(x => x.tt === 'o' && x.dien === 'TT').every(x => x.vang)));
    th.ho = v.ho ?? hetVang.size;
    for (const id of chon) th.pSua.push({ id, dat: { vang: '', noHT: '', vangTu: '' } });
  } else if (L.kieu === 'giahan') {
    can(chon.length, 'Chưa chọn người'); can(v.han, 'Chưa nhập thời hạn mới'); can(v.han > v.ngay, 'Thời hạn mới phải sau ngày gia hạn');
    for (const id of chon) th.pSua.push({ id, dat: { han: v.han }, giu: 1 });
    th.ho = v.ho ?? new Set(chon.map(i => cm.p.get(i).hoId)).size;
  } else if (L.kieu === 'tamvang') {
    can(chon.length, 'Chưa chọn người');
    for (const id of chon) th.pSua.push({ id, dat: { tv: { diem: v.loai.slice(3), tu: v.ngay, den: v.den || '', noi: v.noi || '' } } });
  } else if (L.kieu === 'hetvang') {
    can(chon.length, 'Chưa chọn người');
    for (const id of chon) th.pSua.push({ id, dat: { tv: null } });
  } else if (L.kieu === 'chuho') {
    can(v.chuMoi, 'Chưa chọn chủ hộ mới');
    const o = cm.p.get(v.chuMoi);
    for (const x of cm.theoHo.get(o.hoId) || []) if (x.tt === 'o') {
      const q = x.id === o.id ? 'Chủ hộ' : ((v.quanHe || {})[x.id] ?? (x.qh === 'Chủ hộ' ? '' : x.qh));
      if ((q || '') !== (x.qh || '')) th.pSua.push({ id: x.id, dat: { qh: q || '' } });
    }
    can(th.pSua.length, 'Người này đang là chủ hộ rồi'); th.ho = v.ho ?? 1; th.dem = 1;
  } else if (L.kieu === 'hotich') {
    can(chon.length === 1, 'Chọn đúng một người'); can(v.dat && Object.keys(v.dat).length, 'Chưa nhập thông tin thay đổi');
    th.pSua.push({ id: chon[0], dat: v.dat }); th.ho = v.ho ?? 1;
  } else if (L.kieu === 'diagioi') {
    can(v.hoId, 'Chưa chọn hộ'); can(gon(v.dcMoi), 'Chưa nhập địa chỉ mới');
    th.hSua.push({ id: v.hoId, dat: { dc: gon(v.dcMoi) } });
    for (const x of cm.theoHo.get(v.hoId) || []) if (x.tt === 'o') th.pSua.push({ id: x.id, dat: {}, giu: 1 });
    th.ho = v.ho ?? 1;
  } else throw new Error('Loại này phần mềm tự ghi');

  const e = ghi(S, th);
  if (!e) throw new Error('Không có gì thay đổi so với hiện tại');
  if (th.dem) e.dem = th.dem;
  if (phu) {
    const e2 = { id: maMoi('e'), t: ++S.t, u: S.t, ngay: v.ngay, ky: e.ky, loai: phu.loai, ng: phu.ids.map(i => [i, {}]), h: [], ho: phu.ho, cung: e.id };
    S.e.push(e2); e.cung = e2.id;
  }
  return e;
}
const soNguoi = e => e.dem ?? e.ng.length;

/* Hủy một biến động ghi nhầm: trả mọi thông tin về như trước */
function huyBienDong(S, id) {
  const e = S.e.find(x => x.id === id); if (!e) throw new Error('Không tìm thấy biến động');
  const chot = kyDaChot(S);
  if (e.ky && chot && e.ky <= chot) throw new Error(`Kỳ ${tenKy(e.ky)} đã chốt. Mở lại kỳ rồi mới hủy được`);
  const cung = e.cung ? S.e.find(x => x.id === e.cung) : null, nhom = [e, cung].filter(Boolean), boQua = new Set(nhom.map(x => x.id));
  const dinh = new Set(e.ng.map(x => x[0])), dinhH = new Set(e.h.map(x => x[0]));
  const sau = S.e.filter(x => !boQua.has(x.id) && x.t > e.t && (x.ng.some(n => dinh.has(n[0])) || x.h.some(n => dinhH.has(n[0]))));
  if (sau.length) throw new Error(`Sau biến động này còn ${sau.length} thay đổi khác của cùng người hoặc cùng hộ. Hãy hủy các thay đổi đó trước, bắt đầu từ cái mới nhất`);
  const cm = chiMuc(S), luc = ++S.t, bo = { p: new Set(), h: new Set() };
  for (const x of nhom) {
    for (const [i, cu] of x.ng) { const o = cm.p.get(i); if (!o) continue; if (cu === null) bo.p.add(i); else vaBanGhi(o, cu, luc); }
    for (const [i, cu] of x.h) { const o = cm.h.get(i); if (!o) continue; if (cu === null) bo.h.add(i); else vaBanGhi(o, cu, luc); }
    S.x[x.id] = luc;
  }
  for (const i of [...bo.p, ...bo.h]) S.x[i] = luc;
  S.p = S.p.filter(x => !bo.p.has(x.id)); S.h = S.h.filter(x => !bo.h.has(x.id)); S.e = S.e.filter(x => !boQua.has(x.id));
}

/* ───────── Tính số liệu báo cáo ───────── */
const nguoiCot = [];   // [tên cột, điều kiện(bản ghi, đủ 14)]
const them = (...a) => nguoiCot.push(a);
them('TT', r => r.dien === 'TT'); them('TT.nu', r => r.dien === 'TT' && r.gt === 'Nữ'); them('TT.14', (r, m) => r.dien === 'TT' && m);
for (const v of ['NT', 'NX', 'TX']) {
  them('V' + v, r => r.dien === 'TT' && r.vang === v); them(`V${v}.nu`, r => r.dien === 'TT' && r.vang === v && r.gt === 'Nữ'); them(`V${v}.14`, (r, m) => r.dien === 'TT' && r.vang === v && m);
  them('T' + v, r => r.dien === 'TAM' && r.nguon === v); them(`T${v}.nu`, r => r.dien === 'TAM' && r.nguon === v && r.gt === 'Nữ'); them(`T${v}.14`, (r, m) => r.dien === 'TAM' && r.nguon === v && m);
}
for (const d of ['CDK', 'KB', 'NN']) { them(d, r => r.dien === d); them(d + '.nu', r => r.dien === d && r.gt === 'Nữ'); them(d + '.14', (r, m) => r.dien === d && m); }
them('TV', r => !!r.tv); them('TV.nu', r => !!r.tv && r.gt === 'Nữ');
for (const k of Object.keys(DAC)) for (const d of ['TT', 'TAM']) them(`D${k}.${d}`, r => r.dien === d && (r.dac || []).includes(k));

const layBC = o => { const r = {}; for (const k of TRUONG_BC) if (o[k] !== undefined) r[k] = o[k]; return r; };
const cotCuaNguoi = (r, den) => { if (!r || r.tt !== 'o') return []; const m = duTuoi(r.ns, 14, den), a = []; for (const [t, dk] of nguoiCot) if (dk(r, m)) a.push(t); return a; };
/* Hộ: mỗi hộ chỉ thuộc một phạm vi (theo chủ hộ, không có thì theo số đông), trừ khi chọn cách đếm "từng phạm vi" */
function cotCuaHo(ds, cach) {
  const a = [], o = ds.filter(r => r.tt === 'o'), co = d => o.filter(r => r.dien === d);
  const phamVi = (n, k) => { const c = n.find(r => r.qh === 'Chủ hộ' && r[k]); if (c) return c[k]; const d = {}; let t = ''; for (const r of n) if (r[k]) { d[r[k]] = (d[r[k]] || 0) + 1; if (!t || d[r[k]] > d[t]) t = r[k]; } return t; };
  const tt = co('TT'), tam = co('TAM');
  if (tt.length) {
    a.push('TT');
    if (cach === 'tung') { for (const v of new Set(tt.map(r => r.vang).filter(Boolean))) a.push('V' + v); }
    else if (tt.every(r => r.vang)) a.push('V' + phamVi(tt, 'vang'));
  }
  if (tam.length) { const v = phamVi(tam, 'nguon'); if (v) a.push('T' + v); }
  for (const d of ['CDK', 'KB', 'NN']) if (co(d).length) a.push(d);
  for (const k of Object.keys(DAC)) { if (tt.some(r => (r.dac || []).includes(k))) a.push(`D${k}.TT`); if (tam.some(r => (r.dac || []).includes(k))) a.push(`D${k}.TAM`); }
  return a;
}
function quayLui(m, e) {
  for (const [i, cu] of e.ng) {
    if (cu === null) { m.delete(i); continue; }
    const r = m.get(i); if (!r) continue;
    const n = { ...r }; let co = 0;
    for (const k in cu) if (TRUONG_BC.includes(k)) { if (cu[k] === null) delete n[k]; else n[k] = cu[k]; co = 1; }
    if (co) m.set(i, n);
  }
}
/* Trạng thái danh sách tại cuối kỳ `ky` (bỏ qua các biến động của kỳ sau) */
function trangThaiCuoiKy(S, ky) {
  const m = new Map(); for (const o of S.p) m.set(o.id, layBC(o));
  for (const e of [...S.e].sort((a, b) => b.t - a.t)) if (e.ky && e.ky > ky) quayLui(m, e);
  return m;
}
function dem(m, den, cach) {
  const nk = {}, ho = {}, theoHo = new Map(), khongRo = [];
  for (const [t] of nguoiCot) nk[t] = 0;
  for (const [i, r] of m) {
    if (r.tt !== 'o') continue;
    for (const c of cotCuaNguoi(r, den)) nk[c]++;
    if (r.dien === 'TAM' && !r.nguon) khongRo.push(i);
    const h = r.hoId || '?' + i; if (!theoHo.has(h)) theoHo.set(h, []); theoHo.get(h).push(r);
  }
  for (const ds of theoHo.values()) for (const c of cotCuaHo(ds, cach)) ho[c] = (ho[c] || 0) + 1;
  return { nk, ho, khongRo };
}
function baoCao(S, ky) {
  const cach = S.cd.cachHoVang, { tu, den } = khoangKy(ky, S.cd.ngayChot), denTruoc = congNgay(tu, -1);
  const m = trangThaiCuoiKy(S, ky), nay = dem(m, den, cach), trong = [];
  for (const e of [...S.e].sort((a, b) => b.t - a.t)) if (e.ky === ky) {
    const sa = new Map(); for (const [i] of e.ng) sa.set(i, m.get(i));
    quayLui(m, e); trong.unshift({ e, sa });
  }
  const truoc = dem(m, denTruoc, cach);
  // chạy tới từng biến động để có tăng, giảm và danh sách người trong từng ô
  const nk = {}, ho = {}, muc = (b, c) => b[c] || (b[c] = { tang: [], giam: [] });
  for (const [i, r] of m) {        // đủ 14 tuổi trong kỳ
    if (r.tt !== 'o') continue;
    const a = duTuoi(r.ns, 14, denTruoc), b = duTuoi(r.ns, 14, den);
    if (a !== b) for (const c of cotCuaNguoi(r, den)) if (c.endsWith('.14')) muc(nk, c).tang.push([i, '14']);
  }
  const theoHo = new Map(); for (const [i, r] of m) if (r.hoId) { if (!theoHo.has(r.hoId)) theoHo.set(r.hoId, new Set()); theoHo.get(r.hoId).add(i); }
  const cotHo = h => new Set(cotCuaHo([...(theoHo.get(h) || [])].map(i => m.get(i)), cach));
  let dinhChinh = 0;
  for (const { e, sa } of trong) {
    const ho0 = new Map(), dung = new Set();
    for (const [i] of e.ng) { const a = m.get(i), b = sa.get(i); if (a?.hoId) dung.add(a.hoId); if (b?.hoId) dung.add(b.hoId); }
    for (const h of dung) ho0.set(h, cotHo(h));
    let doi = false;
    for (const [i] of e.ng) {
      const a = m.get(i), b = sa.get(i), x = new Set(cotCuaNguoi(a, den)), y = new Set(cotCuaNguoi(b, den));
      for (const c of y) if (!x.has(c)) { muc(nk, c).tang.push([i, e.id]); doi = true; }
      for (const c of x) if (!y.has(c)) { muc(nk, c).giam.push([i, e.id]); doi = true; }
      if (a?.hoId && a.hoId !== b?.hoId) theoHo.get(a.hoId)?.delete(i);
      if (b) { m.set(i, b); if (b.hoId) { if (!theoHo.has(b.hoId)) theoHo.set(b.hoId, new Set()); theoHo.get(b.hoId).add(i); } } else m.delete(i);
    }
    for (const h of dung) { const x = ho0.get(h), y = cotHo(h); for (const c of y) if (!x.has(c)) { muc(ho, c).tang.push([h, e.id]); doi = true; } for (const c of x) if (!y.has(c)) { muc(ho, c).giam.push([h, e.id]); doi = true; } }
    if (doi && (e.loai === 'SUA' || e.loai === 'NHAP')) dinhChinh++;
  }
  return { ky, tu, den, truoc, nay, nk, ho, bienDong: trong.map(x => x.e), dinhChinh, khongRo: nay.khongRo };
}

/* Bảng ánh xạ ô cộng dồn của CT12: [dòng kỳ trước, cột, loại, tên cột số liệu] */
const CONG_DON = [];
{
  const a = (d, ...ds) => { for (const [c, l, t] of ds) CONG_DON.push([d, c, l, t]); };
  a(14, ['B', 'ho', 'TT'], ['C', 'nk', 'TT'], ['D', 'nk', 'TT.nu'], ['E', 'nk', 'TT.14'],
    ['J', 'ho', 'VNT'], ['K', 'nk', 'VNT'], ['L', 'nk', 'VNT.nu'], ['M', 'nk', 'VNT.14'],
    ['N', 'ho', 'VNX'], ['O', 'nk', 'VNX'], ['P', 'nk', 'VNX.nu'], ['Q', 'nk', 'VNX.14'],
    ['R', 'ho', 'VTX'], ['S', 'nk', 'VTX'], ['T', 'nk', 'VTX.nu'], ['U', 'nk', 'VTX.14']);
  a(24, ['F', 'ho', 'TNT'], ['G', 'nk', 'TNT'], ['I', 'nk', 'TNT.nu'], ['J', 'nk', 'TNT.14'],
    ['K', 'ho', 'TNX'], ['L', 'nk', 'TNX'], ['N', 'nk', 'TNX.nu'], ['O', 'nk', 'TNX.14'],
    ['P', 'ho', 'TTX'], ['Q', 'nk', 'TTX'], ['S', 'ho', 'KB'], ['T', 'nk', 'KB']);
  a(36, ['A', 'ho', 'CDK'], ['B', 'nk', 'CDK'], ['D', 'nk', 'CDK.nu'], ['F', 'nk', 'CDK.14'], ['M', 'nk', 'TV'], ['O', 'nk', 'TV.nu']);
  const c = 'ABCDEFGHIJKLMNOPQRST'; let i = 0;
  for (const k of ['DCNN', 'TON', 'XH', 'TAU', 'BG']) for (const d of ['TT', 'TAM']) { a(48, [c[i++], 'ho', `D${k}.${d}`]); a(48, [c[i++], 'nk', `D${k}.${d}`]); }
}
/* Ô cộng dồn phải nhập tay: kỳ trước tự lấy từ kỳ này của tháng trước */
const TAY_DON = [[36, 'I'], [36, 'J'], [36, 'K'], [36, 'L'], [36, 'R'], [36, 'S'], [36, 'T'], [36, 'U']];
/* Ô nhập tay là số đang có (không phải phát sinh): kỳ sau để trống thì lấy lại số kỳ trước */
const KE_THUA = new RegExp('^(KV8!(A6|A116|[A-Z]+(50|54|60|85|11[0-4])|[CGJM]99)|CT12!(A93|[PRT]93)|CV777!(Y|Z|AB|AC|AD)12)$');

const giaTriTay = (S, ky, o) => { const x = S.tay[ky]?.[o]; return x && x[0] !== null && x[0] !== '' ? x[0] : undefined; };
function keThua(S, ky, o) { for (const k of Object.keys(S.tay).filter(k => k < ky).sort().reverse()) { const v = giaTriTay(S, k, o); if (v !== undefined) return v; } return undefined; }
function datTay(S, ky, o, v) { const luc = ++S.t; (S.tay[ky] || (S.tay[ky] = {}))[o] = [v === '' || v === undefined ? null : v, luc]; }

/* Trả về mọi giá trị ô của ba biểu + nguồn của từng ô ('tu' tự tính, 'tay' nhập tay, 'ke' lấy lại kỳ trước) */
function soLieuBieu(S, ky, mau, bc) {
  bc = bc || baoCao(S, ky);
  const o = { CT12: {}, KV8: {}, CV777: {} }, nguon = {}, them = {};
  const dat = (ref, v, n) => { const [s, r] = ref.split('!'); o[s][r] = v; nguon[ref] = n; };
  const soCuoi = (k, d, c, sau) => {        // số "kỳ này" của ô cộng dồn nhập tay
    if (S.k[k]?.chot && S.k[k].so) return S.k[k].so.CT12[c + (d + 3)] || 0;
    if (sau > 36) return 0;
    const t = giaTriTay(S, k, `CT12!${c}${d}`), co = t !== undefined ? t : (Object.keys(S.tay).some(x => x < k) || Object.keys(S.k).some(x => x < k) ? soCuoi(dichKy(k, -1), d, c, sau + 1) : 0);
    return co + (giaTriTay(S, k, `CT12!${c}${d + 1}`) || 0) - (giaTriTay(S, k, `CT12!${c}${d + 2}`) || 0);
  };
  for (const [d, c, l, t] of CONG_DON) {
    dat(`CT12!${c}${d}`, bc.truoc[l][t] || 0, 'tu');
    dat(`CT12!${c}${d + 1}`, bc[l][t]?.tang.length || 0, 'tu');
    dat(`CT12!${c}${d + 2}`, bc[l][t]?.giam.length || 0, 'tu');
  }
  for (const [d, c] of TAY_DON) { dat(`CT12!${c}${d}`, soCuoi(dichKy(ky, -1), d, c, 0), 'tu'); dat(`CT12!${c}${d + 1}`, 0, 'nhap'); dat(`CT12!${c}${d + 2}`, 0, 'nhap'); }
  // Mục IV: đếm theo biến động
  const E = bc.bienDong, n = (l, pv) => E.filter(e => e.loai === l && (!pv || e.pv === pv)).reduce((s, e) => s + soNguoi(e), 0);
  const h = (re, pv) => E.filter(e => re.test(e.loai) && (!pv || e.pv === pv)).reduce((s, e) => s + (e.ho || 0), 0);
  const iv = {
    C61: n('TT+SINH'), D61: h(/^TT\+DEN$/, 'NT'), E61: n('TT+DEN', 'NT'), F61: h(/^TT\+DEN$/, 'NX'), G61: n('TT+DEN', 'NX'), H61: h(/^TT\+DEN$/, 'TX'), I61: n('TT+DEN', 'TX'), J61: n('TT+NN'),
    K61: h(/^TACH$/), L61: n('TACH'), M61: h(/^XTT-/), O61: n('XTT-CHET'), P61: n('XTT-12T'), Q61: n('XTT-HUY'), R61: n('XTT-NN'), S61: n('XTT-QT'), T61: n('XTT-CHO'),
    D68: h(/^TAM\+$/, 'NT'), E68: n('TAM+', 'NT'), G68: h(/^TAM\+$/, 'NX'), H68: n('TAM+', 'NX'), J68: h(/^TAM\+$/, 'TX'), K68: n('TAM+', 'TX'),
    L68: h(/^XTAM-/), N68: n('XTAM-CHET'), O68: n('XTAM-6T'), P68: n('XTAM-HUY'), Q68: n('XTAM-DKTT'), R68: n('XTAM-QT'), S68: n('XTAM-CHO'), T68: h(/^GH$/), U68: n('GH'),
    F76: h(/^KBCT$/), G76: n('KBCT'), H76: h(/^DC-/), J76: n('DC-CHU'), K76: n('DC-HT'), L76: n('DC-DG'), Q76: n('TV-a'), R76: n('TV-b'), S76: n('TV-c'), T76: n('TV-d'),
  };
  for (const k in iv) dat('CT12!' + k, iv[k], 'tu');
  dat('KV8!O35', bc.nay.ho.NN || 0, 'tu'); dat('KV8!S40', bc.nay.nk.NN || 0, 'tu'); dat('CV777!Z12', bc.nay.ho.NN || 0, 'tu');
  // Phần mẫu in không có cột: cộng thẳng vào công thức tổng
  const cong = (ref, v) => { if (v) them[ref] = v; };
  for (const [d, x] of [[24, bc.truoc.nk], [27, bc.nay.nk]]) { cong(`CT12!D${d}`, x['TTX.nu']); cong(`CT12!E${d}`, x['TTX.14']); }
  for (const [d, k] of [[25, 'tang'], [26, 'giam']]) { cong(`CT12!D${d}`, bc.nk['TTX.nu']?.[k].length); cong(`CT12!E${d}`, bc.nk['TTX.14']?.[k].length); }
  cong('CT12!N4', bc.nay.nk['KB.nu']); cong('CT12!Q4', bc.nay.nk['KB.14']); cong('KV8!M40', bc.nay.nk['KB.nu']); cong('KV8!P40', bc.nay.nk['KB.14']);
  cong('KV8!U35', bc.nay.nk['NN.nu']); cong('KV8!X35', bc.nay.nk['NN.14']);
  // Ô nhập tay
  for (const [s, r, , khoa] of mau.o) {
    const ref = s + '!' + r, t = giaTriTay(S, ky, ref);
    if (khoa) { nguon[ref] = 'khoa'; continue; }
    if (t !== undefined) { dat(ref, t, 'tay'); continue; }
    if (nguon[ref]) continue;
    const k = KE_THUA.test(ref) ? keThua(S, ky, ref) : undefined;
    if (k !== undefined) dat(ref, k, 'ke'); else { nguon[ref] = 'nhap'; if (s !== 'KV8') o[s][r] = 0; }
  }
  // Công thức của mẫu (cho phép ghi đè bằng tay)
  const ct = mau.ct || (mau.ct = docCongThuc(mau)), kq = tinhCongThuc(ct, o, them, (ref) => giaTriTay(S, ky, ref));
  for (const ref in kq.tay) nguon[ref] = 'tay';
  for (const ref in ct) if (!nguon[ref]) nguon[ref] = 'ct';
  return { o, nguon, them, bc, canhBao: doiChieu(S, bc, o) };
}
/* So "kỳ này" theo công thức của mẫu với số đếm thật trong danh sách */
function doiChieu(S, bc, o) {
  const l = [], nhan = { ho: 'hộ', nk: 'nhân khẩu' };
  for (const [d, c, k, t] of CONG_DON) { const a = o.CT12[c + (d + 3)] || 0, b = bc.nay[k][t] || 0; if (a !== b) l.push({ o: c + (d + 3), bieu: a, that: b, loai: nhan[k], cot: t }); }
  return l;
}

/* ───────── Công thức trong mẫu ───────── */
const TRANG = { CT12: 'xl/worksheets/sheet1.xml', KV8: 'xl/worksheets/sheet2.xml', CV777: 'xl/worksheets/sheet3.xml' };
const TEN_TRANG = { 'CT12': 'CT12', 'KV8 (TT89)': 'KV8', 'CV777-TTCT': 'CV777' };
const boMa = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const maHoa = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function docCongThuc(mau) {
  const ct = {};
  for (const s in TRANG) for (const m of mau.tep[TRANG[s]].matchAll(/<c r="([A-Z]+\d+)"[^>]*><f>([^<]*)<\/f>/g)) ct[s + '!' + m[1]] = boMa(m[2]);
  return ct;
}
const cotSo = c => { let n = 0; for (const x of c) n = n * 26 + x.charCodeAt(0) - 64; return n; };
const cotChu = n => { let s = ''; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
function tinhCongThuc(ct, o, them, tay) {
  const xong = {}, dang = new Set(), laTay = {};
  const lay = ref => {
    if (!(ref in ct)) { const [s, r] = ref.split('!'), v = o[s][r]; return typeof v === 'number' ? v : (parseFloat(v) || 0); }
    if (ref in xong) return xong[ref];
    if (dang.has(ref)) return 0;
    dang.add(ref);
    const t = tay(ref); let v;
    if (t !== undefined) { v = +t || 0; laTay[ref] = 1; } else v = tinh(ct[ref], ref.split('!')[0]) + (them[ref] || 0);
    xong[ref] = v; const [s, r] = ref.split('!'); o[s][r] = v; dang.delete(ref); return v;
  };
  function tinh(bt, trang) {
    const tk = bt.match(/'[^']+'!|\$?[A-Z]{1,3}\$?\d+|\d+(?:\.\d+)?|SUM|[()+\-*/,:]/g) || []; let i = 0;
    const ref1 = () => { let s = trang; if (/!$/.test(tk[i])) { s = TEN_TRANG[tk[i].slice(1, -2)]; i++; } return s + '!' + tk[i++].replace(/\$/g, ''); };
    const nhanTu = () => {
      const t = tk[i];
      if (t === '(') { i++; const v = tong(); i++; return v; }
      if (t === '-') { i++; return -nhanTu(); }
      if (t === '+') { i++; return nhanTu(); }
      if (t === 'SUM') {
        i += 2; let v = 0;
        while (tk[i] !== ')') {
          if (tk[i] === ',') { i++; continue; }
          const a = ref1(); if (tk[i] === ':') { i++; const b = ref1(), [s, x] = a.split('!'), y = b.split('!')[1], p = x.match(/([A-Z]+)(\d+)/), q = y.match(/([A-Z]+)(\d+)/); for (let r = +p[2]; r <= +q[2]; r++) for (let c = cotSo(p[1]); c <= cotSo(q[1]); c++) v += lay(s + '!' + cotChu(c) + r); } else v += lay(a);
        }
        i++; return v;
      }
      if (/^\d/.test(t)) { i++; return +t; }
      return lay(ref1());
    };
    const tich = () => { let v = nhanTu(); while (tk[i] === '*' || tk[i] === '/') { const p = tk[i++], w = nhanTu(); v = p === '*' ? v * w : (w ? v / w : 0); } return v; };
    const tong = () => { let v = tich(); while (tk[i] === '+' || tk[i] === '-') { const p = tk[i++], w = tich(); v = p === '+' ? v + w : v - w; } return v; };
    return tong();
  }
  for (const ref in ct) lay(ref);
  return { tay: laTay };
}
/* Chữ thay đổi theo kỳ trên biểu */
function chuTheoKy(S, ky, ngayLap) {
  const cd = S.cd, { tu, den } = khoangKy(ky, cd.ngayChot), [y, m, d] = (ngayLap || homNay()).split('-').map(Number), t = (o) => giaTriTay(S, ky, o);
  const tinh = cd.tinh.replace(/^Thành phố /, 'TP.').toUpperCase(), ngan = cd.tinh.replace(/^Thành phố Hồ Chí Minh$/, 'Tp.HCM').replace(/^Tỉnh /, '');
  const daDe = `CÔNG AN ${tinh}\nCÔNG AN PHƯỜNG ${cd.phuong.toUpperCase()}\nSố:        /BC-CAP`;
  const kv = khoangKy(ky, cd.ngayChot), nn = s => { const [a, b, c] = s.split('-'); return `${c} / ${b} / ${a}`; };
  return {
    CT12: { A1: daDe, F1: `THỐNG KÊ TÌNH HÌNH, KẾT QUẢ ĐĂNG KÝ, QUẢN LÝ CƯ TRÚ\n(Từ ngày ${hienNgay(tu)} đến ngày ${hienNgay(den)})`, S1: cd.mauCT12,
      A95: `${ngan}, ngày ${d} tháng ${m} năm ${y}\nCÁN BỘ THỐNG KÊ\n(Ký, ghi rõ họ tên)\n(Chữ ký số của cán bộ thống kê)${cd.canBo ? '\n\n\n' + cd.canBo : ''}`,
      O95: `${ngan}, ngày ${d} tháng ${m} năm ${y}\nTHỦ TRƯỞNG CƠ QUAN\n(Ký, ghi rõ họ tên và đóng dấu)\n(Chữ ký số của Thủ trưởng cơ quan)${cd.lanhDao ? '\n\n\n' + cd.lanhDao : ''}` },
    KV8: { A1: daDe, A2: `BÁO CÁO TÌNH HÌNH, KẾT QUẢ\n CÔNG TÁC CỦA CẢNH SÁT KHU VỰC\n(Từ ngày ${nn(kv.tu)} đến ngày ${nn(kv.den)})`,
      A4: t('KV8!A4') || 'Tình hình ANCT:                         ; tình hình TTXH:                         .', A6: t('KV8!A6') || keThua(S, ky, 'KV8!A6') || '', A116: t('KV8!A116') || keThua(S, ky, 'KV8!A116') || '',
      Y119: `${cd.phuong}, ngày ${d} tháng ${m} năm ${y}` },
    CV777: { A2: `CÔNG AN PHƯỜNG ${cd.phuong.toUpperCase()}`, A5: `Hộ khẩu, nhân khẩu đang thực tế cư trú tính đến ${hienNgay(den)}`, Y16: `${cd.phuong}, ngày ${d} tháng ${m} năm ${y}`, B12: cd.tenNgan },
  };
}
function chotKy(S, ky, mau) {
  const c = kyDaChot(S);
  if (c && ky !== dichKy(c, 1)) throw new Error(`Phải chốt lần lượt: kỳ tiếp theo là ${tenKy(dichKy(c, 1))}`);
  const s = soLieuBieu(S, ky, mau), luc = ++S.t;
  // Sửa chữa trước lần chốt đầu tiên thuộc số liệu gốc nên không gắn kỳ; từ đây về sau mới gắn
  S.k[ky] = { chot: luc, so: s.o, u: luc };
}
function moKy(S, ky) {
  const c = kyDaChot(S); if (c !== ky) throw new Error(`Chỉ mở lại được kỳ chốt gần nhất (${tenKy(c)})`);
  S.k[ky] = { u: ++S.t };
}

/* ───────── Kiểm tra dữ liệu ───────── */
const LOI = {
  hetHan: ['Tạm trú đã hết hạn', 'Gia hạn hoặc xóa tạm trú cho đúng thực tế', 1],
  sapHan: ['Tạm trú sắp hết hạn', 'Nhắc người dân làm thủ tục gia hạn trước ít nhất 15 ngày', 1],
  tvHet: ['Tạm vắng đã quá ngày hẹn về', 'Xác minh và kết thúc tạm vắng nếu đã về', 1],
  trungCC: ['Trùng số định danh', 'Hai dòng cùng một số: xóa dòng thừa hoặc sửa số sai', 1],
  saiCC: ['Số định danh không khớp', 'Số không đủ 12 chữ số, hoặc không khớp giới tính, năm sinh', 1],
  thieuCC: ['Chưa có số định danh', 'Bổ sung số định danh cá nhân', 0],
  trungTen: ['Trùng họ tên và ngày sinh', 'Có thể là một người bị nhập hai lần', 1],
  thieuNS: ['Thiếu ngày sinh', 'Không tính được độ tuổi', 1],
  thieuGT: ['Thiếu giới tính', 'Không tính được cột nhân khẩu nữ', 1],
  khongChu: ['Hộ chưa có chủ hộ', 'Chọn chủ hộ trong số thành viên', 1],
  nhieuChu: ['Hộ có nhiều chủ hộ', 'Chỉ giữ một chủ hộ', 1],
  thieuQH: ['Chưa ghi quan hệ với chủ hộ', 'Bổ sung khi rà soát tại hộ', 0],
  thieuNguon: ['Tạm trú chưa rõ nơi thường trú', 'Chưa phân được ngoài tỉnh, ngoài xã hay trong xã nên không vào báo cáo', 1],
  lechPV: ['Phạm vi không khớp địa chỉ', 'Địa chỉ ghi một nơi nhưng phân loại một nơi khác', 1],
  quaDai: ['Thời hạn tạm trú quá 2 năm', 'Luật Cư trú cho phép tối đa 2 năm mỗi lần', 0],
  tuoiCao: ['Trên 100 tuổi', 'Xác minh còn sống hay đã mất', 0],
  raDiaChi: ['Địa chỉ cần rà soát khu phố', 'File gốc ghi chú địa chỉ này trùng danh sách khu phố khác quản lý', 0],
};
function loiSoDinhDanh(p) {
  const c = p.cc; if (!c) return '';
  if (!/^\d{12}$/.test(c)) return /^\d{9}$/.test(c) ? 'số CMND cũ 9 chữ số' : 'không đủ 12 chữ số';
  const g = +c[3], nam = p.ns ? +p.ns.slice(0, 4) : 0;
  if (p.gt && (g % 2 === 1) !== (p.gt === 'Nữ')) return 'chữ số thứ 4 không khớp giới tính';
  if (nam) { if (Math.floor(g / 2) !== Math.floor(nam / 100) - 19) return 'chữ số thứ 4 không khớp thế kỷ sinh'; if (c.slice(4, 6) !== String(nam).slice(2)) return `số ghi năm sinh ${c.slice(4, 6)}, hồ sơ ghi ${nam}`; }
  return '';
}
function kiemTra(S, ngay) {
  ngay = ngay || homNay();
  const cm = chiMuc(S), kq = {}; for (const k in LOI) kq[k] = [];
  const cc = new Map(), tn = new Map(), dsO = S.p.filter(p => p.tt === 'o'), bo = (o, k) => (o.bq || []).includes(k);
  const vao = (k, id, gc) => kq[k].push({ id, gc: gc || '' });
  for (const p of dsO) {
    if (p.cc) { if (!cc.has(p.cc)) cc.set(p.cc, []); cc.get(p.cc).push(p); } else if (!bo(p, 'thieuCC')) vao('thieuCC', p.id);
    const k = khongDau(p.ten) + '|' + p.ns; if (p.ns) { if (!tn.has(k)) tn.set(k, []); tn.get(k).push(p); } else vao('thieuNS', p.id);
    if (!p.gt) vao('thieuGT', p.id);
    const l = loiSoDinhDanh(p); if (l && !bo(p, 'saiCC')) vao('saiCC', p.id, l);
    if (p.dien === 'TAM') {
      if (!p.nguon) vao('thieuNguon', p.id);
      if (p.han) { const c = cachNgay(ngay, p.han); if (c < 0) vao('hetHan', p.id, `hết hạn ${hienNgay(p.han)}, quá ${-c} ngày`); else if (c <= S.cd.nhacHan) vao('sapHan', p.id, `còn ${c} ngày, hạn ${hienNgay(p.han)}`); if (p.tu && p.tu.length === 10 && p.han > congThang(p.tu, 24) && !bo(p, 'quaDai')) vao('quaDai', p.id, `${hienNgay(p.tu)} đến ${hienNgay(p.han)}`); }
      if (p.nguon && p.noTT && !bo(p, 'lechPV')) { const v = phanLoaiNoiO(p.noTT, S.cd); if (v && (v === 'O' ? 'TX' : v) !== p.nguon) vao('lechPV', p.id, `ghi ${PV[p.nguon]}; địa chỉ: ${p.noTT}`); }
    }
    if (p.dien === 'TT') {
      if (!p.qh && !bo(p, 'thieuQH')) vao('thieuQH', p.id);
      if (p.vang && p.noHT && !bo(p, 'lechPV')) { const v = phanLoaiNoiO(p.noHT, S.cd, cm.h.get(p.hoId)?.dc); if (v && v !== p.vang) vao('lechPV', p.id, `ghi ${PV[p.vang]}; địa chỉ: ${p.noHT}`); }
    }
    if (p.tv?.den && p.tv.den < ngay) vao('tvHet', p.id, `hẹn về ${hienNgay(p.tv.den)}`);
    if (p.ns && tuoi(p.ns, ngay) > 100 && !bo(p, 'tuoiCao')) vao('tuoiCao', p.id, `${tuoi(p.ns, ngay)} tuổi`);
    if (p.rs && !bo(p, 'raDiaChi')) vao('raDiaChi', p.id);
  }
  for (const a of cc.values()) if (a.length > 1) for (const p of a) if (!bo(p, 'trungCC')) vao('trungCC', p.id, `cùng số với ${a.filter(x => x !== p).map(x => x.ten).join(', ')}`);
  for (const a of tn.values()) if (a.length > 1 && !(a.every(p => p.cc) && new Set(a.map(p => p.cc)).size === 1)) for (const p of a) if (!bo(p, 'trungTen')) vao('trungTen', p.id, `cùng tên, ngày sinh với người ở ${a.filter(x => x !== p).map(x => cm.h.get(x.hoId)?.dc || '?').join('; ')}`);
  for (const h of S.h) {
    const a = (cm.theoHo.get(h.id) || []).filter(p => p.tt === 'o'); if (!a.length || a[0].dien !== 'TT') continue;
    const c = a.filter(p => p.qh === 'Chủ hộ').length;
    if (!c) kq.khongChu.push({ ho: h.id, gc: `${a.length} nhân khẩu` }); if (c > 1) kq.nhieuChu.push({ ho: h.id, gc: `${c} chủ hộ` });
  }
  return kq;
}

/* ───────── Gộp dữ liệu hai máy ─────────
   Bản ghi sửa sau thắng; biến động của hai bên cộng lại; cái đã xóa ở một bên thì xóa hẳn. */
function gop(A, B) {
  const S = { v: 1, cd: (B.cd.u || 0) > (A.cd.u || 0) ? B.cd : A.cd, x: { ...A.x }, t: Math.max(A.t || 0, B.t || 0), goi: A.goi || B.goi };
  for (const i in B.x) S.x[i] = Math.max(S.x[i] || 0, B.x[i]);
  const kq = { them: 0, moi: 0 };
  for (const k of ['p', 'h', 'e']) {
    const m = new Map(A[k].map(o => [o.id, o]));
    for (const o of B[k]) { const c = m.get(o.id); if (!c) { m.set(o.id, o); if (!S.x[o.id]) kq.them++; } else if ((o.u || 0) > (c.u || 0)) { m.set(o.id, o); kq.moi++; } }
    S[k] = [...m.values()].filter(o => !S.x[o.id]);
  }
  S.k = { ...A.k }; for (const k in B.k) if (!S.k[k] || (B.k[k].u || 0) > (S.k[k].u || 0)) S.k[k] = B.k[k];
  S.tay = {}; for (const T of [A.tay, B.tay]) for (const k in T) { S.tay[k] = S.tay[k] || {}; for (const o in T[k]) if (!S.tay[k][o] || T[k][o][1] > S.tay[k][o][1]) S.tay[k][o] = T[k][o]; }
  return { S, kq };
}

/* ───────── Mã hóa: AES-256-GCM, khóa rút từ mật khẩu bằng PBKDF2-SHA256 ───────── */
const VONG = 600000, C = () => goc.crypto.subtle;
const ngauNhien = n => goc.crypto.getRandomValues(new Uint8Array(n));
function b64(u) { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function tuB64(s) { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
async function qua(u, luong) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(luong)).arrayBuffer()); }
const nen = u => qua(u, new CompressionStream('gzip')), giai = u => qua(u, new DecompressionStream('gzip'));
async function khoaTu(mk, muoi, vong) {
  const k = await C().importKey('raw', new TextEncoder().encode(mk.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return C().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: muoi, iterations: vong || VONG }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']);
}
async function dongGoi(khoa, vat) { const iv = ngauNhien(12), ct = await C().encrypt({ name: 'AES-GCM', iv }, khoa, await nen(new TextEncoder().encode(JSON.stringify(vat)))); return { iv, ct: new Uint8Array(ct) }; }
async function moGoi(khoa, g) { return JSON.parse(new TextDecoder().decode(await giai(new Uint8Array(await C().decrypt({ name: 'AES-GCM', iv: g.iv }, khoa, g.ct))))); }
/* Khóa dữ liệu ngẫu nhiên, được bọc bằng mật khẩu: đổi mật khẩu không phải mã hóa lại toàn bộ */
async function taoKhoa(mk) { const dl = await C().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); return { khoa: dl, boc: await bocKhoa(dl, mk) }; }
async function bocKhoa(dl, mk) { const muoi = ngauNhien(16), iv = ngauNhien(12), kk = await khoaTu(mk, muoi); return { muoi: b64(muoi), iv: b64(iv), vong: VONG, k: b64(await C().wrapKey('raw', dl, kk, { name: 'AES-GCM', iv })) }; }
async function moKhoa(boc, mk) { const kk = await khoaTu(mk, tuB64(boc.muoi), boc.vong); return C().unwrapKey('raw', tuB64(boc.k), kk, { name: 'AES-GCM', iv: tuB64(boc.iv) }, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); }
/* Mã kích hoạt: 20 ký tự từ bảng 31 ký tự không gây nhầm (khoảng 99 bit) */
const BANG_MA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function taoMa() { let s = ''; while (s.length < 20) for (const b of ngauNhien(32)) if (b < 248 && s.length < 20) s += BANG_MA[b % 31]; return s.match(/.{4}/g).join('-'); }
const chuanMa = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');

const NK = { khongDau, gon, docNgay, hienNgay, congNgay, congThang, cachNgay, homNay, duTuoi, tuoi, dichKy, kyCua, khoangKy, tenKy, phanLoaiNoiO, tachNha, soSanhSo, soSanhNha,
  DIEN, PV, DAC, DIEM_TV, LOAI, LOI, CD_MAC_DINH, trangTrong, chiMuc, chuHo, tenChuHo, kyDaChot, kyMo, kyDinhChinh, ghi, sua, suaHo, lapBienDong, huyBienDong, demHoDoi, soNguoi,
  trangThaiCuoiKy, dem, baoCao, soLieuBieu, CONG_DON, TAY_DON, KE_THUA, giaTriTay, keThua, datTay, chuTheoKy, chotKy, moKy, TRANG, cotSo, cotChu, boMa, maHoa, docCongThuc,
  kiemTra, loiSoDinhDanh, gop, maMoi, b64, tuB64, qua, khoaTu, dongGoi, moGoi, taoKhoa, bocKhoa, moKhoa, taoMa, chuanMa, ngauNhien, VONG };
if (typeof module !== 'undefined' && module.exports) module.exports = NK; else goc.NK = NK;
})(typeof globalThis !== 'undefined' ? globalThis : this);
