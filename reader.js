/* reader.js: looks for a building in whatever a person brings. A PDF from a drawing program says exactly where each wall is.
   Anything else, from a flat PDF to a screenshot, a sales sheet or a photo of a sketch, is looked at as a picture by sight.js. Gives
   null when no building is in it. */
const Reader = (() => {
  const nap = (ms = 0) => new Promise(r => setTimeout(r, ms)), hand = () => Math.min(screen.width, screen.height) < 820, blank = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w)); c.height = Math.max(8, Math.round(h)); return c; };
  const NOT = /立面|剖面|大样|节点|详图|说明|目录|门窗表|电气|给排水|配筋|elevation|section|detail|schedule|electrical|plumbing|structur|notes|cover|index/i, PLAN = /平面|\bplans?\b|\bfloor\b|\blevel\b|\bstore?y\b/i;
  // undefined means that something newer took over
  const work = (q, tell) => { let out = null; return Works.run('read', q, (what, d) => { if (what === 'say') tell(Array.isArray(d) ? () => Words.t(...d) : d); else if (what === 'plan') out = d; }).then(whole => whole ? out : undefined); };
  // A building has rooms with ways in and light coming in. A logo made of thick strokes has none of that.
  const sure = r => !!(r && (r.exact ? r.rooms > 0 : r.rooms > 1 && (r.score > .62 && r.doors + r.wins > 1 || r.score > .42 && r.named > 1 || r.score > .8 && r.framed || r.score > .86 && r.rooms > 2) || r.rooms === 1 && r.score > .7 && r.doors && r.wins));
  // What the trained look found counts as a plan when something only plans have is there too: a room with a name, distances that add up,
  // or doors that swing alike. A poster or a map has none of those
  const plain = r => !!(r && r.seen && r.rooms > 0 && r.score > .5 && (r.named > 0 || ['told', 'numbers', 'doors'].includes(r.size)));
  // which parts of a reading are guesses, so that the person can be told
  const doubts = r => r.seen ? [r.size === 'walls' || r.size === 'doors' && r.doors < 4 ? 'size' : '', r.score < .8 ? 'walls' : ''].filter(Boolean) : r.exact ? [] : ['walls'];
  // the trained nets come last of all when the app is opened for the first time
  async function arrived(tell) { const t = performance.now(); while (typeof Sight === 'undefined' && self.maquetteVersion) { if (performance.now() - t > 30000) return false; tell('One moment, this part is still arriving…'); await nap(200); } return typeof Sight !== 'undefined'; }
  const canvas = p => { const c = blank(p.width, p.height); c.getContext('2d').putImageData(new ImageData(p.data, p.width, p.height), 0, 0); return { c, k: p.k }; };
  const small = (c, most = hand() ? 1600 : 2600) => { const k = Math.min(1, most / Math.max(c.width, c.height)); if (k === 1) return { c, k }; const o = blank(c.width * k, c.height * k), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return { c: o, k }; };
  const pixels = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);

  // ---------- PDF ----------
  async function pdf(B, tell, show) {
    const N = Math.min(B.count, 60), about = []; for (let n = 1; n <= N; n++) { const s = await B.scale(n), t = await B.title(n); about.push({ n, by: s?.by || 0, t }); if (n === 1) show?.(await B.draw(1, 1500)); await nap(); }
    const votes = new Map(); for (const a of about) if (a.by) votes.set(a.by, (votes.get(a.by) || 0) + 1); const usual = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] || 0, pages = [];
    for (const a of about) { tell(N > 1 ? () => Words.t('Reading page {n} of {m}…', { n: a.n, m: N }) : 'Reading the drawing…'); try { a.g = await B.lines(a.n, a.by || usual || 100); a.k = Cad.plans(a.g).length; if (a.k) pages.push(a.g); } catch (e) { console.warn(e); } await nap(); }
    if (pages.length) { try { const r = await work({ pages }, tell); if (r === undefined) return r; if (sure(r)) return r; } catch (e) { console.warn(e); } }
    // Without layers the pages are looked at. Elevations, sections and lists are left out when their titles say so.
    let list = about.filter(a => PLAN.test(a.t) && !/立面|剖面|elevation|section/i.test(a.t)); if (!list.length) list = about.filter(a => !NOT.test(a.t)); list = list.slice(0, hand() ? 5 : 8); if (!list.length) return null;
    const sheets = [], papers = [], eye = await arrived(tell); for (const a of list) {
      tell(N > 1 ? () => Words.t('Reading page {n} of {m}…', { n: a.n, m: N }) : 'Reading the drawing…'); const g = a.g || { w: 0, text: [] }, by = a.by || usual, wide = by ? g.w * Math.max(1, g.h / g.w) : 0, long = Math.round(Math.min(hand() ? 3000 : list.length > 2 ? 4000 : 5200, Math.max(2600, wide / .0125))), c = await B.draw(a.n, long, undefined, true), m = g.w / c.width || 1;
      sheets.push({ img: pixels(c), mpp: by ? m : null, text: g.text.map(t => ({ s: t.s, a: t.a.map(v => v / m), b: t.b.map(v => v / m), h: t.h / m })), name: a.t }); c.width = c.height = 8; if (eye) { await nap(); continue; } const p = small(await B.draw(a.n, hand() ? 1600 : 2600)); papers.push({ c: p.c, k: p.c.width / sheets[sheets.length - 1].img.width }); await nap();
    }
    const r = await work({ sheets, large: hand() ? 1600 : 2400 }, tell); return r === undefined || r?.not ? r : r && { ...r, papers: r.papers ? r.papers.map(canvas) : papers, sure: r.seen ? plain(r) : sure(r), doubt: doubts(r) };
  }

  // ---------- pictures ----------
  // Lettering in an SVG is taken out before it is looked at, and tells the rooms their names. Nothing in the file may run or load.
  const SVG = 'http://www.w3.org/2000/svg', far = t => /\\|@import|image-set|src\(|url\(\s*(?!["']?\s*(#|data:))/i.test(t), near = t => t.replace(/\/\*[^]*?\*\//g, '').replace(/@import[^;]*(;|$)/gi, '').replace(/@font-face\s*\{[^}]*\}/gi, '').replace(/url\(\s*(?!["']?\s*(#|data:))[^)]*\)/gi, 'none');
  // The copy that is measured stands in the page itself for a moment, where a browser would call up every address in it. So it gets none
  function tame(s) {
    for (const e of [...s.querySelectorAll('*')]) if (e.namespaceURI !== SVG || /^(image|video|audio|canvas|feImage|handler|listener)$/i.test(e.localName)) e.remove(); else if (e.localName === 'style') { const c = near(e.textContent); if (far(c)) e.remove(); else e.textContent = c; }
    for (const e of [s, ...s.querySelectorAll('*')]) for (const a of [...e.attributes]) if (/^on|^xml:base$/i.test(a.name) || /href$/i.test(a.name) && a.value[0] !== '#') e.removeAttribute(a.name); else if (far(a.value)) { const c = near(a.value); if (a.name === 'style' && !far(c)) a.value = c; else e.removeAttribute(a.name); }
    return s;
  }
  function lettered(t) {
    const d = new DOMParser().parseFromString(t, 'image/svg+xml'), s = d.documentElement; if (s.nodeName !== 'svg') return null; d.querySelectorAll('script,foreignObject,iframe,animate,set,animateTransform,animateMotion').forEach(e => e.remove()); d.querySelectorAll('*').forEach(e => { for (const a of [...e.attributes]) if (/^on/i.test(a.name) || /href$/i.test(a.name) && !/^(#|data:image\/)/i.test(a.value)) e.removeAttribute(a.name); });
    const T = [...d.querySelectorAll('text')]; if (!T.length) return { url: null, text: [] }; const w = parseFloat(s.getAttribute('width')) || 1600, h = parseFloat(s.getAttribute('height')) || 1600, box = document.createElement('div'), live = document.importNode(tame(s.cloneNode(true)), true); box.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;visibility:hidden;pointer-events:none;contain:strict`; const root = box.attachShadow({ mode: 'closed' }); root.append(live); document.body.append(box); const text = [];
    try { const o = live.getBoundingClientRect(); for (const e of live.querySelectorAll('text')) { const q = e.getBoundingClientRect(), n = e.textContent.trim().replace(/\s+/g, ' '); if (n && q.width) text.push({ s: n, a: [(q.left - o.left) / o.width, (q.bottom - o.top) / o.height], b: [(q.right - o.left) / o.width, (q.bottom - o.top) / o.height], h: q.height / o.width * .8 }); } } finally { box.remove(); } T.forEach(e => e.remove()); return { url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)), text };
  }
  const drawn = async (url, most) => { const i = new Image(); i.src = url; await i.decode(); const w = i.naturalWidth || 1600, h = i.naturalHeight || 1600, k = /^data:image\/svg/.test(url) ? most / Math.max(w, h) : Math.min(1, most / Math.max(w, h)), c = blank(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return c; };
  // o: { svg: its text, metres: real width if known, photo: true for a picture of paper, any: take whatever is found }
  async function picture(url, tell, o = {}, show) {
    tell('Reading the drawing…'); const most = hand() ? 2600 : 3400, L = o.svg ? lettered(o.svg) : null, shown = await drawn(url, most), c = L?.url ? await drawn(L.url, most) : shown, text = (L?.text || []).map(t => ({ s: t.s, a: [t.a[0] * c.width, t.a[1] * c.height], b: [t.b[0] * c.width, t.b[1] * c.height], h: t.h * c.width })); show?.(shown); await nap(30); const tries = []; let none = false;
    if (await arrived(tell)) { const r = await work({ sheets: [{ img: pixels(c), mpp: o.metres ? o.metres / c.width : null, text, name: '' }], large: hand() ? 1600 : 2400 }, tell); if (r === undefined || r?.not) return r; if (plain(r)) return { ...r, papers: r.papers.map(canvas), sure: true, doubt: doubts(r) }; none = !r; }
    // Where the trained look sees no plan at all, straight lines alone do not make one: a table has them too
    const real = r => sure(r) && (!none || r.doors + r.wins > 1 || r.named > 1);
    // A sheet of paper lying on a table is found and straightened first.
    if (!o.svg) { const s = small(c, 340), q = Paper.find(pixels(s.c)); if (q) { const a = Math.abs(q.reduce((t, p, i) => { const n = q[(i + 1) % 4]; return t + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2; if (a > .15 && a < .955) { const im = pixels(c), z = Paper.size(q, c.width, c.height, Math.min(most, Math.max(c.width, c.height))), f = Paper.flatten(im, q, ...(Array.isArray(z) ? z : [z.w ?? z.width, z.h ?? z.height])), k = blank(f.width, f.height); k.getContext('2d').putImageData(new ImageData(f.data, f.width, f.height), 0, 0); tries.push({ c: k, text: [], flat: true }); } } }
    tries.push({ c, text }); let best = null;
    for (const t of tries) { const r = await work({ sheets: [{ img: pixels(t.c), mpp: o.metres ? o.metres / t.c.width : null, text: t.text, name: '' }], plain: true }, tell); if (r === undefined) return r; if (!r) continue; const p = small(t.flat || !L?.url ? t.c : shown), got = { ...r, papers: [{ c: p.c, k: p.c.width / t.c.width }], sure: real(r), doubt: doubts(r) }; if (got.sure) return got; if (!best || r.score > best.score) best = got; }
    return best && (o.any ? best.rooms > 0 : best.sure) ? best : null;
  }
  // Artwork that is no plan: its shapes become the outline of a house, and its colours the rooms.
  async function art(url, tell, show) { const c = await drawn(url, 1800), s = small(c, 460), p = small(c); show?.(c); const r = await work({ art: pixels(s.c) }, tell); return r && { ...r, papers: [{ c: p.c, k: p.c.width / s.c.width }], sure: true }; }
  return { pdf, picture, art, sure, small };
})();
