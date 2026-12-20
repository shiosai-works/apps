const V="weather-v3";
const SHELL=["./","index.html","app.js","icons.js","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    // app files: network first (always revalidate, so files from different releases never mix), cache as fallback
    e.respondWith(fetch(r.url,{cache:"no-cache"}).then(res=>{ if(res.ok){ const c=res.clone(); caches.open(V).then(x=>x.put(r,c)); } return res; }).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match("index.html"))));
    return;
  }
  if(u.hostname==="www.jma.go.jp"){
    // weather data: always try fresh, fall back to the last copy when offline
    e.respondWith(fetch(r).then(res=>{ if(res.ok){ const c=res.clone(); caches.open(V+"-data").then(x=>x.put(r.url,c)); } return res; }).catch(()=>caches.open(V+"-data").then(x=>x.match(r.url)).then(m=>m||Response.error())));
    return;
  }
  if(u.hostname.endsWith("fonts.googleapis.com")||u.hostname.endsWith("fonts.gstatic.com")){
    e.respondWith(caches.open(V+"-fonts").then(async x=>{ const m=await x.match(r); const f=fetch(r).then(res=>{ if(res.ok||res.type==="opaque") x.put(r,res.clone()); return res; }).catch(()=>m); return m||f; }));
  }
});
