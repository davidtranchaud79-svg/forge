const CACHE='forge-ultra-v2-4';
const ASSETS=['index.html','styles.css','app.js','zipper.js','manifest.json','service-worker.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(ASSETS.some(a=>u.pathname.endsWith(a)))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
