/* sw.js: keeps the installed app working without a connection.
   The app's own files are fetched fresh when there is a connection, so a new version arrives by itself. */
const SHELF = 'maquette-14';
const FILES = ['./', 'index.html', 'style.css', 'home.css', 'compat.js', 'words.js', 'care.js', 'logo.js', 'vendor/geologica-latin.woff2', 'vendor/three-0.170.0.js', 'trace.js', 'paper.js', 'engine.js', 'viewer.js', 'pad.js', 'cad.js', 'fit.js', 'scan.js', 'plans.js', 'form.js', 'styles.js', 'mine.js', 'skin.js', 'house.js', 'front.js', 'rooms.js', 'garden.js', 'dress.js', 'mend.js', 'edit.js', 'art.js', 'works.js', 'rays.js', 'dawn.js', 'place.js', 'turf.js', 'walk.js', 'swap.js', 'versus.js', 'roam.js', 'home.js', 'reader.js', 'samples.js', 'homes.js', 'studio.js', 'app.js', 'manifest.json',
  'styles/quiet.jpg', 'styles/court.jpg', 'styles/grove.jpg', 'styles/cast.jpg', 'styles/kiln.jpg', 'styles/noir.jpg', 'styles/garden.jpg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(SHELF).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('maquette-') && k !== SHELF).map(k => caches.delete(k)))).then(() => self.clients.claim())));

let weak = 0;        // until when to go straight to the kept copy
const store = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(SHELF).then(c => c.put(req, copy)).catch(() => {}); } return res; };
self.addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url); if (req.method !== 'GET') return;
  const mine = url.origin === location.origin, big = /\/vendor\//.test(url.pathname);
  if (big) { e.respondWith(caches.match(req, { ignoreVary: true }).then(hit => hit || fetch(req).then(r => store(req, r)))); return; }        // these never change
  if (!mine) return;
  let came = false; const kept = () => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined)), net = fetch(req).then(r => { came = true; return store(req, r); });
  // On a weak connection the kept copy steps in after three seconds instead of leaving a blank screen.
  const slow = new Promise(r => setTimeout(r, Date.now() < weak ? 0 : 3000)).then(kept).then(hit => { if (hit && req.mode === 'navigate' && !came) weak = Date.now() + 15000; return hit || net; });
  e.respondWith(Promise.race([net.catch(() => kept().then(hit => hit || Response.error())), slow]));
});
