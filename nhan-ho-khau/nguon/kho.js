/* Kho dữ liệu trên máy: IndexedDB, mọi thứ cất vào đều đã mã hóa. */
(function (goc) {
'use strict';
const N = goc.NK, TEN = 'nhan-ho-khau';
let db = null, khoa = null, hen = null, dangGhi = null, layS = null, bao = () => {};
const mo = () => db ? Promise.resolve(db) : new Promise((ok, loi) => {
  const r = indexedDB.open(TEN, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('k');
  r.onsuccess = () => ok(db = r.result); r.onerror = () => loi(r.error);
});
const viec = async (kieu, f) => { const d = await mo(); return new Promise((ok, loi) => { const t = d.transaction('k', kieu), r = f(t.objectStore('k')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => loi(t.error); }); };
const doc = k => viec('readonly', s => s.get(k)), cat = (k, v) => viec('readwrite', s => s.put(v, k)), xoa = k => viec('readwrite', s => s.delete(k)), dsKhoa = () => viec('readonly', s => s.getAllKeys());

const KHO = {
  coDuLieu: async () => !!(await doc('boc')),
  /* Tạo mới trên máy này với mật khẩu mk */
  async khoiTao(mk, S, mau) {
    const t = await N.taoKhoa(mk); khoa = t.khoa;
    const dl = await N.dongGoi(khoa, S), m = await N.dongGoi(khoa, mau), d = await mo();
    await new Promise((ok, loi) => { const g = d.transaction('k', 'readwrite'), s = g.objectStore('k'); s.clear(); s.put(t.boc, 'boc'); s.put(dl, 'dl'); s.put(m, 'mau'); s.put({ tao: Date.now() }, 'tt'); g.oncomplete = ok; g.onerror = g.onabort = () => loi(g.error); });
  },
  async mo(mk) {
    const boc = await doc('boc'); let k;
    try { k = await N.moKhoa(boc, mk); } catch (e) { throw new Error('Mật khẩu không đúng'); }
    khoa = k; const dl = await doc('dl'), mau = await N.moGoi(khoa, await doc('mau'));
    let S; try { S = await N.moGoi(khoa, dl); } catch (e) { for (const b of (await KHO.banTuDong()).reverse()) { try { S = await N.moGoi(khoa, await doc(b)); break; } catch (_) { /* thử bản cũ hơn */ } } if (!S) throw new Error('Dữ liệu trên máy bị hỏng. Hãy khôi phục từ file sao lưu'); }
    return { S, mau };
  },
  dongKhoa() { khoa = null; },
  theo(f, g) { layS = f; bao = g; },
  /* Ghi có chờ gộp: nhiều thay đổi sát nhau chỉ ghi một lần */
  luu(ngay) { clearTimeout(hen); hen = setTimeout(() => KHO.ghiNgay(), ngay ? 0 : 350); },
  async ghiNgay() {
    clearTimeout(hen); hen = null; if (!khoa || !layS) return; const S = layS(); if (!S) return;
    while (dangGhi) await dangGhi.catch(() => {});
    const k = khoa;
    dangGhi = (async () => {
      const g = await N.dongGoi(k, S), hn = 'ban:' + N.homNay();
      if (!(await doc(hn))) { const cu = await doc('dl'); if (cu) await cat(hn, cu); const ds = await KHO.banTuDong(); for (const b of ds.slice(0, -5)) await xoa(b); }
      await cat('dl', g);
    })();
    try { await dangGhi; } catch (e) { bao(e); } finally { dangGhi = null; }
  },
  conCho: () => !!hen || !!dangGhi,
  banTuDong: async () => (await dsKhoa()).filter(k => String(k).startsWith('ban:')).sort(),
  docBan: async k => N.moGoi(khoa, await doc(k)),
  doiMatKhau: async mk => cat('boc', await N.bocKhoa(khoa, mk)),
  thu: async mk => { try { await N.moKhoa(await doc('boc'), mk); return true; } catch (e) { return false; } },
  tt: async () => (await doc('tt')) || {}, datTt: async v => cat('tt', { ...(await KHO.tt()), ...v }),
  /* File sao lưu: khóa dữ liệu vẫn được bọc bằng mật khẩu của máy này */
  async saoLuu(S, mau) { const boc = await doc('boc'), g = await N.dongGoi(khoa, { S, mau }); return JSON.stringify({ loai: 'nhan-ho-khau', v: 1, ngay: new Date().toISOString(), boc, iv: N.b64(g.iv), ct: N.b64(g.ct) }); },
  async moSaoLuu(chu, mk) {
    let j; try { j = JSON.parse(chu); } catch (e) { throw new Error('File này không phải file sao lưu của phần mềm'); }
    if (j.loai !== 'nhan-ho-khau') throw new Error('File này không phải file sao lưu của phần mềm');
    let k; try { k = await N.moKhoa(j.boc, mk); } catch (e) { throw new Error('Mật khẩu của file sao lưu không đúng (là mật khẩu của máy đã tạo ra file)'); }
    return N.moGoi(k, { iv: N.tuB64(j.iv), ct: N.tuB64(j.ct) });
  },
  async moGoiNhung(goi, ma) {
    const k = await N.khoaTu(N.chuanMa(ma), N.tuB64(goi.muoi), goi.vong);
    try { return await N.moGoi(k, { iv: N.tuB64(goi.iv), ct: N.tuB64(goi.ct) }); } catch (e) { throw new Error('Mã kích hoạt không đúng. Kiểm tra lại từng ký tự'); }
  },
  async xoaHet() { khoa = null; clearTimeout(hen); hen = null; if (db) { db.close(); db = null; } await new Promise((ok, loi) => { const r = indexedDB.deleteDatabase(TEN); r.onsuccess = ok; r.onerror = () => loi(r.error); r.onblocked = ok; }); },
};
goc.KHO = KHO;
})(globalThis);
