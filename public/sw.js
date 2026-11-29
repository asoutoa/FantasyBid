const CACHE='fantasybid-offline-v1';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.add('/offline')));self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('fetch',event=>{const req=event.request;if(req.mode!=='navigate'||new URL(req.url).origin!==self.location.origin)return;event.respondWith(fetch(req).catch(async()=>{const cache=await caches.open(CACHE);return await cache.match('/offline')||Response.error()}))});
