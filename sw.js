const CACHE='offshore-alpha-67',ASSETS=['./','index.html','acu-map.js?v=0936','macae-map.js?v=0936','anp-units.js?v=0936','ocean.js?v=0936','core.js?v=0936','render.js?v=0936','vhf.js?v=0936','sound.js?v=0936','game.js?v=0936','manifest.webmanifest','icon.svg','offshore-offline.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('offshore-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});}return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));}
 else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
