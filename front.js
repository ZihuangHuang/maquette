/* front.js: composes the outside of a house whose drawing shows only walls and openings. Windows are joined into panels,
   the way in gets a landing, a canopy and a screen, a roof reaches over the terrace, and a long wall runs out into the garden. */
const Front = (() => {
  const { clamp, mix } = Form, { len, lerp, boxOf, inside, edges, areas, crisp } = House, hyp = Math.hypot, PI = Math.PI;
  // panel: what fills the space between windows; post, blade, cap: what holds the roof over the terrace
  const LOOK = {
    quiet: { panel: 'ext.warm', post: ['frame', .07, .07, 3.3], blade: ['ext.base', .3], slab: ['band', .13, 'soffit'], side: 'fins', stack: 'ext.base' },
    court: { panel: 'ext.warm', lattice: true, post: ['rail.wood', .15, .15, 2.5], round: true, frieze: true, blade: ['ext', .24], cope: true, slab: ['ext.warm', .1, 'ext.warm'], side: 'lattice' },
    grove: { panel: 'ext.warm', post: ['rail.wood', .11, .11, 1.9], blade: ['ext.base', .3], slab: ['band', .06, 'soffit'], side: 'fins', stack: 'ext.base' },
    cast: { panel: 'ext.warm', post: ['frame', .09, .09, 4.4], round: true, blade: ['ext', .24], slab: ['ext', .24, 'soffit'], side: 'wall', stack: 'ext' },
    kiln: { panel: 'frame', fins: ['surround', .17, .05], post: ['ext', .38, .38, 3.4], blade: ['ext', .3], slab: ['frame', .14, 'rail.wood'], side: 'wall', stack: 'ext' },
    cream: { panel: 'ext.warm', post: ['ext', .3, .3, 3.3], round: true, blade: ['ext', .3], slab: ['band', .16, 'soffit'], side: 'wall', stack: 'ext' },
    wabi: { panel: 'ext.warm', post: ['rail.wood', .17, .17, 2.8], blade: ['ext.base', .42], slab: ['band', .1, 'soffit'], side: 'wall', stack: 'ext.base' },
    retro: { panel: 'ext.warm', post: ['frame', .07, .07, 2.7], blade: ['ext.lower', .3], slab: ['band', .14, 'soffit'], side: 'fins', stack: 'ext.lower' },
    paris: { panel: 'ext.warm', post: ['band', .26, .26, 3], round: true, blade: ['ext', .3], cope: true, slab: ['band', .2, 'soffit'], side: 'wall', stack: 'ext' },
    bauhaus: { panel: 'frame', post: ['ext', .17, .17, 4.2], round: true, blade: ['ext', .22], slab: ['ext', .2, 'soffit'], side: 'wall', stack: 'ext' },
    sunset: { panel: 'ext.warm', post: ['ext.lower', .38, .38, 3.3], round: true, blade: ['ext.warm', .3], slab: ['ext', .22, 'rail.wood'], side: 'wall', stack: 'ext.lower' },
    noir: { panel: 'ext.warm', fins: ['screen', .42, .09], post: ['screen', .035, .3, 2.6], blade: ['ext.warm', .3], slab: ['band', .12, 'soffit'], side: 'fins', glow: true, stack: 'ext.warm' },
  };
  const wants = (d, F) => !d.site && !d.art && !F.some(f => f.terr.length);
  // which side the way in is on, which side opens to the garden, and the stretch of it that people sit along
  function seat(F0, b) {
    const w = b[2] - b[0], h = b[3] - b[1], C = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], front = F0.doors.filter(q => q.ext && !q.court).sort((a, q) => q.leaves.length - a.leaves.length)[0], size = q => hyp(q.g[0] - q.g[2], q.g[1] - q.g[3]);
    const face = q => { const m = [(q.g[0] + q.g[2]) / 2, (q.g[1] + q.g[3]) / 2], D = [Math.abs(m[1] - b[1]), Math.abs(m[0] - b[2]), Math.abs(m[1] - b[3]), Math.abs(m[0] - b[0])]; return { m, s: D.indexOf(Math.min(...D)), l: size(q) }; }, f = front ? face(front) : { m: [C[0], b[3]], s: 2 };
    const gar = F0.wins.find(q => q.k === 'garage' || q.k === 'slide' && q.rooms.some(i => i >= 0 && F0.rooms[i].kinds.includes('garage'))), ext = F0.wins.filter(q => q.ext && !q.court && q !== gar).map(q => ({ ...face(q), k: q.k })).sort((a, q) => q.l - a.l), best = ext.find(q => q.k === 'slide') || ext[0];
    // the garden lies where most of the glass is, unless that is where people come in
    const glass = s => ext.filter(q => q.s === s).reduce((t, q) => t + q.l * (q.k === 'slide' ? 1.4 : 1), 0), other = [0, 1, 2, 3].filter(s => s !== f.s).sort((a, q) => glass(q) - glass(a) || (q === (f.s + 2) % 4) - (a === (f.s + 2) % 4))[0], open = best && best.s !== f.s ? best.s : glass(other) ? other : (f.s + 2) % 4;
    const hor = open % 2 === 0, m = ext.find(q => q.s === open)?.m || C, L = Math.min(hor ? w : h, 8.5), c = clamp(hor ? m[0] : m[1], (hor ? b[0] : b[1]) + L / 2, (hor ? b[2] : b[3]) - L / 2);
    return { front, f, gar, gs: gar && face(gar), best, open, hor, L, c, base: [b[1], b[2], b[3], b[0]][open], sg: open === 0 || open === 3 ? -1 : 1, C, w, h };
  }
  const OUT = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // every straight stretch of outside wall, with the openings in it. u runs along it, n points outdoors
  function lines(H, k) {
    const f = H.F[k], R = []; for (const s of f.foot) { const sg = Form.area(s[0]) > 0 ? 1 : -1; for (const [a, b] of edges(s[0])) { const l = len(a, b); if (l < .8) continue; const n = [(b[1] - a[1]) / l * sg, -(b[0] - a[0]) / l * sg], u = [n[1], -n[0]], S = [a, b].map(q => q[0] * u[0] + q[1] * u[1]).sort((x, y) => x - y); R.push({ n, u, k, c: a[0] * n[0] + a[1] * n[1], s0: S[0], s1: S[1], turn: Math.atan2(n[0], n[1]), gaps: [] }); } }
    const add = (mid, t, w, o) => { let best = null; for (const L of R) { const s = mid[0] * L.u[0] + mid[1] * L.u[1], d = Math.abs(mid[0] * L.n[0] + mid[1] * L.n[1] + t / 2 - L.c); if (s > L.s0 - .05 && s < L.s1 + .05 && d < .3 && (!best || d < best.d)) best = { L, s, d }; } if (best) best.L.gaps.push({ s0: best.s - w / 2, s1: best.s + w / 2, c: mid[0] * best.L.n[0] + mid[1] * best.L.n[1] + t / 2, ...o }); };
    for (const w of H.wins) if (w.ext && w.storey === k) add(w.mid, w.t, w.w, { win: w }); for (const q of f.doors) if (q.ext) add([(q.g[0] + q.g[2]) / 2, (q.g[1] + q.g[3]) / 2], q.g[4], hyp(q.g[0] - q.g[2], q.g[1] - q.g[3]), { door: q }); for (const L of R) L.gaps.sort((a, b) => a.s0 - b.s0); return R;
  }
  // from here on x runs along the wall, y up and z outdoors
  const on = (L, z, c = L.c) => ({ x: L.n[0] * c, y: z, z: L.n[1] * c, a: L.turn }), point = (L, s, d) => [L.u[0] * s + L.n[0] * (L.c + d), L.u[1] * s + L.n[1] * (L.c + d)];
  function lattice(p, x0, x1, y0, y1, z0, z1) { const w = x1 - x0, h = y1 - y0, t = .022, bar = (a, b, c, d) => p.box(a, b, z0, c, d, z1, .002, { k: 0 }); if (w < .16 || h < .2) return; bar(x0, y0, x0 + .035, y1); bar(x1 - .035, y0, x1, y1); bar(x0 + .035, y0, x1 - .035, y0 + .035); bar(x0 + .035, y1 - .035, x1 - .035, y1); const n = Math.max(2, Math.round(w / .15)); for (let i = 1; i < n; i++) { const x = mix(x0, x1, i / n); bar(x - t / 2, y0 + .035, x + t / 2, y1 - .035); } const m = Math.max(2, Math.round(h / .62)); for (let j = 1; j < m; j++) { const y = mix(y0, y1, j / m); for (const e of [-.05, .05]) bar(x0 + .035, y + e - t / 2, x1 - .035, y + e + t / 2); } }

  // ---------- windows joined into panels ----------
  function panels(H, p, L, z, K, st) {
    const M = st.id, G = L.gaps, sets = []; let g = null;
    for (const q of G) { const w = q.win, kd = w?.room?.kinds || []; if (!w || w.kind === 'garage' || w.screen || kd.includes('bath')) { g = null; continue; } if (g && q.s0 - g.s1 < 2.3 && Math.abs(q.c - g.c) < .04) { g.s1 = q.s1; g.w.push(q); } else sets.push(g = { s0: q.s0, s1: q.s1, c: q.c, w: [q] }); }
    for (const g of sets) {
      const top = Math.max(...g.w.map(q => q.win.y1)) - z, low = g.w.some(q => q.win.y0 - z > .3) ? .03 : Math.min(...g.w.map(q => q.win.y0)) - z; let a = g.s0, b = g.s1; const W = g.w.reduce((s, q) => s + q.s1 - q.s0, 0); if (W < .7) continue;
      // one window alone gets a panel at its side, so it is more than a hole in the wall
      if (g.w.length === 1 && W < 2.1) { const i = G.indexOf(g.w[0]), l = a - Math.max(L.s0 + .35, i ? G[i - 1].s1 + .3 : -1e9), r = Math.min(L.s1 - .35, i < G.length - 1 ? G[i + 1].s0 - .3 : 1e9) - b, e = clamp(W * .55, .45, .95); if (Math.max(l, r) > e) r >= l ? b += e : a -= e; }
      const bits = [], cut = (x0, x1, y0, y1) => { if (x1 - x0 > .05 && y1 - y0 > .05) bits.push([x0, x1, y0, y1]); }; let x = a; for (const q of g.w) { cut(x, q.s0, low, top); cut(q.s0, q.s1, low, q.win.y0 - z); cut(q.s0, q.s1, q.win.y1 - z, top); x = q.s1; } cut(x, b, low, top); if (!bits.length) continue;
      p.in(on(L, z, g.c), () => p.use({ cls: 1, room: 255 }, () => {
        for (const [x0, x1, y0, y1] of bits) { p.m = M(K.panel); p.box(x0, y0, -.01, x1, y1, .03, .002, { skip: 'z-' }); if (K.lattice && y1 - y0 > .6) { p.m = M('screen'); lattice(p, x0 + .02, x1 - .02, y0 + .02, y1 - .02, .03, .062); } if (K.fins) { const [m, gap, d] = K.fins, n = Math.max(1, Math.round((x1 - x0) / gap)); p.m = M(m); for (let i = 0; i < n; i++) { const c = mix(x0, x1, (i + .5) / n); p.box(c - .014, y0 + .01, .028, c + .014, y1 - .01, .03 + d, .002, { k: 0 }); } } }
        p.m = M('frame'); const t = .035, d = K.fins ? K.fins[2] + .045 : .075; p.box(a - t, top, -.01, b + t, top + t, d, .003); if (low > .02) p.box(a - t, low - t, -.01, b + t, low, d, .003); p.box(a - t, low, -.01, a, top, d, .003); p.box(b, low, -.01, b + t, top, d, .003); })); }
  }

  // ---------- the way in ----------
  function porch(H, p, F0, q, L, st, K, eave, G) {
    const M = st.id, i = L.gaps.findIndex(e => e.door === q), g = L.gaps[i], z = F0.z, clear = F0.h - H.SL, h = Math.min(clear - .02, q.leaves.length > 1 ? st.door.front || 2.7 : st.door.h || 2.35), left = g.s0 - (i ? L.gaps[i - 1].s1 + .22 : L.s0 + .02), right = (i < L.gaps.length - 1 ? L.gaps[i + 1].s0 - .22 : L.s1 - .02) - g.s1, s = right >= left ? 1 : -1, reach = clamp(Math.max(left, right), 0, 1.35), D = 1.45, yc = Math.min(h + .1, clear - .02), X = (near, far) => s > 0 ? [near, far] : [-far, -near];
    // the door sits at the start; everything beside it is measured from there
    const O = { ...on(L, z, g.c) }, c0 = s > 0 ? g.s1 : g.s0, x0 = s > 0 ? g.s0 - Math.min(.4, left + .02) : g.s1 + Math.min(.4, right + .02), xe = c0 + s * reach, a = Math.min(x0, xe), b = Math.max(x0, xe), lamp = (x, y, d, power, o = {}) => { const c = point({ ...L, c: g.c }, x, d); H.lamps.push({ x: c[0], y: z + y, z: c[1], power, kind: 'warm', room: 255, storey: -1, r: .05, out: true, ...o }); };
    p.in(O, () => p.use({ cls: 1, room: 255 }, () => {
      p.m = M('porch'); p.box(a, G - z - .1, -.02, b, -.012, D, .012); const n = Math.max(1, Math.round((z - G) / .16)); for (let j = 1; j < n; j++) p.box(a + .0, G - z - .1, D - .01, b, (G - z) * j / n - .012, D + (n - j) * .34, .01);
      if (reach > .3) { p.m = M(K.panel); p.box(Math.min(c0, xe) + (s > 0 ? .03 : 0), 0, -.01, Math.max(c0, xe) - (s > 0 ? 0 : .03), yc, .03, .002, { skip: 'z-' }); if (K.fins) { const [m, gap, d] = K.fins, k = Math.max(1, Math.round((reach - .1) / gap)); p.m = M(m); for (let j = 0; j < k; j++) { const x = c0 + s * mix(.06, reach, (j + .5) / k); p.box(x - .014, .02, .028, x + .014, yc - .02, .03 + d * .6, .002, { k: 0 }); } } }
      const deep = eave > .9 ? 0 : D - .1, [m, t, under] = K.slab; if (deep) { p.m = M(m); p.box(a - .02, yc, -.01, b + .02, yc + t, deep, .004); p.m = M(under); p.box(a + .03, yc - .012, .01, b - .03, yc + .001, deep - .05, .001, { skip: 'y+' }); if (K.glow) { p.m = M('glow.soft'); p.box(a + .05, yc - .016, deep - .045, b - .05, yc - .008, deep - .03, .001, { k: 0 }); } p.m = M('glow'); const xm = (g.s0 + g.s1) / 2; p.box(xm - .035, yc - .018, .62, xm + .035, yc - .01, .69, .002, { k: 0 }); }
      // a screen shelters the door from the side
      if (reach > .55) { const zz = [.03, D - .12], y1 = deep ? yc : yc + .04; if (K.side === 'wall') { p.m = M(K.blade[0]); const w = .2; p.box(xe - (s > 0 ? w : 0), G - z, .0, xe + (s > 0 ? 0 : w), y1, zz[1], .006); } else if (K.side === 'lattice') { p.m = M('screen'); p.in({ x: xe - s * .03, z: 0, a: PI / 2 }, () => lattice(p, -zz[1], -zz[0], .0, y1, -.028, .028)); } else { p.m = M('screen'); const k = Math.round((zz[1] - zz[0]) / .105); for (let j = 0; j <= k; j++) { const v = mix(zz[0], zz[1], j / k); p.box(xe - s * .05 - .028, -.01, v - .016, xe - s * .05 + .028, y1, v + .016, .003, { k: 0 }); } } }
      if (reach > .4) { const x = c0 + s * Math.min(.3, reach / 2); p.m = M('black'); p.box(x - .032, 1.62, .028, x + .032, 2.0, .085, .004, { k: 0 }); p.m = M('glow'); p.box(x - .02, 1.65, .084, x + .02, 1.97, .088, .001, { k: 0 }); p.m = M('brass'); p.box(x - .06, 1.36, .028, x + .06, 1.48, .036, .002, { k: 0 }); }
      p.m = M('black'); p.box(g.s0 + .08, -.012, .12, g.s1 - .08, .004, .68, .003, { k: 0 }); }));
    const xm = (g.s0 + g.s1) / 2; if (eave <= .9) lamp(xm, yc - .06, .65, .5); if (reach > .4) lamp(c0 + s * Math.min(.3, reach / 2), 1.8, .2, .35);
    const put = (x, d, o) => { const c = point({ ...L, c: g.c }, x, d); (F0.out ||= []).push({ x: c[0], y: c[1], a: L.turn, ...o }); }; if (reach > .8) put(xe - s * .42, .36, { k: 'planter', w: .46, d: .46, h: .58, grow: 3, seed: 41 }); else if (b - a > 1.6) put(x0 + s * .24, .3, { k: 'planter', w: .36, d: .36, h: .5, grow: 2, seed: 43 });
    const T = D + (Math.max(1, Math.round((z - G) / .16)) - 1) * .34 - .03, R4 = (e, t) => [[a - e, -.02], [b + e, -.02], [b + e, t], [a - e, t]].map(q => point({ ...L, c: g.c }, ...q)); F0.landing = R4(-.02, T); F0.keep = R4(.3, D + 1.2);
  }

  // ---------- the roof over the terrace ----------
  function plan(H, d, st) {
    const F0 = H.F[0], b = boxOf(F0.foot.flatMap(s => s[0])), S = seat(F0, b), o = OUT[S.open], az = House.facing(H, 0), view = [Math.sin(az), Math.cos(az)], along = S.hor ? [1, 0] : [0, 1], R = { S, o, view, far: view[S.hor ? 0 : 1] <= 0 ? 1 : -1 };
    // how far back the wall stands behind the stretch; a deep recess is left alone
    const P = (s, t) => S.hor ? [s, S.base + S.sg * t] : [S.base + S.sg * t, s]; let back = 0, hits = 0; for (let i = 0; i < 24; i++) { const s = S.c - S.L / 2 + (i + .5) / 24 * S.L; for (let t = .06; t < 4; t += .12) if (F0.foot.some(q => inside(P(s, -t), q[0]))) { back = Math.max(back, t); hits++; break; } } if (S.L < 4 || hits < 20 || back > 3) return R;
    const deep = 2.55, s0 = S.c - S.L / 2, s1 = S.c + S.L / 2; Object.assign(R, { P, deep, s0, s1, rect: [P(s0, -back - .3), P(s1, -back - .3), P(s1, deep), P(s0, deep)], joined: H.F.length === 1 && st.roof.type !== 'flat' });
    if (R.joined) R.join = ring => { const u = areas([[ring], [R.rect]], [], .04); if (u.length !== 1) return null; const r = crisp(u[0][0]); return Math.abs(Form.area(r)) > Math.abs(Form.area(ring)) + 3 ? r : null; };
    return R;
  }
  function terrace(H, d, st, K, R, p, roof) {
    const { S, P, deep, s0, s1, far } = R, M = st.id, F0 = H.F[0], z = F0.z, clear = F0.h - H.SL, one = R.joined, top = one ? z + F0.h - .02 : z + clear + (H.F.length > 1 ? .0 : .02), [m, t, under] = K.slab, turn = Math.atan2(OUT[S.open][0], OUT[S.open][1]), box = (a, b, t0, t1, y0, y1, r, o) => { const q = [P(a, t0), P(b, t1)], e = boxOf(q); p.box(e[0], y0, e[1], e[2], y1, e[3], r, o); }, lamp = (s, d2, y, power) => { const c = P(s, d2); H.lamps.push({ x: c[0], y, z: c[1], power, kind: 'warm', room: 255, storey: -1, r: .05, out: true }); };
    let y1 = top; const a0 = far > 0 ? s0 - .5 : s0 - .15, a1 = far > 0 ? s1 + .15 : s1 + .5; // the slab runs on past the last post, towards whoever is looking
    p.use({ cls: 1, room: 255 }, () => {
      if (!one) { y1 = z + Math.min(clear - .1, 2.85); p.m = M(m); box(a0, a1, .0, deep + .35, y1, y1 + Math.max(t, .16), .005); p.m = M(under); box(a0 + .05, a1 - .05, .02, deep + .29, y1 - .012, y1 + .001, .001, { skip: 'y+' }); }
      else if (st.roof.type === 'tile') { y1 = z + clear + .02; p.m = M('rail.wood'); box(s0, s1, deep - .2, deep - .04, y1 - .02, y1 + .2, .006); for (const s of [s0 + .02, s1 - .16]) box(s, s + .14, 0, deep - .1, y1 + .02, y1 + .18, .005); }
      // posts, on a line a step in from the edge of the roof
      const [pm, w, dd, every] = K.post, n = Math.max(1, Math.round((s1 - s0) / every)), at = [], dp = deep - .12; for (let i = 0; i <= n; i++) { if (i === (far > 0 ? n : 0)) continue; at.push(mix(s0 + .2, s1 - .2, i / n)); }
      for (const s of at) { p.m = M(pm); const c = P(s, dp); if (K.round) { p.in({ x: c[0], y: z - .02, z: c[1] }, () => { if (K.frieze) { p.m = M('ext.base'); p.lathe([[w * .5, .16], [w * .82, .12], [w * .92, .05], [w * .8, 0]], 20); p.m = M(pm); } p.lathe([[w / 2, y1 - z + .03], [w / 2, K.frieze ? .15 : 0]], 18); }); } else { box(s - w / 2, s + w / 2, dp - dd / 2, dp + dd / 2, z - .02, y1 + .01, Math.min(.004, w / 8)); if (pm !== 'ext') { p.m = M('steel'); box(s - w / 2 - .02, s + w / 2 + .02, dp - dd / 2 - .02, dp + dd / 2 + .02, z - .02, z - .008, .001, { k: 0 }); } } }
      // a carved frieze hangs between the posts of a tiled veranda
      if (K.frieze) { p.m = M('screen'); const c = P(0, dp), Q = [...at, far > 0 ? s1 - .1 : s0 + .1].sort((a, b) => a - b); for (let i = 1; i < Q.length; i++) { const A = P(Q[i - 1] + w / 2, dp), B = P(Q[i] - w / 2, dp), l = len(A, B); p.in({ x: A[0], y: 0, z: A[1], a: Math.atan2(-(B[1] - A[1]) / l, (B[0] - A[0]) / l) }, () => { lattice(p, 0, l, y1 - .36, y1 - .02, -.018, .018); for (const e of [0, l - .3]) lattice(p, e, e + .3, y1 - .62, y1 - .36, -.015, .015); }); } }
      // the long wall: it closes the terrace on the quiet side and carries on into the garden
      const [bm, bt] = K.blade, e = far > 0 ? s1 - bt : s0, run = deep + 1.5, hb = y1 - z; p.m = M(bm); box(e, e + bt, -.02, one ? deep + .1 : deep, H.d0 - .1, y1 + .01, .006); box(e, e + bt, (one ? deep + .1 : deep) - .01, run, H.d0 - .1, z + hb - .32, .006); if (K.cope) { p.m = M('band'); box(e - .06, e + bt + .06, deep, run + .06, z + hb - .32, z + hb - .24, .006); }
    });
    // light under the roof, and somewhere to sit
    const L = s1 - s0, q = Math.max(2, Math.round(L / 2.1)); for (let i = 0; i < q; i++) { const s = mix(s0, s1, (i + .5) / q); lamp(s, deep * .52, y1 - .08, .42); p.use({ m: M('glow'), cls: 1, room: 255 }, () => box(s - .035, s + .035, deep * .52 - .035, deep * .52 + .035, y1 - (one && st.roof.type === 'tile' ? -.03 : .02), y1 - (one && st.roof.type === 'tile' ? -.038 : .012), .001, { k: 0 })); }
    const put = (s, t2, a, o) => { const c = P(s, t2); (F0.out ||= []).push({ x: c[0], y: c[1], a, ...o }); }, side = Math.atan2(S.hor ? -far : 0, S.hor ? 0 : -far), e = far > 0 ? s1 - K.blade[1] : s0 + K.blade[1]; put(e - far * .56, 1.32, side, { k: 'sofa', w: 1.9, d: .86, n: 2, out: 1 }); put(e - far * 1.62, 1.32, side, { k: 'side', w: .62, d: .62, round: true, out: 1 }); put(e - far * 2.6, .98, side + PI + .32 * far * (S.sg > 0 ? 1 : -1), { k: 'armchair', w: .78, d: .78, out: 1 });
    if (L > 5.6) { const x = e - far * Math.min(L - 1.35, 5.1), C = P(x, 1.36), ax = S.hor ? 0 : PI / 2; const T = { k: 'table', x: C[0], y: C[1], a: ax, w: 1.8, d: .86, dine: true, out: 1 }; T.seats = Dress.chairs?.(T, 1.8, .86, { ends: false }); (F0.out ||= []).push(T); }
  }
  // a chimney breaks the line of a flat roof, where there is wall enough for one
  function stack(H, p, st, K, R, Ls) {
    if (!K.stack || H.F.length > 1) return; const M = st.id, F0 = H.F[0], z = F0.z; let best = null; for (const L of Ls) { if (L.n[0] * R.o[0] + L.n[1] * R.o[1] > .9 || L.gaps.some(g => g.door)) continue; let x = L.s0; for (const g of [...L.gaps, { s0: L.s1, s1: L.s1 }]) { const w = g.s0 - x; if (w > 1.5) { const s = clamp((x + g.s0) / 2, x + .75, g.s0 - .75), q = point(L, s, -.6), i = H.roomAt(0, q), kd = i >= 0 ? F0.rooms[i].kinds : [], v = (kd.includes('living') ? 3 : kd.includes('dining') || kd.includes('kitchen') ? 1.2 : kd.includes('bath') ? -2 : 0) + (L.n[0] * R.view[0] + L.n[1] * R.view[1]) * 1.6 + Math.min(1, w * .2); if (!best || v > best.v) best = { v, L, s }; } x = g.s1; } } if (!best || best.v < .6) return;
    const { L, s } = best, top = F0.h + (st.roof.type === 'flat' ? st.roof.parapet + .55 : .95); p.in(on(L, z), () => p.use({ cls: 1, room: 255 }, () => { p.m = M(K.stack); p.box(s - .55, H.d0 - z - .1, -.03, s + .55, top, .42, .006); p.m = M('frame'); p.box(s - .59, top, -.07, s + .59, top + .035, .46, .003); p.box(s - .3, top + .035, .05, s + .3, top + .12, .34, .003); p.box(s - .4, top + .16, -.02, s + .4, top + .185, .4, .003); }));
  }
  function build(H, d, st, R, roof) {
    const K = LOOK[st.key] || LOOK[st.like] || LOOK.quiet, F0 = H.F[0]; H.d0 = d.ground; H.F.forEach((f, k) => { const p = H.storeys[k].solid, Ls = lines(H, k); for (const L of Ls) panels(H, p, L, f.z, K, st); if (k) return; const q = R.S.front, L = q && Ls.find(e => e.gaps.some(g => g.door === q)); if (L) porch(H, p, F0, q, L, st, K, H.F.length === 1 && st.roof.type !== 'flat' ? st.roof.over : 0, d.ground); if (R.rect) terrace(H, d, st, K, R, p, roof); stack(H, p, st, K, R, Ls); }); return H;
  }
  return { wants, seat, plan, build, LOOK };
})();
