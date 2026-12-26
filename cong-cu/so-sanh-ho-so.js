#!/usr/bin/env node
/* So sánh nội dung hồ sơ của 8 cơ sở giả khác ngành, khác quy mô (dữ liệu giả, không phải cơ sở thật).
   Dùng khi sửa phần mềm: chạy trước và sau khi sửa vào hai thư mục, rồi so từng tệp <cơ sở>.json
   để chắc chỉ những đoạn cố ý sửa là thay đổi. _chung.txt: các đoạn in y hệt ở mọi hồ sơ.
   Cách chạy: node cong-cu/so-sanh-ho-so.js <thư mục kết quả>   (HTML=<tệp phần mềm khác> nếu cần) */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || path.join(require('os').tmpdir(), 'so-sanh-ho-so');
fs.mkdirSync(OUT, { recursive: true });
const V = [
  { k: 'tapHoa1T_hem', ten: 'Tạp hóa Hẻm', loaiHinh: 'Cửa hàng tạp hóa', rong: '4', dai: '10', soTang: '1', duong: 'hẻm 12 Lê Lợi', rongDuong: '3', xeVao: 'khong', cuaSau: 'khong', cnO: true, soNguoiLV: '2', soNguoiDem: '3', bep: 'gas', banTho: true },
  { k: 'nhaHang3T', ten: 'Nhà hàng Lớn', loaiHinh: 'Nhà hàng, quán ăn', rong: '6', dai: '20', soTang: '3', duong: 'Trần Hưng Đạo', rongDuong: '12', cuaSau: 'co', cuaSauMoTa: 'cửa sau thông ra hẻm phía sau', cnO: true, soNguoiLV: '8', soNguoiDem: '2', bep: 'gas', truNuoc: 'co', truNuocKc: '50' },
  { k: 'caPhe2T_khongO', ten: 'Cà phê Gió', loaiHinh: 'Quán cà phê, giải khát', rong: '8', dai: '15', soTang: '2', duong: 'Nguyễn Huệ', rongDuong: '10', cuaSau: 'khong', cnO: false, soNguoiLV: '5' },
  { k: 'suaXe1T', ten: 'Sửa xe Tâm', loaiHinh: 'Sửa chữa xe máy', rong: '5', dai: '15', soTang: '1', duong: 'Lê Văn Sỹ', rongDuong: '6', cnO: false, soNguoiLV: '3', cnXe: true },
  { k: 'kho1T_lon', ten: 'Kho Hàng Phát', loaiHinh: 'Kho hàng', rong: '10', dai: '30', soTang: '1', duong: 'Quốc lộ 1A', rongDuong: '20', cnO: false, soNguoiLV: '6' },
  { k: 'vanPhong4T', ten: 'Công ty Sao', loaiHinh: 'Văn phòng công ty', rong: '5', dai: '20', soTang: '4', duong: 'Điện Biên Phủ', rongDuong: '15', cnO: false, soNguoiLV: '25' },
  { k: 'spa3T', ten: 'Spa Hoa', loaiHinh: 'Spa, cắt tóc, làm đẹp', rong: '4', dai: '16', soTang: '3', duong: 'Hai Bà Trưng', rongDuong: '5', cnO: true, soNguoiLV: '4', soNguoiDem: '2' },
  { k: 'nhaTro3T', ten: 'Nhà trọ Bình An', loaiHinh: 'Nhà trọ, nhà nghỉ', rong: '5', dai: '20', soTang: '3', duong: 'hẻm 45 Phan Văn Trị', rongDuong: '4', cnO: true, soNguoiLV: '1', soNguoiDem: '20', cnXe: true, xeDien: true },
];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + (process.env.HTML || path.resolve(__dirname, '..', 'phuong-an-pccc.html'))); await p.waitForTimeout(1200);
  const res = await p.evaluate((V) => {
    const out = {};
    for (const v of V) {
      const x = Object.assign(PHIEU.blank(), { diaChi: '1 ' + v.duong, phuongXa: 'Phường Mẫu', chuCoSo: 'Nguyễn Văn A', sdt: '0900000000', huong: 'Nam', cnKd: true }, v);
      delete x.k;
      const c = upgrade(PHIEU.toCS(x)); apNganh(c); c.obj = defObj(c); c.objV = 2;
      ALL.push(c); cur = c;
      const div = document.createElement('div');
      div.innerHTML = buildHS(c) + buildPA(c);
      const ps = [...div.querySelectorAll('p,li,td')].filter(e => !e.querySelector('p,td,table')).map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(t => t.length > 0);
      out[v.k] = { ps, cs: { hh: c.hangHoa, cn: c.cn, th: c.th, cnch: c.cnch, cauThang: c.cauThang, luuY: c.luuY } };
    }
    return out;
  }, V);
  for (const k in res) fs.writeFileSync(`${OUT}/${k}.json`, JSON.stringify(res[k], null, 1));
  // đoạn có ở MỌI hồ sơ, giống y hệt
  const keys = Object.keys(res), cnt = new Map();
  for (const k of keys) for (const t of new Set(res[k].ps)) cnt.set(t, (cnt.get(t) || 0) + 1);
  const chung = [...cnt].filter(([t, n]) => n === keys.length && t.length >= 50).map(([t]) => t);
  fs.writeFileSync(`${OUT}/_chung.txt`, chung.join('\n\n'));
  console.log('so ho so', keys.length, '| doan giong het o moi ho so (>=50 ky tu):', chung.length, '| loi trang:', errs.length ? errs.join(' ; ') : 'khong');
  await b.close();
})();
