/* viewer.js: everything a person can do with a piece. The studio uses it, and so does each customer page. */
const Viewer = (() => {
  const tr = Words.t;
  const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) { const v = attrs[k]; if (k.startsWith('aria-') && typeof v === 'boolean') { e.setAttribute(k, String(v)); continue; } if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'text') e.textContent = v; else if (k === 'svg') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); } for (const c of kids.flat()) if (c != null) e.append(c); return e; };
  const PLAN = () => [{ id: 'floor', name: 'Floor', hex: '#f3efe8', t: 1 }, { id: 'rooms', name: 'Rooms', hex: '#fffdf9', t: 1 }, { id: 'walls', name: 'Walls', hex: '#faf7f2', t: 1 }, { id: 'glass', name: 'Glass', hex: '#b9dae4', finish: 'acrylic', t: 1 }];
  const BASE = { title: 'Untitled', caption: '', build: 'stack', finish: 'card', colours: 8, detail: .5, smooth: 0, thick: .2, puff: 1, metres: 16, wallH: 2.7, ink: .5, thin: .5, hollow: false, poche: true, pins: 90, pinH: 2, pinBy: 'light', print: false, soft: .32, lens: .16, backdrop: '#b9c3bd', sun: { az: -2.15, alt: .74 }, view: [.42, .8], art: [], plan: PLAN(), notes: {}, email: '', allow: { lift: true, pull: true, light: true, inside: true, finish: ['card', 'timber', 'acrylic', 'metal'] } };
  const model = s => ({ ...s, layers: s.build === 'plan' ? s.plan : s.art });

  // Switches between the two languages. It names the other one, in that language.
  // A button is an icon and its name. Where there is little room it shows the short name; the full one is read aloud
  const line = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`, SPEECH = '<path d="M3 6.200h9.500M7.700 3.600v2.600M10.300 6.200c-.9 3.700-3.300 6.500-6.900 8.100M5.300 9.300c1.100 2.200 2.800 3.800 5 4.700M12.600 20.500l4.200-10.300L21 20.500M14 17.200h5.600"/>';
  const face = (b, icon, t, s = t) => { b.replaceChildren(el('span', { svg: line(icon) }), el('b', { text: tr(t) }), el('small', { text: tr(s) })); b.setAttribute('aria-label', tr(t)); b.title = tr(t); return b; };
  function tongue(cls = 'pill', icon = '') { const b = el('button', { type: 'button', class: cls + ' lang', onclick: () => Words.set(Words.lang === 'zh' ? 'en' : 'zh') }), show = () => { const zh = Words.lang === 'zh', say = zh ? 'Switch to English' : '切换到中文'; const name = zh ? 'English' : '中文'; if (icon) b.replaceChildren(el('span', { svg: icon }), el('b', { text: name }), el('small', { text: name })); else b.textContent = name; b.lang = zh ? 'en' : 'zh-CN'; b.title = say; b.setAttribute('aria-label', say); }; Words.on(show); show(); return b; }

  // A title in Mandarin characters takes one typeface throughout, so its numbers match.
  const head = (h, t) => { h.textContent = t; h.classList.toggle('han', /\p{Script=Han}/u.test(t)); return h; };

  // Stage colour drives the whole interface, so every piece brings its own palette with it.
  function tint(s) {
    const r = document.documentElement.style, L = Trace.labOf(s.backdrop)[0]; r.setProperty('--stage', s.backdrop); r.setProperty('--on', L > .62 ? '#1a1417' : '#fffaf7');
    const list = (s.build === 'plan' ? [] : s.art).map(l => ({ h: l.hex, c: Trace.labOf(l.hex) })).map(o => ({ ...o, k: Math.hypot(o.c[1], o.c[2]) })).filter(o => o.c[0] > .35 && o.c[0] < .8).sort((a, b) => b.k - a.k); r.setProperty('--accent', list[0] && list[0].k > .06 ? list[0].h : '#3f6f66');
  }

  async function raster(url, N = 1000) {
    const i = new Image(); i.src = url; await i.decode(); let w = i.naturalWidth || 1000, h = i.naturalHeight || 1000; const k = N / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k));
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; let from = i; if (k < .5) { const m = document.createElement('canvas'); m.width = c.width * 2; m.height = c.height * 2; const y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(i, 0, 0, m.width, m.height); from = m; } x.drawImage(from, 0, 0, c.width, c.height);
    let img = x.getImageData(0, 0, c.width, c.height), x0 = c.width, y0 = c.height, x1 = -1, y1 = -1; for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) if (img.data[(y * c.width + q) * 4 + 3] > 127) { x0 = Math.min(x0, q); x1 = Math.max(x1, q); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) throw new Error('empty'); if (x1 - x0 < c.width * .9 || y1 - y0 < c.height * .9) { const d = document.createElement('canvas'), W = x1 - x0 + 1, H = y1 - y0 + 1, z = N / Math.max(W, H); d.width = Math.round(W * z); d.height = Math.round(H * z); const y = d.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, x0, y0, W, H, 0, 0, d.width, d.height); return { canvas: d, img: y.getImageData(0, 0, d.width, d.height) }; }
    return { canvas: c, img };
  }

  // The sun-path circle architects use: around is the compass, toward the middle is higher in the sky.
  function dial(get, set) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-60 -60 120 120'); s.setAttribute('class', 'dial'); s.setAttribute('tabindex', '0'); s.setAttribute('role', 'slider'); s.setAttribute('aria-label', tr('Sun position. Arrow keys move it.')); s.setAttribute('aria-valuemin', '0'); s.setAttribute('aria-valuemax', '90');
    // Midsummer, equinox and midwinter paths at 40 degrees north, with the top of the sheet as north.
    let path = ''; const lat = .698; for (const dec of [.409, 0, -.409]) { let d = ''; for (let h = -180; h <= 180; h += 5) { const H = h / 57.296, alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)); if (alt < 0) continue; const az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H)), r = 52 * (1 - alt / 1.5708); d += (d ? 'L' : 'M') + (Math.sin(az) * r).toFixed(1) + ' ' + (-Math.cos(az) * r).toFixed(1); } path += `<path d="${d}"/>`; }
    s.innerHTML = `<circle r="56" fill="var(--field,#0001)"/><g fill="none" stroke="currentColor" stroke-opacity=".28"><circle r="52"/><circle r="35"/><circle r="18"/><path d="M0-52V52M-52 0H52"/></g><g fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.2">${path}</g><line class="ry" stroke="var(--act)" stroke-width="2"/><rect x="-6" y="-6" width="12" height="12" rx="2" fill="currentColor"/><circle class="sn" r="9" fill="#ffc53d" stroke="var(--ink)" stroke-width="2.5"/>`;
    const sn = s.querySelector('.sn'), ry = s.querySelector('.ry'), draw = () => { const { az, alt } = get(), r = 52 * (1 - alt / 1.5708), x = Math.sin(az) * r, y = -Math.cos(az) * r; sn.setAttribute('cx', x); sn.setAttribute('cy', y); ry.setAttribute('x2', x); ry.setAttribute('y2', y); const d = Math.round(alt * 57.3); s.setAttribute('aria-valuenow', d); s.setAttribute('aria-valuetext', tr('{n} degrees high', { n: d })); };
    const at = e => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 120 - 60, y = (e.clientY - b.top) / b.height * 120 - 60, r = Math.min(47, Math.hypot(x, y)); set({ az: Math.atan2(x, -y), alt: Engine.clamp((1 - r / 52) * 1.5708, .14, 1.5) }); draw(); };
    s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); at(e); }); s.addEventListener('pointermove', e => { if (s.hasPointerCapture(e.pointerId)) at(e); });
    s.addEventListener('keydown', e => { const d = { ArrowLeft: [-.08, 0], ArrowRight: [.08, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (!d) return; e.preventDefault(); const c = get(); set({ az: c.az + d[0], alt: Engine.clamp(c.alt + d[1], .14, 1.5) }); draw(); });
    s.draw = draw; draw(); return s;
  }

  // The controls that sit on the stage. owner = true lets you write notes on pieces.
  function hands(root, stage, get, { owner = false, onNote } = {}) {
    let kind, mode = 'turn', used = false, loose = false; const canvas = stage.canvas; canvas.tabIndex = 0; canvas.setAttribute('role', 'img');
    const range = el('input', { type: 'range', id: 'lift', min: 0, max: 2, step: .01, value: 1 }), STOPS = ['Apart', 'Built', 'Flat'], stops = STOPS.map((k, i) => el('button', { type: 'button', onclick: () => go(2 - i) })), lift = el('div', { class: 'lift' }, range, el('div', {}, stops));
    const turn = el('button', { type: 'button', onclick: () => setMode('turn') }), pull = el('button', { type: 'button', onclick: () => setMode('pull') }), duo = el('div', { class: 'duo', role: 'group' }, turn, pull);
    const toss = el('button', { type: 'button', class: 'pill', onclick: () => { if (stage.whole()) { go(1); stage.scatter(); stage.setLift(1); } else stage.rebuild(); hush(); } }), walk = el('button', { type: 'button', class: 'pill', onclick: () => stage.inside ? stage.leave() : stage.enter() });
    const play = el('div', { class: 'play' }, duo, toss, walk), hint = el('div', { class: 'hint', role: 'status' }), note = el('div', { class: 'note', hidden: true }), dots = el('div'); root.append(dots, lift, hint, play, note);
    const go = v => { range.value = v; stage.setLift(+v); mark(); hush(); }, mark = () => { stops.forEach((b, i) => b.setAttribute('aria-pressed', Math.abs(range.value - (2 - i)) < .05)); range.setAttribute('aria-valuetext', tr(range.value < .5 ? 'Flat' : range.value < 1.5 ? 'Built' : 'Apart')); };
    const words = () => { stops.forEach((b, i) => { b.textContent = tr(STOPS[i]); }); range.setAttribute('aria-label', tr('Flat, built or apart')); turn.textContent = tr('Turn'); pull.textContent = tr('Pick up'); duo.setAttribute('aria-label', tr('What dragging does')); toss.textContent = tr(loose ? 'Put back' : 'Scatter'); walk.textContent = tr(stage.inside ? 'Step out' : 'Step inside'); tell(); };
    range.addEventListener('input', () => { stage.setLift(+range.value); mark(); hush(); });
    const setMode = m => { mode = stage.mode = m; turn.setAttribute('aria-pressed', m === 'turn'); pull.setAttribute('aria-pressed', m === 'pull'); tell(); }, hush = () => { if (!used) { used = true; setTimeout(() => hint.classList.add('off'), 900); } };
    const tell = () => { hint.textContent = tr(stage.inside ? 'Drag to look around. Press the floor to walk there.' : kind === 'pins' ? 'Run your pointer over the pins. Drag to turn.' : mode === 'pull' ? 'Drag a piece off. Let go near its place and it snaps back.' : 'Drag to turn. Press a piece to lift it.'); hint.classList.toggle('off', used && mode === 'turn' && !stage.inside); };
    canvas.addEventListener('pointerdown', () => { if (mode === 'turn' && !stage.inside) hush(); });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08], '+': [0, 0, .9], '=': [0, 0, .9], '-': [0, 0, 1.1] }[e.key]; if (k) { e.preventDefault(); if (stage.inside) { stage.inside.yaw -= k[0]; stage.inside.pitch += k[1]; stage.look(); stage.moved = 3; } else stage.nudge(...k); } if (e.key === 'Escape') { stage.inside ? stage.leave() : stage.pick(null); } });
    const meta = p => p.m2 ? tr('{n} m², measured from the drawing', { n: p.m2.toFixed(1) }) : '';
    const card = p => {
      note.replaceChildren(); const s = get(), n = p && s.notes[p.key]; if (!p || (!owner && !n && !p.m2)) { note.hidden = true; return; }
      if (owner) { const v = n || { title: '', text: '' }, save = () => onNote?.(p.key, { title: a.value, text: b.value }), a = el('input', { id: 'note-title', maxlength: 60, placeholder: tr(p.room ? 'Living room' : 'Name this piece'), oninput: save }), b = el('textarea', { id: 'note-text', maxlength: 400, rows: 2, placeholder: tr('What should people know about it?'), oninput: save }); a.value = v.title; b.value = v.text; note.append(el('label', {}, tr('Name'), a), el('label', {}, tr('Note others see'), b)); if (p.m2) note.append(el('p', { class: 'm', text: meta(p) })); }
      else { note.append(el('h2', { text: n?.title || tr(p.room ? 'Room' : 'Piece') })); if (n?.text) note.append(el('p', { text: n.text })); if (p.m2) note.append(el('p', { class: 'm', text: meta(p) })); }
      note.hidden = false; place();
    };
    const place = () => {
      const p = stage.picked; if (p && !note.hidden) { const [, y] = stage.spot(p), w = note.offsetWidth, h = note.offsetHeight; note.style.left = Engine.clamp(stage.edge(p) + 14, 12, stage.W - w - 12) + 'px'; note.style.top = Engine.clamp(y - h / 2, 12, stage.H - h - 76) + 'px'; }
      const s = get(), list = stage.inside || stage.liftTo < .5 ? [] : stage.parts.filter(q => q !== p && s.notes[q.key]?.title); while (dots.children.length < list.length) dots.append(el('i', { class: 'dot' })); while (dots.children.length > list.length) dots.lastChild.remove(); list.forEach((q, i) => { const [x, y] = stage.spot(q); dots.children[i].style.transform = `translate(${x}px,${y}px)`; });
    };
    stage.on.pick = card; stage.on.frame = place; stage.on.loose = l => { loose = l; toss.textContent = tr(l ? 'Put back' : 'Scatter'); }; stage.on.inside = i => { walk.textContent = tr(i ? 'Step out' : 'Step inside'); lift.hidden = i || !allow('lift'); toss.hidden = duo.hidden = i || kind === 'pins'; if (i) note.hidden = true; sync(); tell(); };
    const allow = k => owner || get().allow[k] !== false;
    const sync = () => { const s = get(); kind = s.build; const i = !!stage.inside; lift.hidden = i || !allow('lift'); duo.hidden = i || kind === 'pins' || !allow('pull'); toss.hidden = i || kind === 'pins' || kind === 'plan' || !allow('pull'); walk.hidden = kind !== 'plan' || !allow('inside'); canvas.setAttribute('aria-label', tr('{title}, a 3D piece. Arrow keys turn it, plus and minus zoom.', { title: s.title })); mark(); place(); };
    setMode('turn'); words(); return { sync, card, go, tell, words() { words(); if (!note.hidden) card(stage.picked); sync(); }, reset: () => { range.value = 1; mark(); note.hidden = true; loose = false; toss.textContent = tr('Scatter'); setMode('turn'); }, set owner(v) { owner = v; card(null); sync(); } };
  }

  // What customers may change, if you allow it.
  function choices(root, stage, get, set) {
    const box = el('div', { class: 'try' }); root.append(box); let d, pics;
    return {
      draw() {
        const s = get(), a = s.allow; box.replaceChildren(); if (a.finish.length > 1) { pics ||= stage.chips(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c22a63'); const f = el('div', { class: 'chips', role: 'group', 'aria-label': tr('Finish') }, a.finish.map(id => el('button', { type: 'button', 'data-id': id, title: tr(Engine.FINISHES[id].name), 'aria-pressed': s.finish === id, onclick: () => { set({ finish: id }); f.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); } }, el('img', { src: pics[id], alt: '' }), el('span', { text: tr(Engine.FINISHES[id].name) })))); box.append(f); }
        if (a.light) box.append(el('div', { class: 'sun' }, d = dial(() => get().sun, v => set({ sun: v })), el('span', { text: tr('Sun') }))); if (s.email) box.append(el('a', { class: 'pill', style: 'text-decoration:none', href: 'mailto:' + encodeURIComponent(s.email) + '?subject=' + encodeURIComponent(tr('About {title}', { title: s.title })) + '&body=' + encodeURIComponent(tr('I\'d like to talk about "{title}" in {finish}.', { title: s.title, finish: tr(Engine.FINISHES[s.finish].name).toLowerCase() }) + '\n\n'), text: tr('Ask about it') }));
      }, set hidden(v) { box.hidden = v; }
    };
  }

  // A finished customer page: read the piece stored in the page and open it.
  async function open(piece) {
    let s = { ...BASE, ...piece.s }; const app = document.getElementById('app'), canvas = el('canvas'), h = head(el('h1'), s.title), root = el('div', { class: 'stage' }, canvas, el('div', { class: 'bar' }, tongue()), el('div', { class: 'head' }, h, s.caption ? el('p', { text: s.caption }) : null)); app.replaceChildren(root); tint(s);
    let stage; try { stage = new Engine.Stage(canvas); } catch { root.append(el('p', { class: 'hint', text: tr('This piece needs WebGL, which is switched off in this browser. Try another browser or device.') })); return; }
    const { img } = await raster(piece.art), src = Engine.source(img), get = () => s, hd = hands(root, stage, get), ch = choices(root, stage, get, v => { s = { ...s, ...v }; stage.s = model(s); v.sun ? stage.sun(s.sun) : stage.dress(); }); src.reading(s); stage.build(model(s), src); hd.sync(); ch.draw(); stage.reveal(s.view); window.stage = stage; Words.on(() => { hd.words(); ch.draw(); });
  }

  return { el, BASE, PLAN, model, tint, raster, line, face, SPEECH, tongue, head, dial, hands, choices, open };
})();
