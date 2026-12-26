/* Giữ phần mềm nhân hộ khẩu dùng được khi mất mạng. Chỉ quản lý thư mục này. */
const BAN = 'd15e49dec71a';
const KHO = 'nhan-ho-khau-' + BAN, TEP = ['./', 'ung-dung.webmanifest', 'bieu-tuong.svg', 'bieu-tuong-180.png', 'bieu-tuong-192.png', 'bieu-tuong-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(KHO).then(c => c.addAll(TEP.map(t => new Request(t, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nhan-ho-khau-') && x !== KHO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const trang = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(KHO), k = trang ? './' : e.request;
    try { const r = await fetch(e.request, trang ? { cache: 'no-cache' } : {}); if (r.ok) c.put(k, r.clone()); return r; } catch (x) { return (await c.match(k)) || Response.error(); }
  })());
});
