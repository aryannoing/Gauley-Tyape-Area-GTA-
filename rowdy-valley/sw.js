// lets the web version open without internet. Only the small starter page is kept here; the game itself is in the browser database.
const C = 'rowdy-valley-1', H = new URL('./', self.location).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add(new Request(H, { cache: 'reload' })))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.mode != 'navigate') return; e.respondWith((async () => { const c = await caches.open(C); const net = fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) c.put(H, r.clone()); return r; }); const old = await c.match(H); if (!old) return net; net.catch(() => { }); return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 3000))]); })()); });
