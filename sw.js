// Network only; offline page fallback. No private data is cached.
self.addEventListener('install',e=>e.waitUntil(caches.open('v1').then(c=>c.add('/offline.html'))))
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')))})
