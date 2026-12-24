/* studio.js: the maker's side. State is one plain object, so undo, saving and customer pages all use the same thing. */
{
  const { el, BASE, PLAN, model, tint, raster } = Viewer, tr = Words.t, $ = id => document.getElementById(id), KEY = 'maquette.piece.v1', hot = self.claude?.hot;
  let S, art, src, stage, hd, ch, tab = 'design', past = [], next = [], lastTag = '', lastAt = 0, geo = '', cost = 0, timer = 0, note = '', busy = '', fault = '', asking = false, preview = false, chipPics, tries = null, sheet = null, drawing = false, id = null, stale = false, pieces = [], before = null, inkAt = 0, inkT = 0, inkCost = 60;
  const fresh = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), SHEET = { title: 'My drawing', build: 'stack', finish: 'card', colours: 10, detail: .5, smooth: .17, thick: .34, lens: .1, soft: .34, backdrop: '#f4b9a2', view: [.34, .92], sun: { az: -2.15, alt: .82 } };
  const svgUrl = t => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t), flats = {}; for (const q of Samples.list) flats[q.id] = svgUrl(q.draw());
  // names a camera, a phone or a chat gives by itself say nothing about the house
  const auto = n => { const s = n.replace(/\.[a-z0-9]+$/i, '').trim(); return /^_?(?:img|mvimg|pxl|dsc[fn]?|p(?=\d)|image|photo|picture|pic|scan|scanned document|document|capture|download|unnamed|untitled|file|te?mp|mmexport|wx ?camera|wechat ?image|weixin ?image|fullsizerender|camscanner|qq(?:图片)?|screen ?shots?|截屏|截图|截圖|屏幕截图|屏幕快照|螢幕截圖|微信(?:图片|截图|圖片)?|图片|照片|扫描件?|相机|拍照|未命名)?(?:[\s_\-().:~年月日时分秒\d]|上午|下午|at|am|pm|wa(?=\d)|copy|副本|拷贝)*$/i.test(s) || /^[0-9a-f]{8}-?(?:[0-9a-f]{4}-?){3}[0-9a-f]{12}/i.test(s) || /^[0-9a-f]{20,}/i.test(s); };
  const pretty = n => n.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').replace(/^\w/, c => c.toUpperCase()).slice(0, 60) || tr('Untitled');
  // A message is kept as its English key, or as a function where it holds a number, so it can be said again in the other language.
  const read = k => typeof k === 'function' ? k() : tr(k), say = (t, t2 = '') => { note = t; busy = t2; const m = $('msg'); if (m) m.textContent = read(t); const b = $('busy'); b.hidden = !t2; b.textContent = read(t2); };
  // Names the app gave follow the language. Names a person typed stay as they are.
  const named = (title = '', k) => { const q = k && Samples.list.find(s => s.id === k), m = /^(.*?)( \d+)?$/s.exec(title); if (q) return Words.both(q.title).includes(title) ? tr(q.title) : title; for (const d of ['My drawing', 'Untitled', 'Pasted design']) if (Words.both(d).includes(m[1])) return tr(d) + (m[2] || ''); return title; }, renamed = s => s && { ...s, title: named(s.title, s.sample) };

  // ---------- state ----------
  const readKey = s => [s.colours, s.detail, s.smooth, s.inks].join(), geoKey = s => JSON.stringify([s.build, readKey(s), (s.build === 'plan' ? s.plan : s.art).map(l => [l.id, l.t, !!l.hide]), s.thick, s.puff, s.ink, s.thin, !!s.hollow, s.metres, s.wallH, s.pins, s.pinH, s.pinBy]);
  const gap = (a, b) => { const x = Trace.labOf(a), y = Trace.labOf(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  function layersFrom(r, old = [], order) {
    let ids = r.order.slice(); if (order) { const pick = []; for (const h of order) { const k = ids.filter(k => !pick.includes(k)).sort((a, b) => gap(r.hexes[a], h) - gap(r.hexes[b], h))[0]; if (k !== undefined && gap(r.hexes[k], h) < .09) pick.push(k); } ids = [...pick, ...ids.filter(k => !pick.includes(k))]; }
    return ids.map(k => { const o = old.filter(l => l.was && gap(l.was, r.hexes[k]) < .05).sort((a, b) => gap(a.was, r.hexes[k]) - gap(b.was, r.hexes[k]))[0], l = { id: k, was: r.hexes[k], hex: r.hexes[k], t: 1 }; return o ? { ...l, t: o.t, finish: o.finish, hide: o.hide, hex: o.hex === o.was ? l.hex : o.hex } : l; });
  }
  function grounds(list) {
    const out = [], add = h => { if (h && out.every(o => gap(o, h) > .035)) out.push(h); }, cs = list.map(l => Trace.labOf(l.hex)).map(c => ({ c, k: Math.hypot(c[1], c[2]) })).sort((a, b) => b.k - a.k);
    for (const { c, k } of cs.slice(0, 4)) if (k > .03) { const m = Math.min(1, .075 / k); add(Trace.fromLab(.83, c[1] * m, c[2] * m)); } const f = cs[0]; if (f && f.k > .03) { const m = Math.min(1, .07 / f.k); add(Trace.fromLab(.36, f.c[1] * m, f.c[2] * m)); } ['#b9c3bd', '#dedbd9', '#8d9aa8', '#2d2b31'].forEach(add); return out.slice(0, 7);
  }
  function edit(patch, tag = '') { const now = performance.now(); if (!tag || tag !== lastTag || now - lastAt > 900) { past.push(S); if (past.length > 80) past.shift(); next = []; } lastTag = tag; lastAt = now; S = { ...S, ...patch }; apply(); }
  function step(from, to) { if (!from.length) return; to.push(S); S = from.pop(); lastTag = ''; apply(); draw(); }
  const layers = () => S.build === 'plan' ? S.plan : S.art, setLayers = (l, tag) => edit(S.build === 'plan' ? { plan: l } : { art: l }, tag);

  function apply() {
    tint(S); $('undo').disabled = !past.length; $('redo').disabled = !next.length; Viewer.head($('name'), S.title || tr('Untitled')); $('cap').textContent = S.caption; $('cap').hidden = !S.caption; keep(); if (!stage) return;
    clearTimeout(timer); if (geoKey(S) !== geo) { if (cost > 250) say(note, 'Cutting pieces…'); timer = setTimeout(rebuild, cost > 90 ? 110 : 0); } else { stage.s = model(S); stage.layers = stage.s.layers; stage.dress(); hd.sync(); }
  }
  function rebuild() {
    const t = performance.now(), kind = stage.s?.build, r = src.reading(S); if (S.art.length === 0 || S.read !== readKey(S)) S = { ...S, art: layersFrom(r, S.art, S.order), read: readKey(S), order: null };
    geo = geoKey(S); const wasIn = stage.inside; if (wasIn && S.build !== 'plan') stage.leave(true); stage.build(model(S), src); cost = performance.now() - t; tint(S); say(note, ''); hd.sync(); hd.card(null); if (kind && kind !== S.build) { hd.reset(); stage.lift = 0; stage.liftTo = 1; stage.intro = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { t: 0, d: 1.5, from: 0 }; stage.swing(...S.view, 1.4, 1); hd.sync(); } list(); keep();
  }
  const held = () => ({ S: tries || S, id, sheet: drawing && pad.mode === 'draw' ? pad.data : sheet, art: S?.sample || sheet ? null : art?.url, drawing: drawing && pad.mode === 'draw' });
  function keep() { stale = true; try { localStorage.setItem(KEY, JSON.stringify(held())); } catch { try { localStorage.removeItem(KEY); } catch {} } }

  // ---------- bringing a design in ----------
  async function load(url, s, keepArt, page = null) {
    say('', 'Reading the design…'); await new Promise(r => setTimeout(r, 30)); let got; if (page) { await pad.open(page); got = copy(pad.picture(1000)); } else got = await raster(url); sheet = page; art = { url: keepArt ? url : got.canvas.toDataURL('image/png'), canvas: got.canvas }; src = Engine.source(got.img); S = s; geo = ''; past = []; next = []; stage.leave(true);
    const r = src.reading(S); if (S.auto) { const sure = S.auto === 'plan'; S.auto = null; S.build = sure ? 'plan' : Trace.guess(r); S.art = layersFrom(r); S.read = readKey(S); if (r.shaded) { S.pins = 100; S.print = true; } if (S.build === 'plan' && src.plan(S).rooms.length < 2 && src.plan({ ...S, hollow: true }).rooms.length > src.plan(S).rooms.length) S.hollow = true; const flat = S.build === 'plan', g = grounds(S.art), base = S.art[0]?.hex || '#ffffff'; S.backdrop = flat ? '#b9c3bd' : g.find(h => gap(h, base) > .13) || '#b9c3bd'; const n = S.art.length; note = flat ? 'Read as a drawing in ink, so it became a raised plan. Set its real width under Build.' : S.build === 'pins' ? 'Read as a photo or shaded picture, so it became a field of pins.' : () => tr('Read as flat artwork in {n} colours, so it became stacked sheets.', { n }); }
    apply(); clearTimeout(timer); rebuild(); hd.reset(); hd.sync(); stage.reveal(S.view); $('undo').disabled = $('redo').disabled = true; draw(); say(note, '');
  }
  const sample = k => { const q = Samples.list.find(s => s.id === k); note = ''; shut(); shelve(); id = null; return load(flats[k], { ...structuredClone(BASE), title: tr(q.title), ...structuredClone(q.set), sample: k }, true); };
  // Why a file did not open, in words that say what to do next.
  const WHY = {
    blocked: 'This browser is not allowed to read that file where it is. Files inside WeChat are often like this. Save a copy to your desktop or downloads, then open the copy.',
    locked: 'That PDF has a password. Save a copy without one, then open the copy.', damaged: 'That file is damaged or did not finish downloading. Get it again, then open the new copy.',
    reader: 'The PDF reader did not load. Check the connection and try again.', page: 'That page could not be drawn. Choose another page, or export it as PNG.', empty: 'That picture is empty. Check that its layers are visible, then export it again.', picture: 'That picture could not be read. Export it again as PNG or JPG.',
  };
  const failed = e => { console.error(e, e.cause || ''); const k = WHY[e.why || e.message]; say(k || (() => tr('That file opened, but no model could be made from it. Try a simpler page or picture. ({why})', { why: String(e.message || e.name || e).slice(0, 80) })), ''); };
  const dataUrl = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(Object.assign(new Error('blocked'), { why: 'blocked', cause: f.error })); f.readAsDataURL(b); });
  let book = null;        // the open PDF: its page, where the plan sits on it, and whether it is trimmed to that
  const shut = () => { if (book) book.pdf.close(); book = null; };
  async function take(file, opened) {
    if (!file) return; const n = file.name || tr('Pasted design'), type = file.type; say('', 'Reading the design…');
    try {
      if (type === 'application/pdf' || /\.pdf$/i.test(n)) { const pdf = opened || await Plans.open(file); shut(); book = { pdf, name: pretty(n), n: 1, box: null, trim: true }; if (pdf.count > 1) { say('', ''); leaves(); } else await leaf(1); return; }
      if (/\.(dwg|dxf|dwf|skp|3dm|rvt|ifc)$/i.test(n)) { say('Maquette cannot read CAD files. Export the drawing as a PDF and add that.', ''); return; }
      if (!/^image\/(png|jpe?g|webp|gif|svg\+xml|avif|bmp|hei[cf])$/.test(type) && !/\.(png|jpe?g|webp|gif|svg|avif|bmp|hei[cf])$/i.test(n)) { say('That file type cannot be read. Use PNG, JPG, SVG or PDF.', ''); return; }
      const held = new Blob([await Plans.bytes(file)], { type: type || 'image/' + n.split('.').pop().toLowerCase() }), url = /svg/.test(type) || /\.svg$/i.test(n) ? svgUrl(sized(await held.text())) : await dataUrl(held);
      try { const i = new Image(); i.src = url; await i.decode(); } catch (e) { throw Object.assign(new Error('picture'), { why: 'picture', cause: e }); }
      shelve(); id = fresh(); shut(); await load(url, { ...structuredClone(BASE), title: pretty(n), auto: true });
    } catch (e) { failed(e); }
  }
  // One page of the open PDF becomes the model. A plan is trimmed to its walls and drawn again larger, so small rooms keep their detail.
  async function leaf(n, again) {
    const B = book; if (!B) return; say('', 'Reading the design…'); await new Promise(r => setTimeout(r, 30));
    try {
      let c = await B.pdf.draw(n, 2000); const size = await B.pdf.scale(n), name = await B.pdf.title(n);
      if (!again) {
        B.box = null; B.trim = true; B.dark = false; let { img } = await raster(c.toDataURL('image/png'), 1500), kind = Trace.guess(Trace.read(img));
        // Light lines on black, as CAD programs show them, are turned round to dark lines on white.
        if (kind !== 'plan' && Plans.dark(img)) { const r = await raster(Plans.turn(c).toDataURL('image/png'), 1500); if (Trace.guess(Trace.read(r.img)) === 'plan') { img = r.img; kind = 'plan'; B.dark = true; } else c = await B.pdf.draw(n, 2000); }
        B.kind = kind; if (kind === 'plan') B.box = Plans.find(img, size?.metres);
      } else if (B.dark) Plans.turn(c);
      const box = B.trim && B.box; if (box) { c = await B.pdf.draw(n, 2000, box); if (B.dark) Plans.turn(c); } if (book !== B) return; B.n = n;
      const m = size && Math.round(size.metres * (box ? box[2] : 1) * 2) / 2, metres = m >= 3 && m <= 80 ? m : null, was = again && S;
      if (!again) { shelve(); id = fresh(); } await load(c.toDataURL('image/png'), { ...structuredClone(BASE), title: was ? was.title : B.name, caption: was ? was.caption : name, auto: B.kind === 'plan' ? 'plan' : true, ...(metres ? { metres } : {}) });
      if (S.build === 'plan' && metres) say(() => tr('The drawing says 1:{by}, so this is {n} m wide. You can change that under Build.', { by: size.by, n: metres }), '');
    } catch (e) { failed(e); }
  }
  function leaves() {
    const B = book, grid = el('div', { class: 'leaves' }), d = el('dialog', { class: 'photo pages', 'aria-labelledby': 'pages-t' }, el('h2', { id: 'pages-t', text: tr('Which page?') }), grid, el('button', { type: 'button', class: 'btn', text: tr('Cancel'), onclick: () => d.close() })); let picked = false;
    const cards = Array.from({ length: B.pdf.count }, (_, i) => { const pic = el('i'), t = el('span', { text: tr('Page {n}', { n: i + 1 }) }), b = el('button', { type: 'button', class: 'leaf', 'aria-current': B.S && B.n === i + 1 ? 'page' : null, onclick: () => { picked = true; d.close(); B.S = true; leaf(i + 1); } }, pic, t); grid.append(b); return { pic, t, b }; });
    d.addEventListener('close', () => { d.remove(); if (!picked && !B.S) { shut(); say('', ''); } }); document.body.append(d); d.showModal(); cards[Math.max(0, B.n - 1)].b.focus();
    // Small pictures of the pages arrive one by one. Any page can be chosen before they do.
    (async () => { for (let i = 0; i < cards.length && d.open; i++) { try { const { pic, t } = cards[i], name = await B.pdf.title(i + 1); if (name) t.textContent = `${i + 1}  ${name}`; pic.append(await B.pdf.draw(i + 1, 360)); } catch (e) { console.warn(e); } await new Promise(r => setTimeout(r, 12)); } })();
  }
  // An SVG without a width or height has no size as an image, so take it from its viewBox.
  function sized(t) { const d = new DOMParser().parseFromString(t, 'image/svg+xml'), s = d.documentElement; if (s.nodeName !== 'svg') throw new Error('svg'); const v = (s.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), px = k => { const a = s.getAttribute(k) || ''; return /%/.test(a) ? 0 : parseFloat(a) || 0; }; let w = px('width') || v[2] || 1000, h = px('height') || v[3] || 1000; if (v.length !== 4) s.setAttribute('viewBox', `0 0 ${w} ${h}`); const k = 1600 / Math.max(w, h); s.setAttribute('width', w * k); s.setAttribute('height', h * k); return new XMLSerializer().serializeToString(d); }

  // ---------- drawing: the model rises while you are still at it ----------
  const copy = ({ canvas, img }) => { const c = el('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); return { canvas: c, img }; };
  const pad = Pad.create({
    // A quick rough model while the pen is down, then a fine one once it lifts.
    change(final) { clearTimeout(inkT); inkT = setTimeout(() => { raise(false); if (final) inkT = setTimeout(() => raise(true), 420); }, final ? 0 : Math.max(0, inkAt + Math.max(90, inkCost * 2.2) - performance.now())); },
    fresh() { const was = held(); shelve(); begin(); pad.open(null).then(() => { pad.draw(); raise(true); pad.say('Fresh sheet. ', () => el('button', { type: 'button', class: 'lnk', text: tr('Go back to the last one'), onclick: () => { id = was.id; S = renamed(was.S); pad.open(was.sheet).then(() => { pad.draw(); raise(true); }); } })); }); },
    cancel() { const home = document.body.classList.contains('homeward'); away(); if (home) App.back(); },
    // straight from the camera to the furnished house
    async house() { const f = await pad.frame(); if (!f) { pad.say('Hold steady until the model appears.'); return; } away(); App.take(f, true); },
  });
  // the sheet or the camera is put away, and the studio is as it was
  function away() { const w = before; before = null; leave(); if (w?.S) { ({ S, art, src, sheet, id } = w); geo = ''; past = []; next = []; apply(); clearTimeout(timer); rebuild(); hd.reset(); stage.reveal(S.view); draw(); } else { sheet = null; id = null; sample('casa'); } }
  function begin() { shut(); id = fresh(); S = { ...structuredClone(BASE), ...structuredClone(SHEET), title: tr(SHEET.title) }; const n = Math.max(0, ...pieces.map(p => named(p.title)).map(t => t === S.title ? 1 : t.startsWith(S.title + ' ') ? +t.slice(S.title.length + 1) || 0 : 0)); if (n) S.title += ' ' + (n + 1); if (drawing) S.build = $('kinds').dataset.kind || S.build; sheet = Pad.blank(); past = []; next = []; }
  function raise(final) {
    if (!drawing || (final && pad.busy)) return; const t = performance.now(), shot = pad.picture(final ? 1000 : 460); if (final) shot.canvas = copy(shot).canvas; src = Engine.source(shot.img);
    S = { ...S, inks: pad.order() }; const r = src.reading(S); S = { ...S, art: layersFrom(r, S.art, S.inks), read: readKey(S), order: null }; S.thick = Engine.clamp(1.5 / S.art.length, .17, .34); geo = geoKey(S); stage.lift = stage.liftTo = 1; stage.intro = null; stage.grow(model(S), src); hd.sync(); hd.card(null);
    inkCost = performance.now() - t; inkAt = performance.now(); if (final) { art = { canvas: shot.canvas, url: null }; if (pad.mode === 'draw') { sheet = pad.data; tint(S); keep(); } }
  }
  // home: the drawing is meant to become a house, so walls rise while it is drawn
  async function sketch(how, file, home) {
    // The camera is asked for first, while nothing has changed yet. Claude may reload the page over the question.
    let lens = how === 'camera' && file || null; if (how === 'camera' && !lens) { if (asking) return; asking = true; const had = note; say('', 'Waiting for the camera…'); try { lens = await pad.ask(); } catch (e) { say(e.message, ''); return; } finally { asking = false; } say(had, ''); if (drawing || preview) { lens.getTracks().forEach(t => t.stop()); return; } }
    const was = { S, art, src, sheet, id }; let msg = pad.empty || how !== 'more' ? 'Draw here. The model rises as you go.' : ''; say('', '');
    try { if (how !== 'more') { shelve(); begin(); await pad.open(null); if (how === 'photo') msg = await pad.photo(file); if (lens) msg = await pad.watch(lens); } else await pad.open(sheet); }
    catch (e) { console.error(e); lens?.getTracks().forEach(t => t.stop()); ({ S, art, src, sheet, id } = was); draw(); say(lens ? 'That did not work. Reload the page and try again.' : 'That picture could not be opened. Try taking it again.', ''); return; }
    before = how === 'more' || how === 'draw' ? null : was; drawing = stage.bare = true; stage.leave(true); document.body.classList.add('drawing'); $('see').hidden = $('undo').hidden = $('redo').hidden = true; $('done').hidden = !!home; $('house').hidden = !home; document.body.classList.toggle('homeward', !!home); if (home) { S.build = 'plan'; if (how === 'draw') msg = 'Draw the walls first, with a gap for each door.'; } tint(S); draw(); hd.reset();
    if (pad.mode === 'photo') { pad.preview(); } raise(pad.mode === 'draw'); stage.lift = stage.liftTo = 1; stage.resize(); stage.swing(S.view[0], S.view[1], 0, 1); pad.say(msg);
  }
  function leave() { clearTimeout(inkT); pad.stop(); drawing = stage.bare = false; document.body.classList.remove('drawing', 'homeward'); $('see').hidden = $('undo').hidden = $('redo').hidden = false; $('done').hidden = $('house').hidden = true; tab = 'design'; }
  function done() {
    if (pad.mode !== 'draw') { pad.say('Press “Use this drawing” first.'); return; } raise(true); before = null; const none = pad.empty; leave(); if (none) { sheet = null; id = null; sample('casa'); return; }
    note = ''; apply(); draw(); hd.reset(); hd.sync(); stage.resize(); stage.reveal(S.view);
  }

  // ---------- the shelf: everything made on this device ----------
  // An iPhone can lose a picture file that is stored again after it came out of the storage, for a while or for good. So the drawings lie there
  // as plain bytes, and each is a piece of memory of its own while the app runs. One that cannot be read just now is tried again a moment
  // later, and otherwise stays as it is: it is never put away as lost. Every floor knows its drawing by number, so none may move up
  const reads = new WeakMap(), bytes = b => { let a = reads.get(b); if (!a) { const get = () => b.arrayBuffer ? b.arrayBuffer() : new Response(b).arrayBuffer(); a = get().catch(() => new Promise(r => setTimeout(r, 500)).then(get)); reads.set(b, a); a.catch(() => reads.delete(b)); } return a; };
  const each = f => async p => p?.papers ? { ...p, papers: await Promise.all(p.papers.map(async s => { try { return s && await f(s); } catch (e) { console.warn('a drawing could not be read', e); if (s) s.unread = 1; return s; } })) } : p;
  const flat = each(async s => ({ k: s.k, a: await bytes(s.b), t: s.b.type })), live = each(async s => ({ k: s.k, b: new Blob([s.a || await bytes(s.b)], { type: s.t || s.b?.type || 'image/jpeg' }) }));
  // A phone may end the connection to its storage while the app is in the background, sometimes without saying so. Then a new one is opened and
  // the same thing is done once more.
  const shelf = (() => { let db = null; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('maquette', 1); r.onupgradeneeded = () => r.result.createObjectStore('pieces', { keyPath: 'id' }); r.onsuccess = () => { const d = r.result; d.onclose = () => { db = null; }; d.onversionchange = () => { db = null; d.close(); }; ok(d); }; r.onerror = () => no(r.error); }), once = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('pieces', mode), q = f(t.objectStore('pieces')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || q.error || new Error('shelf')); }); };
    const timed = (mode, f) => { let late; return Promise.race([once(mode, f), new Promise((ok, no) => { late = setTimeout(() => no(new Error('no answer')), 9000); })]).finally(() => clearTimeout(late)); }, run = (mode, f) => timed(mode, f).catch(e => { if (e?.name === 'QuotaExceededError') throw e; db = null; return timed(mode, f); });
    // one after the other, each finished before the next begins: a repeated try must not lay an older state over a newer one
    let last = Promise.resolve(); const turn = f => { const p = last.then(f); last = p.catch(() => {}); return p; }; return { all: async () => Promise.all((await run('readonly', s => s.getAll())).map(live)), put: p => { const own = flat(p); return turn(async () => { const q = await own; try { return await run('readwrite', s => s.put(q)); } catch (e) { if (!q.papers?.some(s => s?.b)) throw e; return run('readwrite', s => s.put({ ...q, papers: q.papers.map(s => s?.a ? s : null) })); } }); }, drop: k => turn(() => run('readwrite', s => s.delete(k))) }; })();
  let thumb = null; const snap = () => { const c = el('canvas'), v = stage.canvas, k = Math.min(v.width, v.height * 1.1); c.width = 220; c.height = 200; c.getContext('2d').drawImage(v, (v.width - k) / 2, (v.height - k / 1.1) / 2, k, k / 1.1, 0, 0, 220, 200); return c.toDataURL('image/jpeg', .82); };
  function shelve() {
    if (!stale || !id || !S || S.sample || (sheet && !sheet.ops.length && !sheet.under)) return; stale = false; let pic = thumb?.id === id ? thumb.pic : null; if (!pic && art) { const c = el('canvas'); c.width = 220; c.height = 200; const x = c.getContext('2d'), k = Math.min(180 / art.canvas.width, 160 / art.canvas.height); x.fillStyle = S.backdrop; x.fillRect(0, 0, 220, 200); x.drawImage(art.canvas, 110 - art.canvas.width * k / 2, 100 - art.canvas.height * k / 2, art.canvas.width * k, art.canvas.height * k); pic = c.toDataURL('image/jpeg', .82); }
    const h = held(), p = { id, at: Date.now(), title: S.title, thumb: pic, S: structuredClone(h.S), sheet: h.sheet ? structuredClone(h.sheet) : null, art: h.art || null }; pieces = [p, ...pieces.filter(q => q.id !== id)]; shelf.put(p).catch(() => {}); if (tab === 'design' && !drawing) made();
  }
  function made() {
    const box = $('made'); if (!box) return; box.hidden = !pieces.length; if (!pieces.length) return;
    box.replaceChildren(el('h2', { text: tr('Made on this device') }), el('div', { class: 'flats' }, pieces.map(p => el('div', { class: 'mine' }, el('button', { type: 'button', 'aria-pressed': p.id === id, onclick: () => { if (p.house) App.house({ ...structuredClone(p.house), id: p.id }); else if (p.id !== id) Studio.piece(p); } }, el('i', { style: `background-image:url("${p.thumb}");background-size:cover` }), named(p.title) || tr('Untitled')),
      el('button', { type: 'button', class: 'bin', 'aria-label': tr('Delete {title}', { title: named(p.title) || tr('Untitled') }), title: tr('Delete'), svg: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>', onclick: () => { pieces = pieces.filter(q => q.id !== p.id); shelf.drop(p.id).catch(() => {}); if (p.id === id) stale = false; made(); const m = $('msg'); m?.replaceChildren(tr('Deleted. '), el('button', { type: 'button', class: 'lnk', text: tr('Bring it back'), onclick: () => { pieces = [p, ...pieces].sort((a, b) => b.at - a.at); shelf.put(p).catch(() => {}); made(); say('', ''); } })); } })))));
  }

  // ---------- taking it away ----------
  const sendable = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } }, parcel = (name, blob) => new File([blob], name, { type: blob.type });
  const link = Care.save;
  async function hand(name, blob, straight) {
    const picture = blob.type.startsWith('image/'); if (!straight && matchMedia('(pointer: coarse)').matches && (picture || !self.claude?.use && sendable(parcel(name, blob)))) return frame(name, blob);
    if (self.claude?.use) { const d = await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 8000, null))]); if (!d) { if (picture) return frame(name, blob); throw new Error('This link can only save pictures. Ask the person who shared it with you for this file.'); } try { await d.save({ filename: name, data: blob }); } catch (e) { if (picture && !['declined', 'rate_limited'].includes(e.code)) return frame(name, blob); throw new Error(e.code === 'declined' ? 'Not saved.' : e.code === 'rate_limited' ? 'A save is already open. Finish that one first.' : 'This view could not save the file.'); } return; }
    link(name, blob);
  }
  // On a phone, and for anyone who only has the link, the picture opens large so it can be held and saved, or sent straight on. A film
  // plays there and goes to the phone's photos from the same sheet.
  async function frame(name, blob) {
    const kind = blob.type.split('/')[0], picture = kind === 'image', web = blob.type === 'text/html', url = picture ? await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }) : URL.createObjectURL(blob), file = parcel(name, blob), can = sendable(file), touch = matchMedia('(pointer: coarse)').matches, title = App.at === 'house' ? Home.state.title : S.title, d = el('dialog', { class: 'photo', 'aria-label': tr(picture ? 'Your picture' : kind === 'video' ? 'Your film' : web ? 'Your web page' : 'Your file') });
    const send = el('button', { type: 'button', class: 'btn main', text: tr('Send it'), onclick: () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') send.remove(); }) }); d.append(picture ? el('img', { src: url, alt: title }) : kind === 'video' ? el('video', { src: url, controls: true, playsinline: true, muted: true, loop: true, autoplay: true, 'aria-label': title }) : el('h2', { text: name }), el('p', { text: tr(!picture ? kind === 'video' ? 'Press “Send it” to keep the film in your photos or to send it to someone.' : web ? 'Press “Send it” to keep this page or to send it to someone. It opens on a computer. An iPhone cannot show it.' : 'Press “Send it” to keep the file on this phone or to send it to someone.' : touch ? 'Press and hold the picture to save or send it.' : 'Right-click the picture to save it.') }), el('div', { class: 'two' }, can ? send : null, picture || can && Care.sheet() ? null : el('button', { type: 'button', class: 'btn', text: tr('Save the file'), onclick: () => link(name, blob) }), el('button', { type: 'button', class: 'btn', text: tr('Close'), onclick: () => d.close() }))); d.addEventListener('close', () => { d.remove(); if (!picture) setTimeout(() => URL.revokeObjectURL(url), 6e4); }); document.body.append(d); d.tabIndex = -1; d.showModal(); d.focus({ preventScroll: true }); return 'shown';
  }
  const slug = () => (S.title || 'piece').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'piece';
  async function withType(css) { const at = 'vendor/geologica-latin.woff2'; if (!css.includes(`url(${at})`)) return css; try { const r = await fetch(at); if (!r.ok) return css; const b = await r.blob(), url = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); return css.replace(at, url.replace(/^data:[^;,]*/, 'data:font/woff2')); } catch { return css; } }
  async function customerPage() {
    // In the single-file version every part is already in the page. Otherwise each is fetched, and the typeface goes along inside the styles.
    const get = async f => { const here = document.querySelector(`[data-file="${f}"]`); if (here) return here.textContent; const r = await fetch(f); if (!r.ok) throw new Error(f); return r.text(); }, [plain, ...js] = await Promise.all(['style.css', 'compat.js', 'words.js', 'vendor/three-core.js', 'vendor/three-more.js', 'trace.js', 'engine.js', 'viewer.js'].map(get)), css = await withType(plain), esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const { read, order, auto, sample, ...s } = S, data = JSON.stringify({ s, art: art.canvas.toDataURL('image/png') }).replace(/</g, '\\u003c');
    return new Blob([`<!DOCTYPE html><html lang="${Words.code}"><head><meta charset="utf-8"><title>${esc(S.title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(S.caption || tr('{title}, a 3D piece you can turn and take apart.', { title: S.title }))}"><style>${css}</style></head><body class="customer">${App.flat(true)}<div id="app" class="app solo"></div>${js.map(t => '<script>' + t.replace(/<\/script/gi, '<\\/script') + '</' + 'script>').join('')}<script type="application/json" id="piece">${data}</` + `script><script>Viewer.open(JSON.parse(document.getElementById('piece').textContent))</` + 'script></body></html>'], { type: 'text/html' });
  }
  async function run(label, f, b) { b.disabled = true; say(label, ''); await new Promise(r => setTimeout(r, 40)); try { say(await f(), ''); } catch (e) { console.error(e); say(/^(Saving|Not saved|A save|This view|This link)/.test(e.message) ? e.message : 'That did not work. Reload the page and try again.', ''); } b.disabled = false; }
  const blocked = () => Care.wechat() && !sendable(new File(['x'], 'x.html', { type: 'text/html' })) ? 'WeChat does not let a page save files. Press ··· at the top right and open Maquette in your browser.' : '';
  const outs = {
    page: async () => blocked() || (await hand(slug() + '.html', await customerPage()) === 'shown' ? '' : 'Saved. Send the file, or put it on your site.'),
    pic: async () => { const phone = matchMedia('(pointer: coarse)').matches, k = (phone ? 2000 : 2800) / Math.max(stage.W, stage.H); stage.on.progress = p => say(() => tr('Developing the picture, {n}%', { n: Math.round(p * 100) }), ''); const c = await stage.photo(Math.round(stage.W * k), Math.round(stage.H * k), phone ? 90 : 160), type = phone ? 'image/jpeg' : 'image/png'; return await hand(slug() + (phone ? '.jpg' : '.png'), await new Promise(r => c.toBlob(r, type, .93))) === 'shown' ? '' : 'Saved.'; },
    solid: async () => { const no = blocked(); if (no) return no; const u = async b => new Uint8Array(await b.arrayBuffer()), z = THREE.zipSync({ [slug() + '.glb']: await u(await stage.glb()), [slug() + '.usdz']: await u(await stage.usdz()) }, { level: 0 }); return await hand(slug() + '-3d.zip', new Blob([z], { type: 'application/zip' })) === 'shown' ? '' : 'Saved. The GLB opens in Blender, Rhino and SketchUp. The USDZ opens in AR on an iPhone.'; },
  };

  // ---------- panel ----------
  const slider = (id, label, min, max, st, fmt, get, set) => { const o = el('output', { for: id }), i = el('input', { type: 'range', id, min, max, step: st, oninput: () => { set(+i.value); show(); } }), show = () => { o.textContent = fmt(+i.value); i.style.setProperty('--p', (i.value - min) / (max - min) * 100 + '%'); }; i.value = get(); show(); return el('label', { class: 'sl' }, el('span', { text: tr(label) }), o, i); };
  const num = (key, label, min, max, st, fmt) => slider('s-' + key, label, min, max, st, fmt, () => S[key], v => edit({ [key]: v }, key)), check = (id, label, on, set) => { const i = el('input', { type: 'checkbox', id, onchange: () => set(i.checked) }); i.checked = on; return el('label', { class: 'ck' }, i, tr(label)); }, pct = v => Math.round(v * 100) + '%';
  const field = (id, label, value, set, more = {}) => { const t = more.area ? 'textarea' : 'input', i = el(t, { id, maxlength: more.max || 80, placeholder: more.ph && tr(more.ph), type: t === 'input' ? more.type || 'text' : null, inputmode: more.mode, oninput: () => set(i.value) }); i.value = value; return el('label', { class: 'fld' }, el('span', { text: tr(label) }), i); };
  const ICON = {
    stack: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M26 5 47 15 26 25 5 15Z"/><path d="M5 22l21 10 21-10M5 29l21 10 21-10"/></g>',
    plan: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 30 26 40 47 30 26 20Z"/><path d="M5 30V16l21-10v14M26 6l21 10v14M26 20v-3l10 5v13M16 25V13"/></g>',
    pins: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">' + [[8, 24], [17, 14], [26, 6], [35, 16], [44, 26]].map(([x, y]) => `<path d="M${x - 3.6} ${y + 2}l3.6-2 3.6 2v${38 - y}h-7.200Z"/>`).join('') + '</g>',
    soft: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M26 39C6 30 4 9 17 8c5 0 9 4 9 7 0-3 4-7 9-7 13 1 11 22-9 31Z"/><path d="M12 19c0-4 2-6 5-6"/></g>',
  };
  const way = (tag, cls, icon, t, d, more, ...kids) => el(tag, { class: 'way ' + cls, ...more }, ...kids, el('span', { svg: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>` }), el('b', { text: tr(t) }), d ? el('small', { text: tr(d) }) : null);
  const KINDS = [['stack', 'Stacked sheets'], ['plan', 'Raised plan'], ['pins', 'Field of pins'], ['soft', 'Soft shapes']];
  const TABS = {
    design() {
      const hide = 'position:absolute;opacity:0;width:1px;height:1px', f = el('input', { type: 'file', id: 'file', accept: 'image/*,.svg,.pdf', style: hide, onclick: () => { f.value = ''; }, onchange: () => App.take(f.files[0]) }), g = el('input', { type: 'file', id: 'snap', accept: 'image/*', style: hide, onclick: () => { g.value = ''; }, onchange: () => g.files[0] && sketch('photo', g.files[0]) });
      setTimeout(made); return [el('div', { class: 'ways' }, way('button', 'big', '<path d="M6 36c5-14 9-20 13-19 5 1-3 15 2 16 5 1 6-13 11-13 4 0 1 9 5 9 2 0 4-2 5-4"/><path d="M6 43h36"/>', sheet ? 'Keep drawing' : 'Draw something', sheet ? 'Your sheet is as you left it.' : 'The model rises as you draw.', { type: 'button', onclick: () => sketch(sheet ? 'more' : 'draw') }), sheet ? way('button', '', '<path d="M12 6h16l8 8v28H12V6Z"/><path d="M28 6v8h8M24 21v14M17 28h14"/>', 'New drawing', '', { type: 'button', onclick: () => sketch('draw') }) : null,
        way('label', '', '<path d="M6 15h8l4-6h12l4 6h8v24H6V15Z"/><circle cx="24" cy="26" r="7.500"/>', 'Photo of a drawing', '', { for: 'snap' }, g), way('button', '', '<path d="M5 13h26v22H5V13ZM31 21l12-6v18l-12-6"/>', 'Live camera', '', { type: 'button', id: 'eye', hidden: !pad.hasCamera(), onclick: () => sketch('camera') }), way('label', '', '<path d="M8 38V10h12l4 5h16v23H8Z"/><path d="M24 33V22M19 27l5-5 5 5"/>', 'Open a file', '', { for: 'file' }, f)), el('p', { id: 'msg', class: 'msg', role: 'status', text: read(note) }), book?.pdf && (book.pdf.count > 1 || book.box) ? el('div', { class: 'two', id: 'book' }, book.pdf.count > 1 ? el('button', { type: 'button', class: 'btn', text: tr('Choose another page'), onclick: leaves }) : null, book.box ? el('button', { type: 'button', class: 'btn', text: tr(book.trim ? 'Show the whole sheet' : 'Trim to the plan'), onclick: () => { book.trim = !book.trim; leaf(book.n, true); } }) : null) : null, field('title', 'Title', S.title, v => edit({ title: v }, 'title')), el('div', { id: 'made', hidden: true }),
        el('div', {}, el('h2', { text: tr('Samples to play with') }), el('div', { class: 'flats' }, Samples.list.map(q => el('button', { type: 'button', 'aria-pressed': S.sample === q.id, onclick: () => sample(q.id) }, el('i', { style: `background-image:url("${flats[q.id]}")` }), tr(q.name)))))];
    },
    build() {
      const own = { stack: () => [num('thick', 'Sheet thickness', .04, .9, .01, v => tr('{n} cm on a 30 cm piece', { n: (v * 3).toFixed(1) })), num('colours', 'Colours', 2, 12, 1, v => tr('up to {n}', { n: v })), num('detail', 'Small details', 0, 1, .05, pct), num('smooth', 'Smooth edges', 0, 1, .05, pct)], soft: () => [num('puff', 'Puff', .3, 2, .05, pct), num('colours', 'Colours', 2, 12, 1, v => tr('up to {n}', { n: v })), num('detail', 'Small details', 0, 1, .05, pct)],
        plan: () => [num('metres', 'Real width of the drawing', 3, 80, .5, v => tr('{n} m', { n: v })), num('wallH', 'Wall height', .4, 6, .1, v => tr('{n} m', { n: v.toFixed(1) })), num('thin', 'Thinnest wall to raise', 0, 1, .05, pct), num('ink', 'How dark walls are', 0, 1, .05, pct)], pins: () => [num('pins', 'Pins along the long side', 30, 140, 2, v => v), num('pinH', 'Height', .3, 4.5, .1, v => tr('{n} cm on a 30 cm piece', { n: (v * 3).toFixed(0) }))] }[S.build]();
      if (S.build === 'plan') own.push(check('hollow', 'Fill walls drawn as two lines', !!S.hollow, v => edit({ hollow: v }))); if (S.build === 'plan') own.push(check('poche', 'Dark wall tops', S.poche, v => edit({ poche: v }))); if (S.build === 'pins') { const s = el('select', { id: 'pinby', onchange: () => edit({ pinBy: s.value }) }, [['light', 'Light areas rise'], ['dark', 'Dark areas rise'], ['layers', 'Follow the layer order']].map(([v, t]) => el('option', { value: v, text: tr(t) }))); s.value = S.pinBy; own.push(el('label', { class: 'fld' }, el('span', { text: tr('What rises') }), s)); }
      return [el('div', { class: 'ways' }, way('button', 'big', '<path d="M6 24 24 9l18 15M11 20v20h26V20M20 40V28h8v12"/>', 'Furnished house', 'A plan becomes rooms you can walk through.', { type: 'button', onclick: () => App.rebuild() })), el('div', { class: 'kinds', role: 'group', 'aria-label': tr('Build as') }, KINDS.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': S.build === k, onclick: () => { if (S.build !== k) { edit({ build: k }); draw(); } } }, el('span', { svg: `<svg viewBox="0 0 52 44" aria-hidden="true">${ICON[k]}</svg>` }), tr(t)))), el('div', { class: 'sls' }, own), el('div', {}, el('h2', { text: tr(S.build === 'plan' ? 'Parts' : 'Layers, top to bottom') }), el('p', { class: 'how', text: tr(S.build === 'plan' ? 'The eye hides a part.' : 'The arrows change the order. The eye hides a layer.') }), el('ul', { class: 'layers', id: 'layers' }))];
    },
    finish() {
      chipPics = stage.chips(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()); const g = grounds(S.art), pick = el('input', { type: 'color', class: 'sw', id: 'ground', title: tr('Any colour'), 'aria-label': tr('Any backdrop colour'), oninput: () => edit({ backdrop: pick.value }, 'bg') }); pick.value = S.backdrop;
      const press = (box, b) => box.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)), F = el('div', { class: 'chips' }, Object.entries(Engine.FINISHES).map(([k, f]) => { const b = el('button', { type: 'button', 'aria-pressed': S.finish === k, onclick: () => { edit({ finish: k }); press(F, b); } }, el('img', { src: chipPics[k], alt: '', width: 72, height: 72 }), tr(f.name)); return b; })), G = el('div', { class: 'grounds' }, g.map(h => { const b = el('button', { type: 'button', 'aria-label': tr('Backdrop {hex}', { hex: h }), style: 'background:' + h, 'aria-pressed': S.backdrop === h, onclick: () => { edit({ backdrop: h }); press(G, b); pick.value = h; } }); return b; }), pick);
      return [el('div', {}, el('h2', { text: tr('Made from') }), F), el('p', { text: tr('Give single layers their own finish under Build, such as one brass sheet in a card model.') }), S.build === 'stack' || S.build === 'soft' ? check('print', 'Keep shading and texture from the artwork', S.print, v => edit({ print: v })) : null, el('div', {}, el('h2', { text: tr('Backdrop') }), G)];
    },
    light() {
      const d = Viewer.dial(() => S.sun, v => edit({ sun: v }, 'sun')), set = (n, az, alt) => el('button', { type: 'button', class: 'btn', text: tr(n), onclick: () => { edit({ sun: { az, alt } }); d.draw(); } });
      return [el('div', {}, el('h2', { text: tr('Sun') }), el('div', { class: 'sunrow' }, d, el('div', {}, set('Morning', 1.75, .34), set('Midday', 3.1, 1.12), set('Afternoon', -2.15, .74), set('Evening', -1.75, .24)))), el('p', { text: tr('Drag the sun around the piece. Closer to the middle is higher in the sky.') }), el('div', { class: 'sls' }, num('soft', 'Shadow softness', 0, 1, .02, pct), num('lens', 'Lens blur', 0, 1, .02, pct))];
    },
    share() {
      const a = S.allow, al = (k, t) => check('al-' + k, t, a[k], v => edit({ allow: { ...S.allow, [k]: v } })), b = (k, t, busy, c = 'btn') => { const x = el('button', { type: 'button', class: c, text: tr(t), onclick: () => run(busy, outs[k], x) }); return x; };
      return [el('div', { class: 'outs' }, b('pic', 'Save picture', 'Developing the picture…', 'btn main'), b('page', 'Save as a web page', 'Packing the page…'), b('solid', 'Save 3D files', 'Packing 3D files…')), el('p', { id: 'msg', class: 'msg', role: 'status', text: read(note) }),
        field('caption', 'Caption', S.caption, v => edit({ caption: v }, 'cap'), { area: true, max: 240, ph: 'One or two lines people see under the title.' }), el('p', { text: tr('To label a piece, press it on the model and write its note there.') }),
        el('div', {}, el('h2', { text: tr('What people can do on the web page') }), al('lift', 'Lay it flat and pull the layers apart'), al('pull', 'Pick pieces up and put them back'), al('light', 'Move the sun'), al('inside', 'Step inside a plan')),
        el('div', {}, el('h2', { text: tr('Finishes they can try') }), Object.entries(Engine.FINISHES).map(([k, f]) => check('of-' + k, f.name, a.finish.includes(k), v => edit({ allow: { ...S.allow, finish: Object.keys(Engine.FINISHES).filter(q => q === k ? v : S.allow.finish.includes(q)) } })))), field('email', 'Your email, if you want an "Ask about it" button', S.email, v => edit({ email: v.trim() }, 'mail'), { type: 'email', mode: 'email', ph: 'you@studio.com' })];
    },
  };
  function list() {
    const ul = $('layers'); if (!ul) return; const L = layers(), plan = S.build === 'plan', put = (i, p, tag) => setLayers(L.map((l, j) => j === i ? { ...l, ...p } : l), tag);
    ul.replaceChildren(...L.map((l, i) => {
      const name = l.name ? tr(l.name) : tr('Layer {n}', { n: i + 1 }), c = el('input', { type: 'color', class: 'sw', id: 'lc-' + i, 'aria-label': tr('Colour of {name}', { name }), oninput: () => put(i, { hex: c.value }, 'hex' + i) }); c.value = l.hex; const f = el('select', { id: 'lf-' + i, 'aria-label': tr('Finish of {name}', { name }), onchange: () => { put(i, { finish: f.value || undefined }); list(); } }, el('option', { value: '', text: tr('Same finish as the piece') }), Object.entries(Engine.FINISHES).map(([k, q]) => el('option', { value: k, text: tr(q.name) }))); f.value = l.finish || '';
      const mv = (d, t, p) => el('button', { type: 'button', 'aria-label': tr(`Move {name} ${t}`, { name }), title: tr('Move ' + t), disabled: !L[i + d], svg: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`, onclick: () => { const n = L.slice(); [n[i], n[i + d]] = [n[i + d], n[i]]; setLayers(n); list(); } });
      const eye = el('button', { type: 'button', 'aria-label': tr(l.hide ? 'Show {name}' : 'Hide {name}', { name }), title: tr(l.hide ? 'Show' : 'Hide'), svg: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 10s3-5.500 8-5.500S18 10 18 10s-3 5.500-8 5.500S2 10 2 10Z"/><circle cx="10" cy="10" r="2.300"/>${l.hide ? '<path d="M4 17 16 3"/>' : ''}</svg>`, onclick: () => { put(i, { hide: !l.hide }); list(); } });
      const mid = plan || S.build === 'pins' ? el('span', { text: name }) : slider('lt-' + i, S.build === 'soft' && i ? 'Puff' : 'Thickness', .2, 6, .1, v => v.toFixed(1) + '×', () => l.t, v => put(i, { t: v }, 't' + i));
      return el('li', { class: l.hide ? 'off' : '', onpointerenter: () => { const p = stage.parts.filter(p => p.layer === i && p.order > 0); if (p.length && p.length < 60) { p.forEach(q => { q.vz += 1.6; }); } } }, c, mid, el('div', { class: 'mv' }, plan ? null : mv(1, 'up', 'm5 12 5-5 5 5'), plan ? null : mv(-1, 'down', 'm5 8 5 5 5-5'), eye), S.build === 'pins' ? null : f);
    }).reverse());
  }
  function draw() {
    if (drawing) { const root = el('div', { class: 'pad' }); $('pane').replaceChildren(root); pad.mount(root); kinds(); return; } $('tabs').replaceChildren(...[['design', 'Design'], ['build', 'Build'], ['finish', 'Finish'], ['light', 'Light'], ['share', 'Share']].map(([k, t]) => el('button', { type: 'button', role: 'tab', id: 'tab-' + k, 'aria-selected': tab === k, 'aria-controls': 'pane', tabindex: tab === k ? 0 : -1, text: tr(t), onclick: () => { tab = k; draw(); $('pane').scrollTop = 0; } }))); $('pane').replaceChildren(...TABS[tab]().filter(Boolean)); $('pane').setAttribute('aria-labelledby', 'tab-' + tab); list();
  }
  // Every button over the piece says what it does
  const MARK = { back: '<path d="M11 6l-6 6 6 6M5 12h14"/>', undo: '<path d="M8 5 4 9l4 4M4 9h9.500a5.500 5.500 0 0 1 0 11H9"/>', redo: '<path d="m16 5 4 4-4 4M20 9h-9.500a5.500 5.500 0 0 0 0 11H15"/>', see: '<path d="M4 5h16v11H4zM12 16v4M8.500 20h7"/>', done: '<path d="m5 12.500 4.500 4.500L19.500 7"/>', house: '<path d="M4 11.500 12 5l8 6.500M6.500 10v9.500h11V10M10 19.500v-5h4v5"/>' };
  const names = () => { for (const [k, t, s] of [['back', 'Back to the house', 'House'], ['undo', 'Undo'], ['redo', 'Redo'], ['see', preview ? 'Back to studio' : 'Present'], ['done', 'Done'], ['house', 'Build the house']]) Viewer.face($(k), MARK[k === 'see' && preview ? 'back' : k], t, s); };
  const kinds = () => { $('kinds').dataset.kind = S.build; $('kinds').replaceChildren(...KINDS.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': S.build === k, 'aria-label': tr(t), title: tr(t), onclick: () => { S = { ...S, build: k, finish: S.finish === 'card' && k === 'soft' ? 'glaze' : S.finish === 'glaze' && k !== 'soft' ? 'card' : S.finish }; raise(!pad.busy); kinds(); } }, el('span', { svg: `<svg viewBox="0 0 52 44" aria-hidden="true">${ICON[k]}</svg>` }), el('b', { text: tr({ stack: 'Sheets', plan: 'Plan', pins: 'Pins', soft: 'Soft' }[k]) })))); };
  $('tabs').addEventListener('keydown', e => { const k = Object.keys(TABS), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; tab = k[(k.indexOf(tab) + d + k.length) % k.length]; draw(); $('tab-' + tab).focus(); });
  function look(on) { preview = on; document.body.classList.toggle('customer', on); $('app').classList.toggle('solo', on); names(); stage.pick(null); hd.owner = !on; ch.hidden = !on; if (on) { tries = S; ch.draw(); } else if (tries) { S = tries; tries = null; apply(); } }

  // ---------- the other language ----------
  // Everything is said again where it stands: the same tab, the same drawing, the same place on the page.
  function reword() {
    names(); if (fault) $('cap').textContent = tr(fault); if (!S || !stage) return; S = renamed(S); tries = tries && renamed(tries); past = past.map(renamed); next = next.map(renamed); if (before?.S) before = { ...before, S: renamed(before.S) };
    Viewer.head($('name'), S.title || tr('Untitled')); $('cap').textContent = S.caption; $('busy').textContent = read(busy); hd.words(); if (preview) ch.draw();
    if (drawing) { pad.words(); kinds(); } else { const p = $('pane'), y = p.scrollTop; draw(); p.scrollTop = y; } keep();
  }
  $('top').append(Viewer.tongue('')); $('see').before(Viewer.tongue('h-btn', Viewer.line(Viewer.SPEECH))); names(); Words.on(reword);

  // ---------- start ----------
  async function start(d = {}) {
    const bad = k => { fault = k; document.body.classList.add('broken'); $('name').textContent = 'Maquette'; $('cap').textContent = tr(k); };
    try { stage = new Engine.Stage($('view')); } catch (e) { console.error(e); return bad('Maquette needs WebGL, which is switched off in this browser. Turn on hardware acceleration, or try another browser.'); }
    self.stage = stage; stage.on.lost = () => { document.querySelector('.h-lost')?.remove(); document.body.append(el('div', { class: 'h-lost' }, Care.notice())); }; stage.on.back = () => document.querySelector('.h-lost')?.remove(); hd = Viewer.hands($('stage'), stage, () => S || BASE, { owner: true, onNote: (k, v) => { const n = { ...S.notes }; if (v.title || v.text) n[k] = v; else delete n[k]; edit({ notes: n }, 'note' + k); } }); ch = Viewer.choices($('stage'), stage, () => S, v => { S = { ...S, ...v }; stage.s = model(S); stage.layers = stage.s.layers; v.sun ? stage.sun(S.sun) : stage.dress(); }); ch.hidden = true;
    stage.on.still = () => { if (id && !S.sample && !stage.inside && stage.liftTo === 1 && !(drawing && pad.mode !== 'draw')) { thumb = { id, pic: snap() }; shelve(); } }; $('done').onclick = done; $('house').onclick = () => { if (pad.mode === 'draw' && pad.empty) { pad.say('Draw the walls first, with a gap for each door.'); return; } done(); if (!drawing) App.rebuild(); }; shelf.all().then(l => { pieces = [...pieces, ...l.filter(p => !pieces.some(q => q.id === p.id))].sort((a, b) => b.at - a.at); made(); }).catch(() => {}); addEventListener('pagehide', shelve);
    $('undo').onclick = () => step(past, next); $('redo').onclick = () => step(next, past); $('see').onclick = () => { if (stage.s) look(!preview); };
    addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName.replace('INPUT', document.activeElement.type === 'range' ? '' : 'INPUT'))) { e.preventDefault(); if (drawing) e.shiftKey ? pad.redo() : pad.undo(); else e.shiftKey ? step(next, past) : step(past, next); } });
    if (d.first) { await d.first(); return; } let old = d.S ? d : null; if (!old) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (old?.S?.build) try { const s = renamed({ ...structuredClone(BASE), ...old.S }); id = old.id || (s.sample ? null : fresh()); if (s.sample ? flats[s.sample] : old.sheet || old.art) { await load(s.sample ? flats[s.sample] : old.art, s, true, old.sheet || null); if (old.drawing && old.sheet) await sketch('more'); return; } } catch (e) { console.error(e); }
    await sample('casa');
  }
  hot?.snapshot?.(() => App.at === 'studio' && S ? held() : {});
  // Claude says later whether this view has a camera, so its button joins the others then.
  let going = null; const go = d => going ||= start(d).then(() => pad.checkCamera()).then(has => { const b = $('eye'); if (b) b.hidden = !has; if (pad.justAllowed() && !drawing) say('The camera is ready. Press Live camera.', ''); }).catch(e => console.error(e));
  // The front door opens the studio when it is needed, and borrows what both sides use.
  self.Studio = { open: d => go(d), ask: () => pad.ask(), sees: () => pad.hasCamera(), checkCamera: () => pad.checkCamera(), justAllowed: () => pad.justAllowed(), take, sketch, sample, shelf, hand, sendable, slug, withType, run, get going() { return !!going; }, get busy() { return preview || drawing; }, get stage() { return stage; }, get S() { return S; }, get art() { return art; }, get pieces() { return pieces; }, set pieces(v) { pieces = v; made(); }, say, redraw: () => S && draw(),
    why: e => WHY[e.why || e.message], pretty, auto, sized, svgUrl, dataUrl, named, piece: p => { shut(); shelve(); id = p.id; note = ''; return load(p.art, renamed({ ...structuredClone(BASE), ...structuredClone(p.S) }), true, p.sheet).then(() => { stale = false; }); } };
}
