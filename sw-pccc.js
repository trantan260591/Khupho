/* Cho phần mềm Hồ sơ PCCC chạy không cần mạng khi mở bằng đường link web.
   Chỉ quản lý trang phuong-an-pccc.html (phạm vi đặt khi đăng ký), không đụng tới các trang khác cùng trang web.
   Có mạng: luôn lấy bản mới nhất từ máy chủ rồi lưu lại; mất mạng: dùng bản đã lưu. */
const C = 'pccc-v1';
const CORE = ['phuong-an-pccc.html', 'pccc.webmanifest', 'pccc-icon-180.png', 'pccc-icon-192.png', 'pccc-icon-512.png', 'pccc-icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pccc-') && k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true })
      .then(m => m || (r.mode === 'navigate' ? caches.match('phuong-an-pccc.html') : Response.error())))
  );
});
