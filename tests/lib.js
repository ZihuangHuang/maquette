/* lib.js: runs the app's own files in plain Node, without a page. load(folder) gives what the tests need from them; load(folder, files)
   loads only those */
const vm = require('vm'), fs = require('fs'), path = require('path');
const FILES = ['words.js', 'trace.js', 'cad.js', 'fit.js', 'scan.js', 'form.js', 'styles.js', 'mine.js', 'ids.js', 'hang.js', 'scene.js', 'house.js', 'front.js', 'joiner.js', 'rooms.js', 'sets.js', 'garden.js', 'dress.js', 'mend.js', 'edit.js', 'art.js', 'homes.js', 'works.js', 'sun.js', 'swap.js', 'walk.js', 'versus.js', 'choice.js', 'begin.js', 'keep.js'];
module.exports = (root, only = null) => {
  // a page that is not there: whatever is asked of it answers with something harmless
  const none = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : t[k] ??= none(), set: (t, k, v) => { t[k] = v; return true; }, apply: () => none(), construct: () => none() });
  const kept = {}, G = { console, performance, structuredClone, btoa, atob, TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, URL, MessageChannel, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame: () => 0, innerWidth: 1200, innerHeight: 800, navigator: { languages: ['en'], language: 'en', userAgent: 'node' }, location: { search: '' }, localStorage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } }, document: none(), addEventListener() {}, matchMedia: () => ({ matches: false }), ResizeObserver: class { observe() {} } };
  const c = vm.createContext(G); c.self = c; c.Viewer = { el: () => none(), tongue: () => none() }; c.Studio = { pieces: [] }; c.App = {}; c.Home = { state: null, house: null, KEY: 'maquette.house', roomName: r => 'room ' + r.i }; c.Place = { Stage: class { } }; c.Care = { level: 0, wechat: () => false, apple: () => false };
  const run = (f, t) => vm.runInContext((t ?? fs.readFileSync(path.join(root, f), 'utf8')).replace(/^(?:const|let) ([A-Z]\w*) =/gm, 'var $1 ='), c, { filename: f });
  run('vendor/three-core.js'); for (const f of FILES) if ((!only || only.includes(f)) && fs.existsSync(path.join(root, f))) run(f); c.kept = kept;
  // a house as the app builds it, without the land round it and without its light
  c.Scene.raise = () => ({ solid: null }); c.Form.pack = () => ({});
  const lay = c.Garden.lay; // the garden takes half of the time: only where something in it is looked for
  c.raise = async (D, style, mine = null, fine = .35, garden = true) => { let H = null; c.Garden.lay = garden ? lay : h => { h.garden = { plot: null }; }; await c.Works.run('raise', { D: structuredClone(D), style, fine, texel: .2, mine: structuredClone(mine), lean: false, place: 'meadow', trees: false }, (what, q) => { if (what === 'house') { H = q.H; c.Works.stop(); } }); return H; };
  return c;
};
