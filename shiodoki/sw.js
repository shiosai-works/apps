const V = 'shiodoki-v1';
const SHELL = ['./', 'index.html', 'app.js', 'wiki.js', 'month.js', 'places.json', 'map.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const put = (name, req, res) => { const c = res.clone(); caches.open(name).then((x) => x.put(req, c)); return res; };
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// 同じドメインの別アプリのキャッシュには触らない
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('shiodoki-') && !k.startsWith(V)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then((res) => (res.ok ? put(V, r, res) : res)).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
  } else if (u.hostname === 'www.jma.go.jp' || u.hostname === 'api.open-meteo.com') {
    // 予報は毎回取りに行き、取れないときだけ前回の値を使う
    const old = () => caches.open(V + '-data').then((x) => x.match(r.url));
    e.respondWith(fetch(r).then((res) => (res.ok ? put(V + '-data', r.url, res) : old().then((m) => m || res))).catch(() => old().then((m) => m || Response.error())));
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(V + '-fonts').then(async (x) => { const m = await x.match(r); const f = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') x.put(r, res.clone()); return res; }); if (m) { f.catch(() => {}); return m; } return f; }));
  }
});
