/* begin.js: opens the first house as soon as what a house needs has arrived. The menu, the reader and the studio follow a moment
   later; app.js then takes over what is standing here. It also opens houses that come from elsewhere: a file, a saved web page,
   or a link to one house on this site. */

// Whatever comes from other people is taken apart here and only handed on when every piece of it has the shape it should have.
// What goes wrong has a reason: 'damaged' (cut short or changed on the way), 'strange' (not a house), 'big', or 'newer' (made by a later Maquette)
const Parcel = (() => {
  const MOST = 260e6, no = why => { throw Object.assign(new Error(why), { parcel: why }); }, is = c => { if (!c) no('strange'); };

  // ---------- unpacking, also where the browser has no unpacker of its own ----------
  const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  function inflate(src, cap = MOST, i = 0) {
    let out = new Uint8Array(Math.min(cap, Math.max(1024, (src.length - i) * 5))), o = 0, bits = 0, n = 0, end = 0;
    const room = k => { if (o + k <= out.length) return; if (o + k > cap) no('big'); const q = new Uint8Array(Math.min(cap, Math.max(out.length * 2, o + k))); q.set(out); out = q; };
    const take = k => { while (n < k) { if (i >= src.length) no('damaged'); bits |= src[i++] << n; n += 8; } const v = bits & (1 << k) - 1; bits >>>= k; n -= k; return v; };
    const tree = L => { const c = new Uint16Array(16), at = new Uint16Array(17), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let l = 1; l < 16; l++) at[l + 1] = at[l] + c[l]; L.forEach((l, k) => { if (l) s[at[l]++] = k; }); return { c, s }; };
    const sign = t => { let code = 0, first = 0, at = 0; for (let l = 1; l < 16; l++) { code |= take(1); const c = t.c[l]; if (code - c < first) { const s = t.s[at + code - first]; if (s === undefined) no('damaged'); return s; } at += c; first = first + c << 1; code <<= 1; } no('damaged'); };
    while (!end) {
      end = take(1); const kind = take(2); if (kind === 3) no('damaged');
      if (!kind) { bits = n = 0; const l = src[i] | src[i + 1] << 8; if (i + 4 + l > src.length || (l ^ 0xffff) !== (src[i + 2] | src[i + 3] << 8)) no('damaged'); i += 4; room(l); out.set(src.subarray(i, i + l), o); o += l; i += l; continue; }
      let A, B; if (kind === 1) { A = tree(Array.from({ length: 288 }, (_, k) => k < 144 ? 8 : k < 256 ? 9 : k < 280 ? 7 : 8)); B = tree(new Array(30).fill(5)); }
      else { const a = take(5) + 257, b = take(5) + 1, c = take(4) + 4, q = new Array(19).fill(0), L = []; for (let k = 0; k < c; k++) q[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][k]] = take(3); const t = tree(q); while (L.length < a + b) { const s = sign(t); if (s < 16) { L.push(s); continue; } const v = s === 16 ? L[L.length - 1] : 0; if (v === undefined) no('damaged'); for (let k = s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7); k; k--) L.push(v); } if (L.length > a + b) no('damaged'); A = tree(L.slice(0, a)); B = tree(L.slice(a)); }
      for (;;) { const s = sign(A); if (s < 256) { room(1); out[o++] = s; continue; } if (s === 256) break; const k = s - 257; if (k > 28) no('damaged'); let l = LEN[k] + take(LX[k]); const f = sign(B); if (f > 29) no('damaged'); const d = FAR[f] + take(f < 4 ? 0 : (f >> 1) - 1); if (d > o) no('damaged'); room(l); for (; l; l--, o++) out[o] = out[o - d]; }
    }
    return out.subarray(0, o);
  }
  async function unzip(a) {
    if (typeof DecompressionStream === 'undefined') { let i = 10; const f = a[3]; if (a[2] !== 8 || a.length < 18) no('damaged'); if (f & 4) i += 2 + (a[i] | a[i + 1] << 8); for (const b of [8, 16]) if (f & b) { while (i < a.length && a[i]) i++; i++; } if (f & 2) i += 2; const out = inflate(a, MOST, i), e = a.length - 4; if ((a[e] | a[e + 1] << 8 | a[e + 2] << 16 | a[e + 3] << 24) >>> 0 !== out.length) no('damaged'); return out; }
    const L = []; let n = 0; try { const r = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(); for (;;) { const q = await r.read(); if (q.done) break; n += q.value.length; if (n > MOST) { r.cancel().catch(() => {}); no('big'); } L.push(q.value); } } catch (e) { no(e.parcel || 'damaged'); } const out = new Uint8Array(n); n = 0; for (const q of L) { out.set(q, n); n += q.length; } return out;
  }
  // bytes as letters that every chat app leaves alone, and back
  const letters = a => { let s = ''; for (let i = 0; i < a.length; i += 8190) s += String.fromCharCode(...a.subarray(i, i + 8190)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const bytes = t => { let s; try { s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); } catch { no('damaged'); } const a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; };

  // ---------- checking ----------
  let left = 0; // how many more values may come: a house has some ten thousand
  function tidy(v, deep = 0) {
    if (--left < 0 || deep > 14) no('big'); if (typeof v === 'number') { is(Number.isFinite(v) && Math.abs(v) < 1e13); return v; } if (typeof v === 'string') { if (v.length > 4e7) no('big'); return v; } if (v === null || typeof v === 'boolean') return v; is(typeof v === 'object');
    if (Array.isArray(v)) return v.map(q => tidy(q, deep + 1)); const o = {}; for (const k of Object.keys(v)) if (!(k in o) && k.length < 90) o[k] = tidy(v[k], deep + 1); return o;
  }
  const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), N = (v, a, b = -a) => is(typeof v === 'number' && v >= b && v <= a), list = (v, most, f, least = 0) => { is(Array.isArray(v) && v.length >= least && v.length <= most); v.forEach(f); }, some = (v, ...a) => { if (v != null) list(v, ...a); }, thing = v => is(v && typeof v === 'object' && !Array.isArray(v));
  const words = (t, most) => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f\u2028-\u202e\u2066-\u2069]+/g, ' ').slice(0, most) : '', pic = (t, most = 9e5) => typeof t === 'string' && t.length < most && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(t) ? t : '', plainWord = t => typeof t === 'string' && /^[a-z][\w.-]{0,30}$/i.test(t) && !(t in {});
  function plan(D) {
    thing(D); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const P = p => { list(p, 2, v => N(v, 1000), 2); a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }, ring = r => list(r, 6000, P, 3), poly = p => list(p, 600, ring, 1), at = q => { thing(q); P([q.x, q.y]); }, five = g => { list(g, 5, v => N(v, 1000), 5); P([g[0], g[1]]); P([g[2], g[3]]); };
    const names = o => { some(o.names, 60, (q, i, L) => { if (typeof q === 'string') { L[i] = words(q, 60); return; } thing(q); q.s = words(q.s, 60); if (q.p != null) P(q.p); }); if (o.kinds != null) { list(o.kinds, 60, () => {}); if (!o.kinds.every(k => own(Fit.EN, k))) o.kinds = o.kinds.filter(k => own(Fit.EN, k)); } }, gate = q => { thing(q); P(q.h); P(q.s); P(q.o); }, called = q => { if (q.id != null && !(typeof q.id === 'string' && Ids.ID.test(q.id))) delete q.id; }, sides = o => some(o.rooms, 2, i => is(Number.isInteger(i) && i >= -1 && i < 2000));
    if (D.ground != null) N(D.ground, 60); list(D.floors, 40, f => {
      thing(f); if (f.name != null) f.name = words(f.name, 80); N(f.rank, 99, -20); N(f.z, 400); N(f.h, 40, .5); list(f.walls, 5000, poly); list(f.foot, 300, poly, 1);
      list(f.wins, 3000, w => { thing(w); five(w.g); is(!w.k || plainWord(w.k)); sides(w); }); list(f.doors, 3000, o => { thing(o); five(o.g); list(o.leaves, 4, gate); sides(o); is(!o.k || plainWord(o.k)); });
      const box0 = q => { if (q.box0 != null) list(q.box0, 4, v => N(v, 1000), 4); }; list(f.rooms, 1500, r => { thing(r); called(r); box0(r); poly(r.p); N(r.m2, 1e5, 0); names(r); }); some(f.gone, 60, g => { thing(g); is(Ids.ID.test(g.id)); box0(g); ring(g.p); if (g.by != null) { is(Ids.ID.test(g.by)); ring(g.was); } }); some(f.terr, 500, t => { thing(t); called(t); poly(t.p); N(t.m2, 1e5, 0); names(t); some(t.lines, 5000, l => list(l, 4, v => N(v, 1000), 4)); }); list(f.stairs, 60, s => { thing(s); list(s.t, 400, ring); });
      some(f.lifts, 60, l => { thing(l); list(l.box, 4, v => N(v, 1000), 4); if (l.door) { thing(l.door); P(l.door.a); P(l.door.b); } }); some(f.voids, 300, poly);
      some(f.items, 6000, o => { at(o); called(o); is(plainWord(o.k)); N(o.w ?? 1, 80, 0); N(o.d ?? 1, 80, 0); N(o.h ?? 1, 40, 0); N(o.a ?? 0, 1000); if (o.poly) ring(o.poly); for (const k of ['seats', 'bowls', 'hobs']) some(o[k], 80, q => { thing(q); N(q.x, 1000); N(q.y, 1000); }); });
      some(f.ink, 6, t => is(typeof t === 'string' && /^[\w+/]*={0,2}$/.test(t))); if (f.pic) { thing(f.pic); is(Number.isInteger(f.pic.i) && f.pic.i >= 0 && f.pic.i < 60); N(f.pic.k, 100, 1e-6); N(f.pic.a ?? 0, 1000); list(f.pic.o, 2, v => N(v, 1e5), 2); }
    }, 1);
    const s = D.site; if (s != null) { thing(s); ring(s.edge); list(s.gates, 60, gate); list(s.zones, 3000, z => { thing(z); poly(z.p); names(z); is(!z.k || plainWord(z.k)); }); list(s.trees, 5000, t => { at(t); N(t.r, 60, 0); }); list(s.rocks, 5000, ring); N(s.north ?? 0, 1000); }
    is(c - a < 260 && d - b < 260); return D;
  }
  const styled = k => typeof k === 'string' && Styles.LIST.some(s => s.key === k), WHERE = /^[\w.]{1,30}(@[\w:.-]{1,70}|#[\w:.-]{1,70}(\/chair)?)?$/;
  // what somebody chose: only finishes and designs this app knows
  function chosen(m) {
    const r = { parts: {}, faces: {} }; if (m == null) return r; thing(m); let n = 0; for (const [k, v] of Object.entries(m.parts || {})) if (++n < 4000 && /^[\w.]{1,30}:[\w:.-]{1,60}(\/chair)?$/.test(k) && !(k in {}) && v && typeof v === 'object') { const p = k.startsWith('pic:'), st = p && (v.st === '' || styled(v.st)) ? { st: v.st } : null; if (v.none) r.parts[k] = { none: 1, ...st }; else if (p ? plainWord(v.form) && (typeof Hang === 'undefined' || Hang.BY.has(v.form)) : styled(v.form)) r.parts[k] = { form: v.form, ...st }; }
    for (const [k, v] of Object.entries(m.faces || {})) { const [a, b] = String(v).split('/'); if (++n < 8000 && WHERE.test(k) && !(k in {}) && Styles.SLOTS.includes(k.split(/[@#]/)[0]) && (own(Mine.FIN, v) || styled(a) && Styles.SLOTS.includes(b))) r.faces[k] = v; } return r;
  }
  const version = v => { thing(v); is(styled(v.style)); return { style: v.style, mine: v.mine == null ? null : chosen(v.mine) }; };
  function house(q) {
    thing(q); const r = {}; for (const k of Object.keys(q)) if (['number', 'boolean'].includes(typeof q[k]) || plainWord(q[k])) r[k] = q[k]; for (const k of ['id', 'sample', 'quiet', 'link', 'linked', 'papers']) delete r[k]; // of what is not known here, only simple things go along
    r.title = words(q.title, 120); r.style = styled(q.style) ? q.style : 'quiet'; r.hour = typeof q.hour === 'number' && q.hour >= 0 && q.hour <= 24 ? q.hour : null; r.D = plan(q.D); delete r.first; if (q.first) try { r.first = plan(q.first); } catch { } delete r.mine; if (q.mine != null) r.mine = chosen(q.mine); delete r.kept; if (Array.isArray(q.kept) && q.kept.length) r.kept = q.kept.slice(-6).map(version); delete r.given; if (q.given) try { r.given = version(q.given); } catch { }
    { delete r.sun; const s = Sun.check(q.sun); if (s) { r.sun = s; if (s.on) { r.set = true; r.hour ??= 12; } } } return r; // the place, date and direction of the real sunlight
  }
  function model(p) {
    thing(p.S); const S = {}; for (const k of Object.keys(p.S)) { const v = p.S[k], safe = t => !/[<>"'\\;{}]|url|\/\//i.test(t) && t.length < 90, all = q => typeof q === 'string' ? safe(q) : q && typeof q === 'object' ? Object.entries(q).every(([a, b]) => safe(a) && all(b)) : true; if (k === 'title' || k === 'caption') S[k] = words(v, 300); else if (all(v)) S[k] = v; }
    let sheet = null; if (p.sheet) { const q = p.sheet; thing(q); N(q.w, 9000, 8); N(q.h, 9000, 8); list(q.ops, 20000, thing); some(q.inks, 60, () => {}); is(q.under == null || pic(q.under, 4e7)); sheet = q; } is(p.art == null || typeof p.art === 'string' && /^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/.test(p.art)); is(sheet || p.art); return { S, sheet, art: p.art ?? null };
  }
  function piece(p) {
    thing(p); left = 3e6; const { papers, thumb, ...rest } = p, q = tidy(rest), day = v => typeof v === 'number' && v > 0 ? Math.min(v, Date.now()) : 0, r = { id: typeof q.id === 'string' && /^[\w-]{3,40}$/.test(q.id) && !(q.id in {}) ? q.id : '', at: day(q.at), ch: day(q.ch) || day(q.at), title: words(q.title ?? q.house?.title ?? q.S?.title, 120), thumb: pic(thumb) };
    if (q.house) { r.house = house(q.house); r.title = r.house.title ||= r.title; } else if (q.S) Object.assign(r, model(q)); else no('strange');
    if (r.house && Array.isArray(papers)) { const L = papers.slice(0, 30).map(s => s && typeof s.k === 'number' && s.k > 0 && s.k < 1e4 && pic(s.pic, 2e7) ? { k: s.k, b: new Blob([bytes(s.pic.split(',')[1].replace(/=+$/, ''))], { type: s.pic.slice(5, s.pic.indexOf(';')) }) } : null); if (L.some(Boolean)) r.papers = L; } return r;
  }

  // ---------- reading ----------
  // a house written as letters, for places that pass on text but no files
  const TEXT = /MQH1\s*\.\s*([\w\-\s\u200b-\u200d\u2060\ufeff]+)\./, spaces = /[\s\u200b-\u200d\u2060\ufeff]+/g;
  // gives { pieces, all, bad }: what is in the file, whether it is a backup, and how many things in it could not be used
  async function read(a) {
    if (a.length > 2e8) no('big'); if (a[0] === 31 && a[1] === 139) a = await unzip(a); let t; try { t = new TextDecoder().decode(a).trim(); } catch { no('big'); } const m = t.length < 6e7 && t[0] !== '{' && t[0] !== '<' && t.match(TEXT); if (m) { a = bytes(m[1].replace(spaces, '')); t = new TextDecoder().decode(a[0] === 31 && a[1] === 139 ? await unzip(a) : a); }
    let q; if (t[0] === '<') { const s = t.lastIndexOf('<script type="application/json" id="house">'); if (s < 0) no('strange'); const i = t.indexOf('>', s) + 1, e = t.indexOf('</script', i); if (e < 0) no('damaged'); t = t.slice(i, e); }
    try { q = JSON.parse(t); } catch { no(t[0] === '{' ? 'damaged' : 'strange'); } thing(q); if (q.D) q = { maquette: 1, pieces: [{ house: q }] }; if (typeof q.maquette === 'number' && q.maquette > 2) no('newer'); is((q.maquette === 1 || q.maquette === 2) && Array.isArray(q.pieces) && q.pieces.length && q.pieces.length < 3000); const out = [], all = q.all === true; let bad = 0;
    for (const p of q.pieces) try { out.push(piece(p)); } catch (e) { if (!all) throw e; bad++; } if (!out.length) no('strange'); return { pieces: out, all, bad };
  }

  // ---------- telling houses apart ----------
  const hash = (t, seed = 0) => { let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return [a >>> 0, b >>> 0]; };
  const bare = m => m && (Object.keys(m.parts || {}).length || Object.keys(m.faces || {}).length) ? [m.parts || {}, m.faces || {}] : 0;
  // everything a person can have changed in it. The hour and the camera do not count
  // The names of rooms and pieces do not count either, so a house from an older Maquette is the same house. mark0: as it was worked out until version 20
  const sum = p => hash(JSON.stringify(p.house ? [p.house.D, p.house.style, bare(p.house.mine), p.house.names !== false, p.title ?? p.house.title, p.house.place || ''] : [p.S, p.sheet, p.art])).map(v => v.toString(36)).join(''), mark0 = sum, mark = p => p.house?.D?.floors ? sum({ ...p, house: { ...p.house, mine: Ids.mine(p.house), D: Ids.plain(p.house.D) } }) : sum(p);
  return { inflate, letters, bytes, read, piece, plan, chosen, styled, mark, mark0, bare, spaces, TEXT };
})();

const Begin = (() => {
  const tr = Words.t, PLACE = 'maquette.place', nap = ms => new Promise(r => setTimeout(r, ms)), fresh = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // A sample is taken from this version of the app, so it is never an old copy. Its name follows the language.
  const named = p => { const q = Homes.find(h => (!p.sample || h.id === p.sample) && Words.both(h.title).includes(p.title)); return q ? tr(q.title) : p.title; };
  const example = q => ({ title: tr(q.title), D: structuredClone(q.D), sample: q.id, hour: q.hour ?? null, style: q.style || 'quiet', given: { style: q.style || 'quiet', mine: null } });
  const kept = () => { try { const p = JSON.parse(localStorage.getItem(Home.KEY)); if (!p?.D?.floors) return null; const q = p.sample && Homes.find(h => h.id === p.sample); return q ? { ...p, D: structuredClone(q.D), title: named(p) } : p.sample ? null : p; } catch { return null; } };
  // what to open: the house of last time, or a sample. One that was begun and never finished is built more gently; after three times something lighter
  const choose = () => { let p = kept() || example(Homes[0]); if (Home.tries(p)) Care.cut('end'); if (Home.tries(p) > 2 && !p.sample) p = example(Homes[0]); return Home.tries(p) > 2 ? null : p; };

  let P = null, going = null, error = null, asked = false, link = null, sorry = ''; const late = () => { asked = true; Home.say('One moment, this part is still arriving…', 1); };
  let picture = null; const hooks = { save: c => { picture = c; late(); }, own: p => { delete p.sample; p.id = fresh(); }, bring: late, fix: late, menu: () => { asked = true; return [Viewer.el('p', { class: 'h-wait', text: tr('One moment, this part is still arriving…') })]; } };
  // ?house=NAME opens a house that the owner put beside the app, and nothing from anywhere else
  const NAME = /[?&]house=([^&#]*)/, wanted = () => { try { const n = decodeURIComponent((location.search.match(NAME) || [])[1] || '').normalize(); return n && (/^[\p{L}\p{M}\p{N}_-]{1,80}$/u.test(n) ? n : '?'); } catch { return '?'; } };
  async function linked(name) {
    let r; try { if (name === '?') throw new Error('name'); r = await fetch(`houses/${encodeURIComponent(name)}.maquette`); } catch (e) { sorry = name === '?' ? 'gone' : 'net'; return null; } if (!r.ok) { sorry = r.status === 404 || r.status === 410 ? 'gone' : 'net'; return null; }
    try { const p = (await Parcel.read(new Uint8Array(await r.arrayBuffer()))).pieces.find(p => p.house), mark = Parcel.mark(p), old = kept(); if (old?.link === name && old.linked === Parcel.mark0(p)) old.linked = mark; const q = old?.link === name && old.linked === mark ? old : { ...p.house, link: name, linked: mark, given: structuredClone({ style: p.house.style, mine: p.house.mine || null }) }; if (Home.tries(q)) Care.cut('end'); if (Home.tries(q) > 2) throw new Error('heavy'); return q; } catch (e) { console.error(e); sorry = 'bad'; return null; }
  }
  const show = p => { P = p; going = Home.open({ seen: false, ...P }, typeof App === 'undefined' ? hooks : {}).catch(e => { console.error(e); error = e; }); };
  // false: what was open last time needs the whole app
  function go() { const name = wanted(); if (name) { link = linked(name).then(p => { p ||= choose(); if (p) show(p); }); return true; } let place = ''; try { place = localStorage.getItem(PLACE); } catch {} if (place === 'studio') return false; const p = choose(); if (!p) return false; show(p); return true; }
  // resolves once the first picture has come to rest, so that nothing stutters while the rest of the app is put in place
  async function rest() { const t = performance.now(); let still = 0; while (!asked && !error && still < 3 && performance.now() - t < 12000) { await nap(120); still = Home.house && Home.calm ? still + 1 : 0; } }
  return { go, rest, choose, example, named, fresh, wanted, get link() { return link; }, get sorry() { return sorry; }, get P() { return P; }, get going() { return going; }, get error() { return error; }, get asked() { return asked; }, take() { const c = picture; picture = null; return c; } };
})();
