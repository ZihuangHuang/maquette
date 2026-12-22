/* sw.js: keeps the installed app working without a connection.
   The app's own files are fetched fresh when there is a connection, so a new version arrives by itself. */
const SHELF = 'maquette-1';
const FILES = ['./', 'index.html', 'style.css', 'words.js', 'logo.js', 'vendor/three-0.170.0.js', 'trace.js', 'paper.js', 'engine.js', 'viewer.js', 'pad.js', 'samples.js', 'studio.js', 'manifest.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

// The typeface is kept from the first visit too. If it cannot be fetched the app still installs, in the device's own typeface.
const TYPE = 'https://fonts.googleapis.com/css2?family=Geologica:wght@300;400;500;600&display=swap';
const type = async c => { const css = await fetch(TYPE, { mode: 'cors', signal: AbortSignal.timeout(8000) }), text = await css.clone().text(); await c.put(TYPE, css); const files = [...new Set(text.match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g) || [])].slice(-2); await Promise.all(files.map(f => fetch(f, { mode: 'cors' }).then(r => r.ok && c.put(f, r)))); };        // the last two cover Latin letters

self.addEventListener('install', e => e.waitUntil(caches.open(SHELF).then(c => Promise.all([c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))), type(c).catch(() => {})])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('maquette-') && k !== SHELF).map(k => caches.delete(k)))).then(() => self.clients.claim())));

let weak = 0;        // until when to go straight to the kept copy
const store = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(SHELF).then(c => c.put(req, copy)).catch(() => {}); } return res; };
self.addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url); if (req.method !== 'GET') return;
  const mine = url.origin === location.origin, big = /\/vendor\//.test(url.pathname) || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || url.hostname === 'cdn.jsdelivr.net';
  if (big) { e.respondWith(caches.match(req, { ignoreVary: true }).then(hit => hit || fetch(req).then(r => store(req, r)))); return; }        // these never change
  if (!mine) return;
  let came = false; const kept = () => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined)), net = fetch(req).then(r => { came = true; return store(req, r); });
  // On a weak connection the kept copy steps in after three seconds instead of leaving a blank screen.
  const slow = new Promise(r => setTimeout(r, Date.now() < weak ? 0 : 3000)).then(kept).then(hit => { if (hit && req.mode === 'navigate' && !came) weak = Date.now() + 15000; return hit || net; });
  e.respondWith(Promise.race([net.catch(() => kept().then(hit => hit || Response.error())), slow]));
});
