/* ids.js: names that last. A choice belongs to a piece or to a room, so both need a name that stays the same when the plan is corrected.
   Rooms, terraces and drawn furniture carry a short name in the plan itself, worked out from the place where they were first drawn. So the
   same plan gets the same names on every device, and every correction carries them along. Furniture the app places by itself is made anew for
   every build. It is known by its room, its kind and the place in the room where it stood when it was chosen; each build looks for it again.
     sofa:kx3f9           drawn in the plan
     sofa:b81qz:k3f0      placed by the app: the room, then how far across and how deep in it (two signs each)
     pic:b81qz:k3f0c4u    on a wall: also which way it faces (one sign) and how high it hangs in centimetres (two)
     …/chair              the chairs that belong to it
   A choice whose piece or room is not there sleeps: it is kept, changes nothing, and is back when the piece is. */
const Ids = (() => {
  const { min, max, abs, round, hypot, sin, cos, atan2, PI } = Math, FULL = 1295, ID = /^[a-z][a-z0-9]{4}$/, two = n => max(0, min(FULL, round(n))).toString(36).padStart(2, '0'), num = s => parseInt(s, 36), bare = k => k.replace(/\/chair$/, '');
  const five = t => { let a = 0x811c9dc5, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 1597334677); } a = (a ^ a >>> 15) >>> 0; b = (b ^ b >>> 13) >>> 0; return String.fromCharCode(97 + a % 26) + (b % 1679616).toString(36).padStart(4, '0'); };
  const cm = L => L.flat().map(v => round(v * 100)).join(), size = p => abs(Cad.area(p[0])), drawn = f => (f.items || []).filter(q => !q.auto);

  // ---------- names in the plan ----------
  // everything in a plan that has a name: [what carries it, how large it is, what its name is made from]
  const named = f => [...f.rooms.map(r => [r, r.m2 || 0, () => `${f.rank}r${cm(r.p[0])}`]), ...(f.terr || []).map(t => [t, t.m2 || 0, () => `${f.rank}t${cm(t.p[0])}`]), ...drawn(f).map(q => [q, 0, () => `${f.rank}i${q.k},${cm([q.x, q.y, q.w || 0, q.d || 0])}`])];
  const sleeping = f => (f.gone || []).map(g => g.id), label = (o, t, used) => { let id = five(t), n = 0; while (used.has(id)) id = five(t + '/' + ++n); used.add(o.id = id); };
  // gives a name to whatever has none. Where two parts of one room or terrace have the same, the larger keeps it
  function give(D) { const L = D.floors.flatMap(named), used = new Set(), bad = []; for (const q of L.filter(q => q[0].id).sort((a, b) => b[1] - a[1])) if (!ID.test(q[0].id) || used.has(q[0].id)) bad.push(q[0]); else used.add(q[0].id); for (const o of bad) delete o.id; D.floors.forEach(f => sleeping(f).forEach(id => used.add(id))); for (const [o, , t] of L) if (!o.id) label(o, t(), used); return D; }
  const has = D => !!D?.floors?.every(f => named(f).every(q => q[0].id)), pure = D => { const q = structuredClone(D); for (const f of q.floors) { delete f.gone; for (const [o] of named(f)) delete o.id; } return q; };

  // Which of these new rooms is which of the old ones: the pair that covers each other best comes first, and every name is given once.
  // old: [{ id, p, past }], where past is a room that is no longer there and has to fit well to come back
  function pair(now, old) {
    const C = old.map(q => ({ ...q, b: House.boxOf(q.p[0]), m: q.p.reduce((s, r, i) => s + (i ? -1 : 1) * abs(Cad.area(r)), 0) })), L = [], over = [];
    now.forEach((p, j) => { const b = House.boxOf(p[0]), S = max(.06, min(.4, Math.sqrt(size(p)) / 18)), n = C.map(() => 0), near = C.map((c, i) => i).filter(i => C[i].b[0] < b[2] && C[i].b[2] > b[0] && C[i].b[1] < b[3] && C[i].b[3] > b[1]); let all = 0; for (let x = b[0] + S / 2; x < b[2]; x += S) for (let y = b[1] + S / 2; y < b[3]; y += S) if (House.within([x, y], p)) { all++; for (const i of near) if (House.within([x, y], C[i].p)) n[i]++; } const A = all * S * S; over.push(n.map(v => v * S * S)); for (const i of near) { const v = n[i] * S * S, fit = v / (A + C[i].m - v || 1); if (fit > (C[i].past ? .4 : .01)) L.push({ i, j, fit }); } });
    L.sort((a, b) => b.fit - a.fit || a.i - b.i || a.j - b.j); const got = new Map(), used = new Set(); for (const { i, j } of L) if (!got.has(j) && !used.has(C[i].id)) { got.set(j, C[i].id); used.add(C[i].id); } return { got, used, over };
  }
  // After walls have come or gone: f.rooms are the new rooms, was the ones before. A room that is lost in another one is remembered with its
  // outline (f.gone), so that it is the same room again when the wall is put back, a little to the side or not
  function carry(f, was) {
    const old = was.filter(r => r.id), G = f.gone || [], C = [...old.map(r => ({ id: r.id, p: r.p })), ...G.flatMap(g => [{ id: g.id, p: [g.p], past: 1 }, ...(g.by ? [{ id: g.by, p: [g.was], past: 1 }] : [])])], { got, used, over } = pair(f.rooms.map(r => r.p), C); f.rooms.forEach((r, j) => { if (!got.has(j)) { delete r.id; return; } r.id = got.get(j); const o = old.find(q => q.id === r.id) || G.find(g => g.id === r.id); if (o) r.box0 = o.box0 || House.boxOf(o.p[0].length === 2 ? o.p : o.p[0]); });
    const lost = old.flatMap((r, i) => { if (used.has(r.id)) return []; let j = -1; over.forEach((n, k) => { if (n[i] > .05 && (j < 0 || n[i] > over[j][i])) j = k; }); const by = old.find(q => j >= 0 && q.id === f.rooms[j].id); return [{ id: r.id, p: r.p[0], ...(r.box0 && { box0: r.box0 }), ...(by && { by: by.id, was: by.p[0] }) }]; }), L = [...G.filter(g => !used.has(g.id) && !lost.some(q => q.id === g.id)), ...lost].slice(-40); if (L.length) f.gone = L; else delete f.gone; give({ floors: [f] });
  }
  // the plan as it was first read, kept beside a corrected one since before there were names: its rooms are the same rooms, perhaps at another size
  function match(F, D) {
    for (const f of F.floors) { const g = D.floors.find(q => q.rank === f.rank); if (!g || !f.foot?.length || !g.foot?.length) continue; const a = House.boxOf(f.foot.flatMap(s => s[0])), b = House.boxOf(g.foot.flatMap(s => s[0])), k = (b[2] - b[0]) / (a[2] - a[0]) || 1; let best = null; for (const s of abs(k - 1) < .003 ? [1] : [1, k]) { const { got } = pair(f.rooms.map(r => r.p.map(q => q.map(p => [p[0] * s, p[1] * s]))), g.rooms.map(r => ({ id: r.id, p: r.p, past: 1 }))); if (!best || got.size > best.got.size) best = { got, s }; }
      best.got.forEach((id, j) => { f.rooms[j].id ||= id; }); const L = drawn(g), used = new Set(); for (const q of drawn(f)) { const o = L.find(o => o.k === q.k && !used.has(o) && hypot(o.x - q.x * best.s, o.y - q.y * best.s) < .1); if (o) { used.add(o); q.id ||= o.id; } } }
    return give(F);
  }

  // ---------- where a piece stands ----------
  // the part of a storey a spot belongs to, and a box to measure in: a room, a terrace, a courtyard, or the ground outside
  function part(f, k, p, room) {
    const r = room >= 0 && f.rooms[room]?.id ? f.rooms[room] : f.rooms.find(r => r.id && (room === undefined || r.yard) && House.within(p, r.p)); if (r) return { id: r.id, b: r.box0 || r.o?.box || House.boxOf(r.p[0]) }; const T = (f.terr || []).filter(t => t.id), t = T.find(t => House.within(p, t.p)); if (t) return { id: t.id, b: House.boxOf(t.p[0]) };
    const near = (L, most) => { let best = null; for (const q of L) { const d = House.toRing(p, q.p[0]); if (d < most && (!best || d < best.d)) best = { d, id: q.id, b: House.boxOf(q.p[0]) }; } return best; }, n = room === undefined && near(f.rooms.filter(r => r.id), .12) || near(T, .6); if (n) return n;
    const H = f.foot.flatMap(s => s.slice(1)), h = H.findIndex(h => House.inside(p, h)); if (h >= 0) return { id: `y${k}_${h}`, b: House.boxOf(H[h]) }; const b = House.boxOf(f.foot.flatMap(s => s[0])), w = b[2] - b[0], d = b[3] - b[1]; return { id: 'o' + k, b: [b[0] - w, b[1] - d, b[2] + w, b[3] + d] };
  }
  const spot = ({ b }, x, y) => { const u = (x - b[0]) / (b[2] - b[0] || 1), v = (y - b[1]) / (b[3] - b[1] || 1); return min(u, v) < -.01 || max(u, v) > 1.01 ? '_' + two((u + 4) / 9 * FULL) + two((v + 4) / 9 * FULL) : two(u * FULL) + two(v * FULL); }, // beyond the outline it is measured in: a sign, and nine times as wide
    open = e => e[0] === '_' ? [num(e.slice(1, 3)) / FULL * 9 - 4, num(e.slice(3, 5)) / FULL * 9 - 4, e.slice(5)] : [num(e.slice(0, 2)) / FULL, num(e.slice(2, 4)) / FULL, e.slice(4)], faces = a => (round(a / PI * 8) % 16 + 16) % 16;
  // everything that is known about a piece in a built house
  function read(f, k, it, room) { if (it.id && !it.auto) return { key: `${it.k}:${it.id}`, id: it.id, kind: it.k }; const s = part(f, k, [it.x, it.y], room ?? -1), e = spot(s, it.x, it.y) + (it.k === 'pic' ? faces(it.a).toString(36) + two(it.up * 100) : ''); return { key: `${it.k}:${s.id}:${e}`, at: s.id, kind: it.k, e, w: s.b[2] - s.b[0], d: s.b[3] - s.b[1] }; }
  const parse = key => { const [kind, id, e] = key.split(':'); return e ? { key, kind, at: id, e } : { key, kind, id }; };
  // How far a chosen place is from a piece, in metres as the room is now. On a wall only the same wall counts, and only nearby
  function far(c, q) {
    const [cx, cy, C] = open(c.e), [qx, qy, Q] = open(q.e), x = (cx - qx) * q.w, y = (cy - qy) * q.d; if (q.kind !== 'pic') { const l = hypot(x, y); return /* a curtain belongs to its window */ l > 1 && (q.kind === 'curtain' || q.kind === 'blind') ? Infinity : l; } if (C.length !== 3) return Infinity;
    const a = num(Q[0]), t = abs(num(C[0]) - a), n = [sin(a * PI / 8), cos(a * PI / 8)]; if (min(t, 16 - t) > 1 || abs(x * n[0] + y * n[1]) > .75) return Infinity; const l = hypot(x, y) + abs(num(C.slice(1)) - num(Q.slice(1))) / 100 * .7; return l < 1 ? l : Infinity;
  }
  // Which choice belongs to which piece: [choices], [pieces] → Map(name of the piece, name in the choice). First those that stand exactly where they
  // stood, then the nearest pairs of one kind in one room. No choice is used twice and no piece has two
  function meet(list, pieces) {
    const out = new Map(), used = new Set(), by = new Map(list.map(c => [c.key, c])), own = new Map(list.filter(c => c.id).map(c => [c.id, c])), Q = new Map(pieces.map(q => [q.key, q])), L = [], take = (q, c) => { out.set(q.key, c.key); used.add(c.key); };
    for (const q of Q.values()) { const c = by.get(q.key) || q.id && own.get(q.id); if (c && !used.has(c.key)) take(q, c); } const rest = list.filter(c => c.e && !used.has(c.key)); if (!rest.length) return out;
    for (const q of Q.values()) if (q.e && !out.has(q.key)) for (const c of rest) if (c.kind === q.kind && c.at === q.at) { const d = far(c, q); if (d < Infinity) L.push({ c, q, d }); }
    L.sort((a, b) => a.d - b.d || (a.c.key < b.c.key ? -1 : a.c.key > b.c.key ? 1 : a.q.key < b.q.key ? -1 : 1)); for (const { c, q } of L) if (!out.has(q.key) && !used.has(c.key)) take(q, c); return out;
  }
  const keys = m => [...new Set([...Object.keys(m?.parts || {}), ...Object.keys(m?.faces || {}).filter(k => k.includes('#')).map(k => k.slice(k.indexOf('#') + 1))].map(bare))];

  // ---------- while a house is built ----------
  // The furniture of a storey is known before it is placed. Pictures, curtains and the like are thought of on the way: for those the likely
  // choice is taken at once, and check() says afterwards whether another one would have been right. Then the house is built once more
  function begin(H, right) { const L = keys(H.mine); H.ids = L.length ? { list: L.map(parse), right, sure: new Map(), used: new Set(), all: [] } : null; }
  function plan(H, k, list) { const C = H.ids; if (!C) return; const Q = list.map(it => read(H.F[k], k, it, it.room)), m = C.right || meet(C.list, Q); Q.forEach((q, i) => { const key = m.get(q.key) || q.key; C.sure.set(list[i], key); C.used.add(key); C.all.push({ q, key }); }); }
  function key(H, it, k, room) {
    const C = H.ids, sure = C?.sure.get(it); if (sure) return sure; const q = read(H.F[k], k, it, room); if (!C) return q.key; let n = C.right ? C.right.get(q.key) : C.list.some(c => c.key === q.key) ? q.key : null;
    if (!C.right && !n) { let best = null; for (const c of C.list) if (c.e && c.kind === q.kind && c.at === q.at && !C.used.has(c.key)) { const d = far(c, q); if (d < .4 && (!best || d < best.d)) best = { d, n: c.key }; } n = best?.n; } n ||= q.key; C.used.add(n); C.all.push({ q, key: n }); return n;
  }
  function check(H) { const C = H.ids; H.ids = null; if (!C || C.right) return null; const m = meet(C.list, C.all.map(a => a.q)); return C.all.some(a => (m.get(a.q.key) || a.q.key) !== a.key) ? m : null; }

  // ---------- in a finished house ----------
  const KNOWN = new WeakMap(), about = H => { let q = KNOWN.get(H); if (!q) { const L = [...H.parts, ...(H.gone || [])].filter(p => p.key), keys = new Set(L.map(p => p.key)); KNOWN.set(H, q = { keys, rooms: new Set(H.rooms.map(r => r.key)), pieces: L.filter(p => p.item && !p.key.endsWith('/chair')).map(p => ({ ...read(H.F[p.storey], p.storey, p.item, p.room), own: p.key })) }); } return q; };
  // The same choices under the names the pieces have in this house: they may have been made in another style, or on another device
  function align(H, m) { if (!m || !H) return m; const A = about(H), L = keys(m), lost = L.filter(k => !A.keys.has(k)); if (!lost.length) return m; const have = new Set(L), free = A.pieces.filter(q => !have.has(q.own)), own = new Map(free.map(q => [q.key, q.own])), to = new Map([...meet(lost.map(parse), free)].map(([a, b]) => [b, own.get(a)])); return to.size ? rename(m, k => to.get(k) || k) : m; }
  // f: a new name for a piece, g: for a room
  function rename(m, f, g = k => k) { const p = k => { const b = bare(k); return f(b) + k.slice(b.length); }, r = { ...m, parts: {}, faces: {} }; for (const k in m.parts || {}) r.parts[p(k)] = m.parts[k]; for (const k in m.faces || {}) { const i = k.search(/[@#]/); r.faces[i < 0 ? k : k.slice(0, i + 1) + (k[i] === '#' ? p : g)(k.slice(i + 1))] = m.faces[k]; } return r; }
  // the piece that goes by this name now, or none
  function seek(H, key) { const A = about(H); if (A.keys.has(key)) return key; const b = bare(key), n = [...meet([parse(b)], A.pieces).keys()][0], q = n && A.pieces.find(q => q.key === n), k = q && q.own + key.slice(b.length); return k && A.keys.has(k) ? k : null; }
  // Is this choice to be seen in the house? Before there is one, the plan says whether its room is there. k: a piece, or a surface with # or @
  function awake(H, D, k, face) { const i = face ? k.search(/[@#]/) : 0; if (i < 0) return true; const n = face ? k.slice(i + 1) : k, room = face && k[i] === '@'; if (H) return room ? about(H).rooms.has(n) : about(H).keys.has(n); const id = room ? n : n.split(/[:/]/)[1]; return !D || !ID.test(id) && id !== 'gone' || D.floors.some(f => named(f).some(q => q[0].id === id)); }
  // only what can be seen of what was chosen
  function seen(H, D, m) { const only = (o, face) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => awake(H, D, k, face))); return { parts: only(m?.parts), faces: only(m?.faces, true) }; }

  // ---------- choices from before there were names ----------
  // Until version 20 a piece was known by its storey and its place in metres (sofa:0:5.3:4.1, on a wall also the height) and a room by a spot in it (0:5.3:4.1)
  const OLD = /^([\w.]+):(-?\d{1,2}):(-?[\d.]+):(-?[\d.]+)(?::(-?[\d.]+))?$/, SPOT = /^(-?\d{1,2}):(-?[\d.]+):(-?[\d.]+)$/, before = m => !!m && (keys(m).some(k => OLD.test(k)) || Object.keys(m.faces || {}).some(k => SPOT.test(k.split('@')[1])) || Object.values(m.parts || {}).some(v => v?.st != null)), tenth = v => round(v * 10);
  function piece(D, name) {
    const [, kind, s, X, Y, Z] = name.match(OLD), k = +s, x = +X, y = +Y, f = D.floors[k]; if (!f) return `${kind}:o${max(0, k)}:0000`; const own = drawn(f).find(q => (q.k === kind || q.k === 'console' && kind === 'altar') && tenth(q.x) === tenth(x) && tenth(q.y) === tenth(y)); if (own) return `${kind}:${own.id}`; const q = part(f, k, [x, y]); if (Z === undefined) return `${kind}:${q.id}:${spot(q, x, y)}`;
    // a picture faces away from the wall it is on
    const r = f.rooms.find(r => r.id === q.id); let best = { d: 9, a: 0 }; if (r) for (const g of r.p) for (const [a, b] of House.edges(g)) { const l = House.len(a, b), t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l || 1))), d = hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y); if (l > .3 && d < best.d) { const m = House.lerp(a, b, .5), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], i = House.within([m[0] + n[0] * .08, m[1] + n[1] * .08], r.p) ? 1 : -1; best = { d, a: atan2(n[0] * i, n[1] * i) }; } } return `${kind}:${q.id}:${spot(q, x, y)}${faces(best.a).toString(36)}${two(Z * 100)}`;
  }
  // a room by a spot in it, a decimetre more or less: also a small building in the garden (g.0, g.1 …) and a courtyard the plan does not call a room (y0.0 …)
  function room(D, k, p) { const at = (L, name) => { let best = null; L.forEach((q, i) => { const d = House.within(p, q) ? 0 : min(...q.map(r => House.toRing(p, r))); if (d < .15 && (!best || d < best.d)) best = { d, n: name(i) }; }); return best?.n; }, f = D.floors[k]; if (!f) return k < 0 && at((D.site?.zones || []).filter(z => ['tea', 'bath', 'room'].includes(z.k)).map(z => z.p), i => 'g.' + i) || 'gone'; const R = f.rooms.filter(r => r.id); return at(R.map(r => r.p), i => R[i].id) || at(f.foot.flatMap(s => s.slice(1)).filter(h => { const c = House.deep(h).p; return !R.some(r => House.within(c, r.p)); }).map(h => [h]), i => `y${k}.${i}`) || 'gone'; }
  // D: the plan they were made on, with its names. A room that was not found then either gets a name nothing has
  function renew(m, D) { if (!before(m)) return m; const q = rename(m, k => OLD.test(k) ? piece(D, k) : k, k => { const s = k.match(SPOT); if (!s) return k; return room(D, +s[1], [+s[2], +s[3]]); }); for (const k in q.parts) if (q.parts[k]?.st != null) { const { st, ...v } = q.parts[k]; q.parts[k] = v; } return q; }
  // Choices somebody sent, made on this plan. Their copy may have been given its names afresh, where ours has carried them through corrections
  function fit(m, D) { if (!m || before(m)) return renew(m, D); const q = give(pure(D)), to = new Map(), have = new Set(); D.floors.forEach((f, k) => { const L = named(q.floors[k]); named(f).forEach(([o], i) => { have.add(o.id); to.set(L[i][0].id, o.id); }); }); const n = id => have.has(id) ? id : to.get(id) || id; return rename(m, k => { const [a, id, ...e] = k.split(':'); return [a, n(id), ...e].join(':'); }, n); }
  // a house that is opened: everything in it gets its name, and choices from before are named anew, once
  function adopt(P) { if (!P?.D?.floors) return P; give(P.D); if (P.first?.floors) has(P.first) ? give(P.first) : match(P.first, P.D); for (const v of [P, ...(P.kept || []), P.given]) if (v?.mine) v.mine = renew(v.mine, P.D); return P; }
  // the same without touching it: the choices in their present form, and the plan without its names
  const mine = P => before(P.mine) ? renew(P.mine, give(structuredClone(P.D))) : P.mine, plain = D => { const no = L => L && L.map(({ id, box0, ...q }) => q); return D?.floors ? { ...D, floors: D.floors.map(({ gone, ...f }) => { for (const k of ['rooms', 'terr', 'items']) if (f[k]) f[k] = no(f[k]); return f; }) } : D; };
  // does it name a piece or a room, so that an older Maquette could not understand it?
  const named2 = m => !!m && !before(m) && (keys(m).length > 0 || Object.keys(m.faces || {}).some(k => k.includes('@')));
  return { ID, give, has, carry, match, adopt, renew, fit, mine, plain, names: named2, pieces: m => keys(m).length > 0, begin, plan, key, check, align, seek, awake, seen };
})();
