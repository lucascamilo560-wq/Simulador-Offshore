const CACHE='offshore-alpha-37',ASSETS=['./','index.html','acu-map.js?v=097','macae-map.js?v=097','anp-units.js?v=097','core.js?v=097','render.js?v=097','game.js?v=097','manifest.webmanifest','icon.svg','offshore-offline.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('offshore-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});}return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));}
 else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
