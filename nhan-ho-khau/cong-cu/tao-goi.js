#!/usr/bin/env node
/* Đọc file Excel quản lý nhân khẩu, mã hóa cùng mẫu báo cáo thành nguon/goi-ma-hoa.json.
   Mã kích hoạt chỉ in ra màn hình một lần, KHÔNG ghi vào kho.
   Dùng: node tao-goi.js danh-sach.xlsx mau.json [kỳ đã có số liệu, ví dụ 2026-12] [tệp ghi mã, để ngoài kho] */
const fs = require('fs'), path = require('path'), g = path.join(__dirname, '..', 'nguon');
const N = require(g + '/loi.js'), X = require(g + '/xlsx.js'), H = require(g + '/nhap.js');
(async () => {
  const [, , xlsx, mauTep, ky, noiGhi] = process.argv;
  const tr = await X.docExcel(new Uint8Array(fs.readFileSync(xlsx)));
  if (!H.laFileQuanLy(tr)) throw new Error('Không phải file quản lý nhân khẩu của khu phố');
  const { S } = H.taoMoi(H.docFileQuanLy(tr, N.CD_MAC_DINH).dong, {});
  S.goi = { id: N.maMoi('g'), ky: ky || N.kyCua(N.homNay(), S.cd.ngayChot) };
  const mau = JSON.parse(fs.readFileSync(mauTep, 'utf8')), ma = N.taoMa(), muoi = N.ngauNhien(16), k = await N.khoaTu(N.chuanMa(ma), muoi), d = await N.dongGoi(k, { S, mau });
  fs.writeFileSync(g + '/goi-ma-hoa.json', JSON.stringify({ v: 1, id: S.goi.id, muoi: N.b64(muoi), vong: N.VONG, iv: N.b64(d.iv), ct: N.b64(d.ct) }));
  console.log(`${S.p.length} người, ${S.h.length} hộ, gói ${Math.round(d.ct.length / 1024)} KB`);
  if (noiGhi) { fs.writeFileSync(noiGhi, ma + '\n', { mode: 0o600 }); console.log('Mã kích hoạt đã ghi ra', noiGhi); } else console.log('MÃ KÍCH HOẠT:', ma);
})().catch(e => { console.error(e.message); process.exit(1); });
