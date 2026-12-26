/* Dữ liệu bịa để kiểm thử: tên, số định danh, địa chỉ đều do máy sinh ra */
const H = require('../nguon/nhap.js');
module.exports = hatDau => {
let hat = hatDau; const nn = n => { hat = (hat * 1103515245 + 12345) & 0x7fffffff; return Math.floor(hat / 65536) % n; }, lay = a => a[nn(a.length)];
const HO = ['NGUYỄN', 'TRẦN', 'LÊ', 'PHẠM', 'VÕ'], DEM = ['VĂN', 'THỊ', 'NGỌC', 'MINH'], TEN = ['AN', 'BÌNH', 'CHI', 'DŨNG', 'HOA', 'LAN', 'NAM', 'SƠN'];
const ns = () => `${1940 + nn(86)}-${String(1 + nn(12)).padStart(2, '0')}-${String(1 + nn(28)).padStart(2, '0')}`;
function bia(n) {
  const d = []; let i = 0;
  const ng = (dien, them) => { const gt = lay(['Nam', 'Nữ']), b = ns(), y = +b.slice(0, 4); i++; return { dien, tt: 'o', ten: `${lay(HO)} ${lay(DEM)} ${lay(TEN)}`, ns: b, gt, cc: '079' + (Math.floor((y - 1900) / 100) * 2 + (gt === 'Nữ' ? 1 : 0)) + String(y).slice(2) + String(i).padStart(6, '0'), ...them }; };
  for (let k = 0; k < n; k++) { const dc = `${1 + nn(400)}/${1 + nn(40)} ${lay(['Đường Bịa Một', 'Đường Bịa Hai'])}, Khu phố 10`, m = 1 + nn(6); for (let j = 0; j < m; j++) d.push(ng('TT', { so: 'HS' + k, dc, qh: j ? 'Con' : 'Chủ hộ', vang: nn(4) ? '' : lay(['NT', 'NX', 'TX']) })); }
  for (let k = 0; k < n / 4; k++) { const c = ng('TAM', { dc: `${k + 1} Đường Bịa Ba, Khu phố 10`, qh: 'Chủ hộ', nguon: lay(['NT', 'NX', 'TX']), tu: '2026-01-01', han: '2027-01-01', noTT: 'x' }); c.chu = c.ten; d.push(c); }
  for (let k = 0; k < n / 8; k++) d.push(ng('CDK', { dc: `${k + 1} Đường Bịa Bốn, Khu phố 10`, tu: '2026-01-01' }));
  return H.taoMoi(d, {}).S;
}
return { nn, lay, ns, bia };
};
