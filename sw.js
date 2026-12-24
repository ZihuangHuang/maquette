/* sw.js: lets the installed app open without a connection. The page itself is answered from what is kept and renewed behind it. The
   app's own code is kept by the page (see tools/start.js), so nothing is stored twice. Pictures, the typeface and the PDF reader
   never change under one name: they are kept for good and are fetched once the app has asked for them. */
const SHELF = 'maquette-19', THINGS = 'maquette-things';
const PAGE = ['./', 'manifest.json'], LATER = ['vendor/geologica-latin.woff2', 'icons/maquette-192.png', 'icons/maquette-180.png', 'styles/quiet.jpg', 'styles/court.jpg', 'styles/grove.jpg', 'styles/cast.jpg', 'styles/kiln.jpg', 'styles/noir.jpg', 'icons/maquette-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(SHELF).then(c => c.addAll(PAGE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('maquette-') && k !== SHELF && k !== THINGS).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const put = (name, req, res) => { if (!res || !res.ok || res.status === 206) return res; const copy = res.clone(); caches.open(name).then(c => c.put(req, copy)).catch(() => {}); return res; };
// one after the other, so that nothing the person is waiting for has to share the line
let busy = null; const shelf = async () => { const c = await caches.open(THINGS); for (const f of LATER) if (!await c.match(f)) await fetch(f).then(r => r.ok && c.put(f, r)).catch(() => {}); };
self.addEventListener('message', e => { if (e.data === 'shelf') e.waitUntil(busy ||= shelf().finally(() => { busy = null; })); });

self.addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // `reload` asks for the newest page: the app does that after it has fetched a newer version
    const net = () => fetch('./', { cache: 'no-cache' }).then(r => put(SHELF, './', r)); if (!/\/(index\.html)?$/.test(url.pathname)) return;
    e.respondWith(caches.match('./', { cacheName: SHELF }).then(hit => { if (!hit) return fetch(req); e.waitUntil(net().catch(() => {})); return hit; })); return;
  }
  if (/\/(packs\/|version\.json)/.test(url.pathname)) return;
  // a house the owner put here may be exchanged for a newer one under the same name
  if (/\/houses\//.test(url.pathname)) { e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => put(THINGS, req, r)).catch(() => caches.match(req, { ignoreVary: true, ignoreSearch: true }).then(hit => hit || Response.error()))); return; }
  if (/\/(vendor|styles|icons)\//.test(url.pathname)) { e.respondWith(caches.match(req, { ignoreVary: true, ignoreSearch: true }).then(hit => hit || fetch(req).then(r => put(THINGS, req, r)))); return; }
  e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || Response.error())));
});
