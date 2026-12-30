const V = 'keisan-v1';
const SHELL = ['./', 'index.html', 'koe.html', 'suuji.js', 'font-500.woff2', 'font-800.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// 同じドメインの別アプリのキャッシュには触らない
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('keisan-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// つながるときは最新、つながらないときは保存した分を使う
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r.url, { cache: 'no-cache' }).then((res) => { if (res.ok) { const c = res.clone(); caches.open(V).then((x) => x.put(r, c)); } return res; }).catch(() => caches.open(V).then((x) => x.match(r, { ignoreSearch: true })).then((m) => m || Response.error())));
});
