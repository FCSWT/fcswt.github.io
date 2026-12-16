/* FC 수원호랑이 앱 — 화면 파일을 폰에 저장해 두고 바로 열기 (데이터는 항상 서버에서) */
const CACHE = 'fc-swt-v27';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // 서버 요청(POST)은 건드리지 않음
  const url = new URL(req.url);
  if (url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  // 화면 파일·글꼴: 저장본을 바로 주고, 뒤에서 새 버전을 받아 다음 실행에 반영
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: url.origin === location.origin }).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
// 앱 알림: 서버(Firebase)에서 온 알림을 폰에 띄우고, 누르면 해당 화면 열기
self.addEventListener('push', e => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || j.notification || j; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'FC 수원호랑이';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, renotify: !!d.tag,
    data: { link: d.link || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.link) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) { return c.focus().then(w => (w || c).navigate ? (w || c).navigate(url) : 0); } }
    return clients.openWindow(url);
  }));
});
