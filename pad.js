/* pad.js: the drawing sheet. Draw with a finger, pen or mouse, bring in a photo of a paper drawing, or point the camera at one.
   The sheet tells the studio about every change, and the model rises from it. */
const Pad = (() => {
  const { el } = Viewer, tr = Words.t, WHITE = '#ffffff', LONG = 1000;
  const INKS = [['Ink', '#2a2033'], ['Pink', '#ef4e82'], ['Orange', '#f5863a'], ['Yellow', '#f9c93d'], ['Green', '#2f9e6b'], ['Blue', '#2f74dd'], ['Sky', '#84cdee'], ['Lilac', '#b396ee']], SIZES = [14, 28, 54];
  const num = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], pack = h => { const [r, g, b] = num(h); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
  const blank = () => ({ w: 1000, h: 750, ops: [], under: null, inks: [] });

  // ---------- marks on the sheet ----------
  // A mark is one of: a stroke { c, r, p: [x, y, x, y] }, a fill { f: [x, y], c }, or colouring-in { a: seed }.
  function stroke(x, op, from = 0) {
    const p = op.p, n = p.length / 2; x.strokeStyle = x.fillStyle = op.c; x.lineWidth = op.r * 2; x.lineCap = x.lineJoin = 'round';
    if (n === 1) { x.beginPath(); x.arc(p[0], p[1], op.r, 0, 6.2832); x.fill(); return; }
    x.beginPath(); let i = Math.max(1, from), X = i === 1 ? p[0] : (p[i * 2 - 2] + p[i * 2 - 4]) / 2, Y = i === 1 ? p[1] : (p[i * 2 - 1] + p[i * 2 - 3]) / 2; x.moveTo(X, Y);
    for (; i < n; i++) { const a = p[i * 2 - 2], b = p[i * 2 - 1]; x.quadraticCurveTo(a, b, (a + p[i * 2]) / 2, (b + p[i * 2 + 1]) / 2); } x.lineTo(p[n * 2 - 2], p[n * 2 - 1]); x.stroke();
  }
  // Spreads from one spot over everything of the same colour, and a hair under the lines around it.
  function flood(px, w, h, at, colour) {
    const v = new Uint32Array(px.data.buffer), from = v[at], to = pack(colour); if (from === to) return false; const r = from & 255, g = from >> 8 & 255, b = from >> 16 & 255, like = c => Math.abs((c & 255) - r) + Math.abs((c >> 8 & 255) - g) + Math.abs((c >> 16 & 255) - b) < 60;
    const st = [at], got = new Uint8Array(w * h); got[at] = 1; for (let q = 0; q < st.length; q++) { const i = st[q], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < v.length && !got[j] && like(v[j])) { got[j] = 1; st.push(j); } }
    for (const i of st) { v[i] = to; const x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < v.length && !got[j]) v[j] = to; } return true;
  }
  function colourIn(px, w, h, seed, taken) {
    const v = new Uint32Array(px.data.buffer), open = new Uint8Array(w * h); for (let i = 0; i < v.length; i++) open[i] = (v[i] & 0xffffff) === 0xffffff ? 1 : 0; const pc = Trace.pieces(open, w, h), first = new Int32Array(pc.list.length).fill(-1); for (let i = 0; i < v.length; i++) if (pc.id[i] && first[pc.id[i]] < 0) first[pc.id[i]] = i;
    const list = pc.list.map((p, k) => p && !p.rim && p.area > 24 ? { k, a: p.area } : null).filter(Boolean).sort((a, b) => b.a - a.a), free = INKS.slice(1).map(k => k[1]).filter(c => !taken.includes(c)), warm = free.length > 2 ? free : INKS.slice(1).map(k => k[1]), step = warm.length % 3 ? 3 : 2; return list.map((o, i) => { const c = warm[(i * step + seed) % warm.length]; flood(px, w, h, first[o.k], c); return c; });
  }

  /* on.change(final): the sheet changed. on.fresh(): start another drawing. on.cancel(): the photo or camera was not wanted. */
  function create(on) {
    let pad = blank(), base = null, tool = 'pen', ink = 0, size = 1, redo = [], live = null, mode = 'draw', shot = null, corners = null, pick = .5, cam = null, view = {}, seed = 0, used = [];
    const canvas = el('canvas', { class: 'ink', 'aria-label': tr('Drawing sheet'), role: 'img' }), x = canvas.getContext('2d', { willReadFrequently: true }), rest = el('canvas');

    // ---------- the sheet itself ----------
    function apply(op) {
      if (op.p) { stroke(x, op); if (op.c !== WHITE) note(op.c); return true; }
      const px = x.getImageData(0, 0, pad.w, pad.h); let ok; if (op.f) { ok = flood(px, pad.w, pad.h, op.f[1] * pad.w + op.f[0], op.c); if (ok) under(op.c); } else { const got = colourIn(px, pad.w, pad.h, op.a, used); ok = got.length; got.forEach(under); } if (ok) x.putImageData(px, 0, 0); return ok;
    }
    // Lines stack in the order they were drawn. Fills slip in underneath, so an eye or a window drawn in ink stays on top.
    const note = c => { if (!used.includes(c)) used.push(c); }, under = c => { if (!used.includes(c)) used.unshift(c); };
    function repaint() { if (canvas.width !== pad.w || canvas.height !== pad.h) { canvas.width = pad.w; canvas.height = pad.h; } x.fillStyle = WHITE; x.fillRect(0, 0, pad.w, pad.h); used = pad.inks.slice(); if (base) x.drawImage(base, 0, 0, pad.w, pad.h); for (const op of pad.ops) apply(op); canvas.style.aspectRatio = pad.w + '/' + pad.h; }
    async function open(p) { stop(); pad = p ? { ...blank(), ...p, ops: p.ops.slice() } : blank(); base = null; redo = []; mode = 'draw'; shot = null; if (pad.under) { base = new Image(); base.src = pad.under; await base.decode(); } repaint(); }
    const commit = op => { pad.ops.push(op); redo = []; sync(); on.change(true); };
    const undo = () => { if (!pad.ops.length) return; redo.push(pad.ops.pop()); repaint(); sync(); on.change(true); }, again = () => { if (!redo.length) return; const op = redo.pop(); pad.ops.push(op); apply(op); sync(); on.change(true); };

    // ---------- drawing ----------
    const spot = e => { const b = canvas.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * pad.w), Math.round((e.clientY - b.top) / b.height * pad.h)]; };
    canvas.addEventListener('pointerdown', e => {
      if (mode !== 'draw' || live || e.button > 0) return; e.preventDefault(); const p = spot(e); say('');
      if (tool === 'fill') { const op = { f: [Engine.clamp(p[0], 0, pad.w - 1), Engine.clamp(p[1], 0, pad.h - 1)], c: INKS[ink][1] }; if (apply(op)) commit(op); return; }
      canvas.setPointerCapture(e.pointerId); rest.width = pad.w; rest.height = pad.h; rest.getContext('2d').drawImage(canvas, 0, 0); live = { id: e.pointerId, op: { c: tool === 'erase' ? WHITE : INKS[ink][1], r: SIZES[size] / 2 * (tool === 'erase' ? 1.6 : 1), p } }; stroke(x, live.op); if (tool !== 'erase') note(live.op.c); on.change(false);
    });
    canvas.addEventListener('pointermove', e => {
      if (!live || e.pointerId !== live.id) return; const p = live.op.p, had = p.length / 2; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [a, b] = spot(q), n = p.length; if (Math.hypot(a - p[n - 2], b - p[n - 1]) > 3) p.push(a, b); }
      if (p.length / 2 > had) { stroke(x, live.op, had - 1); on.change(false); }
    });
    // On lifting, the stroke is drawn once more in a single pass, so its edge is clean.
    const lift = e => { if (!live || e.pointerId !== live.id) return; const op = live.op; live = null; x.drawImage(rest, 0, 0); stroke(x, op); commit(op); }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);

    // ---------- a photo of a paper drawing ----------
    const shrink = (src, w, h, long) => { const k = Math.min(1, long / Math.max(w, h)), c = el('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const y = c.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(src, 0, 0, c.width, c.height); return { canvas: c, img: y.getImageData(0, 0, c.width, c.height) }; };
    const toCanvas = im => { const c = el('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').putImageData(new ImageData(im.data, im.width, im.height), 0, 0); return c; };
    function read(long) { const { img } = shot, [w, h] = Paper.size(corners, img.width, img.height, long); return Paper.clean(Paper.flatten(img, corners, w, h), { pick }); }
    async function photo(file) {
      const url = URL.createObjectURL(file), i = new Image(); i.src = url; try { await i.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
      stop(); shot = shrink(i, i.naturalWidth, i.naturalHeight, 1600); const found = Paper.find(shrink(i, i.naturalWidth, i.naturalHeight, 340).img); corners = found || Paper.whole.map(([a, b]) => [a ? .97 : .03, b ? .97 : .03]); mode = 'photo'; pick = .5;
      return found ? 'Check the corners sit on the edges of the paper, then use it.' : 'Drag the four corners to the edges of the paper.';
    }
    function preview() { const r = read(460); show(r); on.change(false); return r; }
    // While you line up a photo or the camera, the sheet already holds what was read, so the model shows it.
    function show(r) { const c = toCanvas(r.img); pad.w = c.width; pad.h = c.height; canvas.width = c.width; canvas.height = c.height; x.drawImage(c, 0, 0); used = r.colours.slice(); }
    function keep() { say('Reading the drawing…'); setTimeout(() => { const r = read(LONG), c = toCanvas(r.img); if (!r.colours.length) { say('No lines were found. Move the slider toward faint lines, or take the photo in better light.'); return; } stop(); base = c; pad = { w: c.width, h: c.height, ops: [], under: c.toDataURL('image/png'), inks: r.colours.slice() }; redo = []; mode = 'draw'; shot = null; repaint(); draw(); say('Now draw on it, or press Colour in.'); on.change(true); }, 30); }

    // ---------- the camera, where the browser allows it ----------
    // Inside Claude the person allows the camera for this page once, and some of Claude's own views never have one. known holds what Claude last said.
    const LENS = { width: { ideal: 1920 }, height: { ideal: 1080 } }, media = () => navigator.mediaDevices, ASKED = 'maquette.camera', desk = () => matchMedia('(pointer: fine)').matches; let known = null, sure = false, cams = [];
    const hasCamera = () => self.isSecureContext && !!media()?.getUserMedia && (self.claude ? !!known && known !== 'unavailable' : self.top === self);
    async function checkCamera() {
      if (!self.claude?.use) return hasCamera(); const get = n => Promise.resolve(self.claude.use(n)).catch(() => null), p = await get('permissions'); let s = null; try { s = await p?.state?.('camera'); } catch {}
      // No answer: a computer can still ask, and says so if it is refused. Claude's phone apps never have a camera.
      sure = !!s; known = s || (desk() ? 'prompt' : 'unavailable'); return hasCamera();
    }
    // Claude reloads the page once the camera is allowed. True just after that, so the studio can say it is ready.
    function justAllowed() { try { const t = +localStorage.getItem(ASKED); localStorage.removeItem(ASKED); return (known === 'granted' || !sure && known === 'prompt') && Date.now() - t < 120000; } catch { return false; } }
    async function ask() {
      const first = known; if (self.claude && first !== 'granted') try { localStorage.setItem(ASKED, Date.now()); } catch {}
      try { const s = await media().getUserMedia({ video: { facingMode: 'environment', ...LENS }, audio: false }); try { localStorage.removeItem(ASKED); } catch {} return s; }
      catch (e) {
        if (e.name === 'NotFoundError') throw new Error('No camera was found on this device.'); if (!self.claude) throw new Error('The camera is switched off for this page. Allow it in your browser settings, or take a photo instead.');
        setTimeout(() => { try { localStorage.removeItem(ASKED); } catch {} }, 4000);        // still here, so nothing was reloaded
        await checkCamera(); if (first !== 'granted' && known === 'granted') throw new Error('Getting the camera ready…');
        throw new Error(known === 'granted' ? 'Claude allows the camera, but this computer or browser is blocking it. Check its camera settings, or take a photo instead.' : 'The camera is switched off here. Turn it on under Permissions in this page’s menu, or take a photo instead.');
      }
    }
    const aim = () => desk() ? 'Hold your drawing up to the camera so the whole sheet shows.' : 'Point at the drawing so the whole sheet shows.';
    async function watch(stream) {
      stop(); const v = el('video', { playsinline: true, muted: true, 'aria-label': tr('Live camera') }); v.muted = true; v.srcObject = stream; await v.play().catch(() => {}); mode = 'camera'; cam = { v, stream, last: null, built: null, q: null, still: 0, lost: 0, timer: 0 }; corners = null; shot = null; pick = .5; look(); await count(); return aim();
    }
    // A computer often has a second camera, such as a phone above the desk.
    async function count() { try { cams = (await media().enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { cams = []; } if (view.swap) view.swap.hidden = !(desk() && cams.length > 1); }
    media()?.addEventListener?.('devicechange', () => { if (cam) count(); });
    async function swap() {
      const c = cam; if (!c || c.busy || cams.length < 2) return; c.busy = true; const now = c.stream.getVideoTracks()[0]?.getSettings().deviceId, to = cams[(cams.findIndex(d => d.deviceId === now) + 1) % cams.length]; let s;
      try { s = await media().getUserMedia({ video: { deviceId: { exact: to.deviceId }, ...LENS }, audio: false }); } catch { c.busy = false; say('That camera could not be opened.'); return; }
      if (cam !== c) { s.getTracks().forEach(t => t.stop()); return; } c.stream.getTracks().forEach(t => t.stop()); c.stream = s; c.v.srcObject = s; await c.v.play().catch(() => {}); c.q = c.last = c.built = null; c.still = c.lost = 0; c.busy = false; shot = null; outline(); say(aim());
    }
    function look() {
      const c = cam; if (!c) return; c.timer = setTimeout(look, 170); if (!c.v.videoWidth || document.hidden) return; const w = c.v.videoWidth, h = c.v.videoHeight, q = Paper.find(shrink(c.v, w, h, 260).img), moved = q && c.q ? Math.max(...q.map((p, i) => Math.hypot(p[0] - c.q[i][0], p[1] - c.q[i][1]))) : 1;
      if (!q) { c.still = 0; if (++c.lost > 6) { c.q = null; outline(); say('Looking for the paper. A darker table helps.'); } return; } c.lost = 0; c.q = c.q && moved < .05 ? c.q.map((p, i) => [p[0] * .6 + q[i][0] * .4, p[1] * .6 + q[i][1] * .4]) : q; outline();
      if (moved > .025) { c.still = 0; return; } shot = shrink(c.v, w, h, 1280); corners = c.q; const [W, H] = Paper.size(corners, w, h, 420), flat = Paper.flatten(shot.img, corners, W, H, .012);
      // A moving hand changes the picture from one look to the next. Wait for two that agree.
      const small = c.last && (c.last.width !== W || c.last.height !== H) ? 1 : Paper.change(c.last, flat); c.last = flat; if (small > .012) { c.still = 0; say('Watching. Take your hand away to see it rise.'); return; } if (++c.still < 2) return;
      const r = Paper.clean(flat, { pick }); if (c.built && Paper.change(c.built, r.img) < .004) return; c.built = r.img; say(r.colours.length ? '' : 'The sheet is blank. Start drawing.'); show(r); on.change(false);
    }
    // what the camera sees now, as it is: a house is read from the whole picture
    const frame = async () => { const v = cam?.v; if (!v?.videoWidth || !cam.q) return null; const c = el('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); return b && new File([b], '', { type: 'image/jpeg' }); };
    function outline() { const s = view.poly; if (s) s.setAttribute('points', cam?.q ? cam.q.map(p => p[0] * 100 + ',' + p[1] * 100).join(' ') : ''); }
    function stop() { if (!cam) return; clearTimeout(cam.timer); cam.stream.getTracks().forEach(t => t.stop()); cam.v.srcObject = null; cam = null; }

    // ---------- the controls ----------
    // A message is kept as its English key, or as a function that makes a button, so it can be said again in the other language.
    let said = []; const say = (...t) => { said = t; if (view.msg) view.msg.replaceChildren(...t.map(k => typeof k === 'function' ? k() : tr(k))); }, svg = (d, more = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d.split('|').map(p => `<path d="${p}"/>`).join('')}${more}</svg>`;
    const ICON = { pen: svg('M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.500a2.100 2.100 0 0 1 0 3L8.500 19 4 20Z'), fill: svg('M11 3 4 10a2 2 0 0 0 0 2.800l5.200 5.200a2 2 0 0 0 2.800 0l7-7L9.500 1.500|M4 11.500h14.500', '<path d="M20.500 15s2 2.400 2 3.800a2 2 0 0 1-4 0c0-1.400 2-3.800 2-3.800Z" fill="currentColor"/>'), erase: svg('M9 20h11|M5.500 16.500 4 15a2 2 0 0 1 0-2.800L12.700 3.500a2 2 0 0 1 2.800 0l4.500 4.500a2 2 0 0 1 0 2.800L11 20H9l-3.500-3.500Z|M8.500 8 16 15.500'), undo: svg('M8 5 4 9l4 4|M4 9h9.500a5.500 5.500 0 0 1 0 11H9'), auto: svg('M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900L12 3Z|M19 16v5M16.500 18.500h5'), fresh: svg('M6 3h8l5 5v13H6V3Z|M14 3v5h5') };
    const btn = (id, label, run, icon, more = {}) => el('button', { type: 'button', id: 'pad-' + id, onclick: run, ...more }, el('span', { svg: icon }), el('b', { text: tr(label) }));
    function sync() { if (mode !== 'draw' || !view.tools) return; for (const t of ['pen', 'fill', 'erase']) view.tools[t].setAttribute('aria-pressed', String(tool === t)); view.tools.undo.disabled = !pad.ops.length; view.tools.fresh.disabled = !pad.ops.length && !pad.under; view.inks.forEach((b, i) => b.setAttribute('aria-checked', String(i === ink))); const d = view.tools.size.querySelector('i'); d.style.width = d.style.height = [7, 12, 19][size] + 'px'; view.tools.size.setAttribute('aria-label', tr('Line width: ' + ['thin', 'medium', 'thick'][size])); }
    function draw() {
      const root = view.root; if (!root) return; document.body.dataset.pad = mode; view = { root, msg: el('p', { class: 'msg', role: 'status' }) }; const sheet = el('div', { class: 'sheet' });
      if (mode === 'draw') {
        view.inks = INKS.map(([n, c], i) => el('button', { type: 'button', role: 'radio', 'aria-label': tr(n), title: tr(n), style: 'background:' + c, onclick: () => { ink = i; if (tool === 'erase') tool = 'pen'; sync(); } }));
        const set = t => () => { tool = t; sync(); }, T = view.tools = { pen: btn('pen', 'Pen', set('pen'), ICON.pen), fill: btn('fill', 'Fill', set('fill'), ICON.fill), erase: btn('erase', 'Erase', set('erase'), ICON.erase), size: el('button', { type: 'button', id: 'pad-size', onclick: () => { size = (size + 1) % 3; if (tool === 'fill') tool = 'pen'; sync(); } }, el('span', {}, el('i')), el('b', { text: tr('Size') })), undo: btn('undo', 'Undo', undo, ICON.undo), auto: btn('auto', 'Colour in', () => { const last = pad.ops[pad.ops.length - 1]; if (last?.a !== undefined) { pad.ops.pop(); repaint(); } const op = { a: seed++ % 7 }; if (apply(op)) { commit(op); say('Press it again for other colours.'); } else { sync(); say('Draw a closed shape first, such as a circle.'); } }, ICON.auto), fresh: btn('fresh', 'New', () => on.fresh(), ICON.fresh) };
        sheet.append(canvas); root.replaceChildren(sheet, view.msg, el('div', { class: 'inks', role: 'radiogroup', 'aria-label': tr('Colour') }, view.inks), el('div', { class: 'tools' }, Object.values(T))); sync();
      } else {
        const home = mode === 'camera' && document.body.classList.contains('homeward'), faint = el('input', { type: 'range', id: 'pad-pick', min: 0, max: 1, step: .05, oninput: () => { pick = +faint.value; faint.style.setProperty('--p', pick * 100 + '%'); if (mode === 'photo') soon(); else if (cam) cam.built = null; } }); faint.value = pick; faint.style.setProperty('--p', pick * 100 + '%');
        const frame = el('div', { class: 'frame' }, mode === 'photo' ? shot.canvas : cam.v, el('span', { class: 'net', svg: '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="" vector-effect="non-scaling-stroke"/></svg>' })); view.poly = frame.querySelector('polygon'); sheet.append(frame); const fitTo = (w, h) => frame.style.setProperty('--r', w / h);
        if (mode === 'photo') { fitTo(shot.canvas.width, shot.canvas.height); grips(frame); } else { const f = () => cam && fitTo(cam.v.videoWidth || 16, cam.v.videoHeight || 9); cam.v.addEventListener('resize', f); f(); outline(); }
        root.replaceChildren(sheet, view.msg, el('label', { class: 'faint' }, el('span', { text: tr('Bold lines only') }), faint, el('span', { text: tr('Faint lines too') })), el('div', { class: 'two' }, el('button', { type: 'button', class: 'btn', text: tr(mode === 'photo' ? 'Cancel' : 'Stop camera'), onclick: () => { stop(); mode = 'draw'; shot = null; on.cancel(); } }), mode === 'camera' ? view.swap = el('button', { type: 'button', class: 'btn', id: 'pad-swap', text: tr('Switch camera'), hidden: !(desk() && cams.length > 1), onclick: swap }) : null, el('button', { type: 'button', class: 'btn main', text: tr(home ? 'Build the house' : 'Use this drawing'), onclick: () => { if (home) { on.house(); return; } if (mode === 'camera') { if (!shot) { say('Hold steady until the model appears.'); return; } cam.v.pause(); } keep(); } })));
      }
    }
    let wait = 0; const soon = () => { if (wait) return; wait = setTimeout(() => { wait = 0; if (mode === 'photo') preview(); }, 90); };
    function grips(frame) {
      const names = ['Top left', 'Top right', 'Bottom right', 'Bottom left'], place = () => { list.forEach((g, i) => { g.style.left = corners[i][0] * 100 + '%'; g.style.top = corners[i][1] * 100 + '%'; }); view.poly.setAttribute('points', corners.map(p => p[0] * 100 + ',' + p[1] * 100).join(' ')); };
      const list = names.map((n, i) => { const g = el('button', { type: 'button', class: 'grip', 'aria-label': tr(n + ' corner of the paper. Arrow keys move it.') }), to = (a, b) => { corners[i] = [Engine.clamp(a, 0, 1), Engine.clamp(b, 0, 1)]; place(); soon(); }; let off = null; g.addEventListener('pointerdown', e => { e.preventDefault(); g.focus(); g.setPointerCapture(e.pointerId); const b = frame.getBoundingClientRect(); off = [corners[i][0] - (e.clientX - b.left) / b.width, corners[i][1] - (e.clientY - b.top) / b.height]; }); g.addEventListener('pointermove', e => { if (!off) return; const b = frame.getBoundingClientRect(); to((e.clientX - b.left) / b.width + off[0], (e.clientY - b.top) / b.height + off[1]); }); for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { off = null; }); g.addEventListener('keydown', e => { const k = { ArrowLeft: [-.005, 0], ArrowRight: [.005, 0], ArrowUp: [0, -.005], ArrowDown: [0, .005] }[e.key]; if (k) { e.preventDefault(); to(corners[i][0] + k[0], corners[i][1] + k[1]); } }); return g; }); frame.append(...list); place();
    }

    return {
      canvas, open, undo, redo: again, photo, ask, watch, frame, stop, hasCamera, checkCamera, justAllowed, say, preview,
      mount(root) { view = { root }; draw(); }, draw,
      // The same sheet, photo or camera again, in the language just chosen.
      words() { if (live) lift({ pointerId: live.id }); canvas.setAttribute('aria-label', tr('Drawing sheet')); const m = said; draw(); cam?.v.setAttribute('aria-label', tr('Live camera')); cam?.v.play().catch(() => {}); say(...m); }, get data() { return { w: pad.w, h: pad.h, ops: pad.ops, under: pad.under, inks: pad.inks }; }, get mode() { return mode; }, get empty() { return mode === 'draw' && !pad.ops.length && !pad.under; }, get busy() { return !!live; }, order: () => [WHITE, ...used],
      picture(long) { const k = Math.min(1, long / Math.max(canvas.width, canvas.height)); if (k === 1) return { canvas, img: x.getImageData(0, 0, canvas.width, canvas.height) }; return shrink(canvas, canvas.width, canvas.height, long); },
    };
  }
  return { create, blank, INKS };
})();
