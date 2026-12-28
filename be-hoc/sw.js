/* Bé tập nói tiếng Anh: giữ sẵn ứng dụng trên máy để mất mạng vẫn học được.
   Mở là lấy bản đã lưu ngay, rồi tải bản mới ở phía sau để dùng cho lần mở sau.
   Chỉ quản lý thư mục này và kho có tên bắt đầu bằng "behoc-", không đụng tới phần mềm khác trên cùng trang web. */
const KHO = 'behoc-v2';
const TEP = ['./', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const lay = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r; });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(KHO).then(k => Promise.all(TEP.map(t => lay(t).then(r => k.put(t, r))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ds => Promise.all(ds.filter(d => d.startsWith('behoc-') && d !== KHO).map(d => caches.delete(d))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), goc = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== goc.origin || !u.pathname.startsWith(goc.pathname)) return;
  const ten = u.pathname.slice(goc.pathname.length), khoa = !ten || ten === 'index.html' ? './' : ten;
  if (!TEP.includes(khoa)) return;
  const moi = lay(khoa).then(async r => { await (await caches.open(KHO)).put(khoa, r.clone()); return r; });
  e.waitUntil(moi.catch(() => {}));
  e.respondWith(caches.open(KHO).then(k => k.match(khoa)).then(r => r || moi));
});
