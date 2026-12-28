/* Cho ứng dụng Bé tập nói tiếng Anh chạy không cần mạng khi mở bằng đường link web.
   Chỉ quản lý trang be-hoc-tieng-anh.html (phạm vi đặt khi đăng ký), không đụng tới phần mềm Hồ sơ PCCC.
   Có mạng: lấy bản mới nhất rồi lưu lại; mất mạng: dùng bản đã lưu. */
const C = 'behoc-v1';
const CORE = ['be-hoc-tieng-anh.html', 'be-hoc.webmanifest', 'be-hoc-icon-180.png', 'be-hoc-icon-192.png', 'be-hoc-icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('behoc-') && k !== C).map(k => caches.delete(k))))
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
      .then(m => m || (r.mode === 'navigate' ? caches.match('be-hoc-tieng-anh.html') : Response.error())))
  );
});
