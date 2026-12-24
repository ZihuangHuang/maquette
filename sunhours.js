/* sunhours.js: how long the sun shines into a room on a chosen day. From points on the outside of every window a line is drawn to
   the sun, every ten minutes from sunrise to sunset. What counts as shade is the house itself: its walls, roofs, balconies and other
   storeys. Trees, neighbours and anything that is only furniture are left out. No page is needed for the sums: tests/sunhours.js runs them in Node. */
const SunHours = (() => {
  const { sin, cos, min, max, floor, ceil, hypot, sign } = Math, STEP = 1 / 6, WIDE = 5, HIGH = 3, SHARE = .2, GRAZE = .09;
  const SOFT = /^(curtain|sheer|leafy|flower|leaf\d?|blade|throw|koi2?|book|paper|fire|bark)$/, MAIN = ['living', 'dining', 'kitchen', 'study', 'bed'], trees = new WeakMap();
  // everything firm on the outside of the house, sorted so that a line meets only what is near it
  function* shade(H) {
    if (trees.has(H)) return trees.get(H); const P = [], I = []; let work = 0; const soft = typeof Styles === 'undefined' ? [] : Styles.SLOTS.map(s => SOFT.test(s));
    for (const s of H.storeys) { if (s.garden || !s.solid) continue; const p = s.solid, A = p.A, to = new Map(), at = i => { let v = to.get(i); if (v === undefined) { v = P.length / 3; to.set(i, v); P.push(p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2]); } return v; }; for (let i = 0; i < p.k; i += 3) { const a = p.I[i] * 4; if (++work % 8000 === 0) yield; if (A[a + 3] > 2 || A[a + 3] !== 1 && A[a + 1] !== 255 || soft[A[a]]) continue; I.push(at(p.I[i]), at(p.I[i + 1]), at(p.I[i + 2])); } yield; }
    const n = I.length / 3, out = { nodes: [], tris: 0, roots: [], order: null }; if (n) yield* Works.tree(P, I, n, out); const T = new Float32Array(n * 9); for (let i = 0; i < n; i++) { if (i % 20000 === 0) yield; for (let e = 0; e < 3; e++) for (let k = 0; k < 3; k++) T[i * 9 + e * 3 + k] = P[I[out.order[i] * 3 + e] * 3 + k]; } const q = { N: Float32Array.from(out.nodes), T, root: out.roots[0]?.root ?? -1, n }; trees.set(H, q); return q;
  }
  const stack = new Int32Array(256);
  // does anything stand between this point and the sun
  function hidden(q, x, y, z, dx, dy, dz) {
    if (!q.n) return false; const { N, T } = q, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), box = o => { let a = (N[o] - x) * ix, b = (N[o + 4] - x) * ix, lo = min(a, b), hi = max(a, b); a = (N[o + 1] - y) * iy; b = (N[o + 5] - y) * iy; lo = max(lo, min(a, b)); hi = min(hi, max(a, b)); a = (N[o + 2] - z) * iz; b = (N[o + 6] - z) * iz; lo = max(lo, min(a, b)); hi = min(hi, max(a, b)); return hi >= max(lo, 0); };
    const hit = i => { const o = i * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (det > -1e-10 && det < 1e-10) return false; const f = 1 / det, sx = x - ax, sy = y - ay, sz = z - az, u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) return false; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) * f; return v >= 0 && u + v <= 1 && (vx * qx + vy * qy + vz * qz) * f > .001; };
    const leaf = c => { const k = -c - 1, a = k >> 3, m = (k & 7) + 1; for (let i = a; i < a + m; i++) if (hit(i)) return true; return false; }; let top = 0; stack[top++] = q.root;
    while (top) { const o = stack[--top] * 16; for (const e of [0, 8]) { const c = N[o + (e ? 7 : 3)]; if (!box(o + e)) continue; if (c < 0) { if (leaf(c)) return true; } else if (top < 255) stack[top++] = c; } } return false;
  }
  // the points on one window, and which way it looks
  function points(w, r) { const [ax, ay] = w.a, [bx, by] = w.b, l = hypot(bx - ax, by - ay), t = (w.t || .24) / 2, inside = (x, y) => { let c = false; for (const R of r.p) for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; }; let nx = -(by - ay) / l, ny = (bx - ax) / l; const mx = (ax + bx) / 2, my = (ay + by) / 2; if (inside(mx + nx * (t + .2), my + ny * (t + .2))) { nx = -nx; ny = -ny; } const P = []; for (let j = 0; j < HIGH; j++) for (let i = 0; i < WIDE; i++) { const f = (i + .5) / WIDE; P.push(ax + (bx - ax) * f + nx * (t + .03), w.y0 + (w.y1 - w.y0) * (j + .5) / HIGH, ay + (by - ay) * f + ny * (t + .03)); } return { nx, ny, P }; }
  const kindOf = r => MAIN.findIndex(k => r.kinds?.includes(k));
  // for every main room the ten minutes in which the sun reaches it: a room counts as sunlit when a fifth of one of its windows is
  function* measure(H, s, north = 0) {
    const day = Sun.day(s), rows = []; H.rooms.forEach(r => { const k = kindOf(r); if (k < 0 || r.yard) return; const W = H.wins.filter(w => w.room?.id === r.id && w.ext && w.kind !== 'garage').map(w => points(w, r)); if (W.length) rows.push({ room: r, rank: k, W, on: [], hours: 0 }); }); rows.sort((a, b) => a.rank - b.rank || a.room.storey - b.room.storey || b.room.m2 - a.room.m2);
    const from = day.always > 0 ? day.noon - 12 : day.rise, long = day.always > 0 ? 24 : day.always < 0 ? 0 : day.long, n = ceil(long / STEP - 1e-6), out = { rows, from, long, day }; if (!n) return out; const q = yield* shade(H);
    for (let i = 0; i < n; i++) { const a = i * STEP, b = min(long, a + STEP), p = Sun.at(s.lat, s.lon, day.start + (from + (a + b) / 2) * 36e5), az = p.az + north, dx = -sin(az) * cos(p.el), dy = sin(p.el), dz = cos(az) * cos(p.el); for (const r of rows) { let lit = false; if (dy > 0) for (const w of r.W) { if (w.nx * dx + w.ny * dz < GRAZE) continue; let c = 0; const m = w.P.length / 3, need = ceil(m * SHARE); for (let j = 0; j < m && c < need && c + m - j >= need; j++) if (!hidden(q, w.P[j * 3], w.P[j * 3 + 1], w.P[j * 3 + 2], dx, dy, dz)) c++; if (c >= need) { lit = true; break; } } r.on.push(lit); if (lit) r.hours += b - a; } if (i % 2) yield; }
    return out;
  }
  // the same a little at a time, so that nothing on the page waits for it. A new question ends the one before
  let mine = 0; function ask(H, s, north, done) { const my = ++mine, g = measure(H, { ...s }, north), go = () => { if (my !== mine) return; const t = performance.now(); try { do { const q = g.next(); if (q.done) { done(q.value); return; } } while (performance.now() - t < 6); } catch (e) { console.error(e); done(null); return; } setTimeout(go, 0); }; setTimeout(go, 0); }
  return { measure, ask, hidden, STEP, stop: () => { mine++; } };
})();
