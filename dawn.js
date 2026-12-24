/* dawn.js: the light of a house, worked out by the processor. Phones cut a page off when its graphics chip is kept busy following
   rays, so there the rays are followed here, by a few helpers beside the page. Every point on a wall or a chair looks around
   itself once and remembers what it saw. After that, light can go round the rooms again and again without a single new ray:
   another hour, another lamp or another wall colour takes a moment. */
const Dawn = (() => {
  // ==================== what the helpers run ====================
  // It stands on its own, because each helper is started from nothing but the text of this function.
  function work() {
    const W = 2048, SKY = 0xffffffff, LOW = 0xfffffffe, DARK = 0xfffffffd, HALF = 0x1000000, MASK = 0xffffff, RAYS = 8, SIZE = 4096, sqrt = Math.sqrt, min = Math.min, max = Math.max, floor = Math.floor, imul = Math.imul;
    const step = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };

    // ---------- following a ray ----------
    // X, K: boxes and what is in them. T: three corners for each triangle. Z: what kind it is: 1 a loose corner, 2 a leaf, 4 full of holes
    let X = null, K = null, T = null, Z = null, V = null, Rn = 0, Rr = null, Rk = null, Ro = null, Rg = null, Ri = null, seed = 1, hT = 0, hU = 0, hV = 0, hB = false; const st = new Int32Array(128), sd = new Float64Array(128), rnd = () => { seed = imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) * 2.3283064365386963e-10; };
    // the nearest triangle in the storeys from lo to hi, or -1. Every storey has a scale of its own, so the ray is put into it first
    function trace(px0, py0, pz0, dx0, dy0, dz0, far, any, lo, hi) {
      if (dx0 < 1e-7 && dx0 > -1e-7) dx0 = 1e-7; if (dy0 < 1e-7 && dy0 > -1e-7) dy0 = 1e-7; if (dz0 < 1e-7 && dz0 > -1e-7) dz0 = 1e-7; let tm = far, found = -1; const nx = dx0 > 0 ? 0 : 3, ny = dy0 > 0 ? 1 : 4, nz = dz0 > 0 ? 2 : 5, fx = 3 - nx, fy = 5 - ny, fz = 7 - nz;
      roots: for (let r = 0; r < Rn; r++) {
        const lev = Rk[r]; if (lev < lo || lev > hi) continue; const g = r * 3, ox = (px0 - Ro[g]) * Ri[g], oy = (py0 - Ro[g + 1]) * Ri[g + 1], oz = (pz0 - Ro[g + 2]) * Ri[g + 2], dx = dx0 * Ri[g], dy = dy0 * Ri[g + 1], dz = dz0 * Ri[g + 2], ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
        let a0 = ((nx ? 65535 : 0) - ox) * ix, a1 = ((nx ? 0 : 65535) - ox) * ix, t = ((ny > 1 ? 65535 : 0) - oy) * iy; if (t > a0) a0 = t; t = ((nz > 2 ? 65535 : 0) - oz) * iz; if (t > a0) a0 = t; t = ((ny > 1 ? 0 : 65535) - oy) * iy; if (t < a1) a1 = t; t = ((nz > 2 ? 0 : 65535) - oz) * iz; if (t < a1) a1 = t; if (a0 > a1 || a1 < 0 || a0 > tm) continue;
        let cur = Rr[r], sp = 0;
        for (;;) {
          if (cur >= 0) {
            const q = cur * 12, c = cur * 2; a0 = (X[q + nx] - ox) * ix; a1 = (X[q + fx] - ox) * ix; t = (X[q + ny] - oy) * iy; if (t > a0) a0 = t; t = (X[q + nz] - oz) * iz; if (t > a0) a0 = t; t = (X[q + fy] - oy) * iy; if (t < a1) a1 = t; t = (X[q + fz] - oz) * iz; if (t < a1) a1 = t;
            const p = q + 6; let b0 = (X[p + nx] - ox) * ix, b1 = (X[p + fx] - ox) * ix; t = (X[p + ny] - oy) * iy; if (t > b0) b0 = t; t = (X[p + nz] - oz) * iz; if (t > b0) b0 = t; t = (X[p + fy] - oy) * iy; if (t < b1) b1 = t; t = (X[p + fz] - oz) * iz; if (t < b1) b1 = t;
            const ha = a0 <= a1 && a1 >= 0 && a0 <= tm, hb = b0 <= b1 && b1 >= 0 && b0 <= tm;
            if (ha) { if (hb) { if (b0 < a0) { st[sp] = K[c]; sd[sp++] = a0; cur = K[c + 1]; } else { st[sp] = K[c + 1]; sd[sp++] = b0; cur = K[c]; } } else cur = K[c]; continue; } if (hb) { cur = K[c + 1]; continue; }
          } else {
            const k = -cur - 1, n = (k & 7) + 1; let i = k >> 3;
            for (let j = 0; j < n; j++, i++) {
              const u = i * 9, x0 = T[u], y0 = T[u + 1], z0 = T[u + 2], ax = T[u + 3] - x0, ay = T[u + 4] - y0, az = T[u + 5] - z0, bx = T[u + 6] - x0, by = T[u + 7] - y0, bz = T[u + 8] - z0, px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det < 1e-7 && det > -1e-7) continue;
              const iv = 1 / det, sx = ox - x0, sy = oy - y0, sz = oz - z0, e = iv * (sx * px + sy * py + sz * pz); if (e < 0 || e > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, w = iv * (dx * qx + dy * qy + dz * qz); if (w < 0 || e + w > 1) continue; t = iv * (bx * qx + by * qy + bz * qz); if (t <= 1e-4 || t >= tm) continue;
              if (Z[i] > 3 && rnd() > .42) continue; tm = t; found = i; hU = e; hV = w; hB = det < 0; if (any) { hT = tm; return i; }
            }
          }
          do { if (!sp) continue roots; cur = st[--sp]; } while (sd[sp] > tm);
        }
      }
      hT = tm; return found;
    }
    const PARTS = ['box', 'kids', 'pts', 'kind', 'uv'];
    function lay(q) { X = q.box; K = q.kids; T = q.pts; Z = q.kind; V = q.uv; Rn = q.roots.length; Rr = Int32Array.from(q.roots, r => r.root); Rk = Int32Array.from(q.roots, r => r.k); Ro = new Float64Array(Rn * 3); Rg = new Float64Array(Rn * 3); Ri = new Float64Array(Rn * 3); q.roots.forEach((r, i) => { for (let j = 0; j < 3; j++) { Ro[i * 3 + j] = r.o[j]; Rg[i * 3 + j] = r.g[j]; Ri[i * 3 + j] = 1 / r.g[j]; } }); lamps(q.lamps); }

    // ---------- lamps ----------
    let L = null, Ln = 0, near = new Int32Array(512), mine = 0, nn = 0; const byRoom = new Map(), F = new Float64Array(512);
    function lamps(list) { Ln = list.length; L = new Float64Array(Ln * 8); byRoom.clear(); list.forEach((l, i) => { L.set([l.x, l.y, l.z, l.power, l.kind === 'line' ? 3 : l.up ? 2 : l.kind === 'spot' ? 1 : 0, l.r || .05, l.kind === 'line' ? Math.cos(l.turn) : 0, l.kind === 'line' ? Math.sin(l.turn) : 0], i * 8); if (!byRoom.has(l.room)) byRoom.set(l.room, []); byRoom.get(l.room).push(i); }); }
    // which lamps can matter here: those of the room, then the others not too far away
    function gather(x, y, z, room) { const own = byRoom.get(room) || []; mine = 0; for (const i of own) if (mine < 200) near[mine++] = i; nn = mine; for (let i = 0; i < Ln && nn < 500; i++) { const o = i * 8, a = L[o] - x, b = L[o + 1] - y, c = L[o + 2] - z; if (b > 4 || b < -4 || a * a + c * c > 81 || own.includes(i)) continue; near[nn++] = i; } }
    let lx = 0, ly = 0, lz = 0, ld = 0;
    function reach(i, x, y, z, nx, ny, nz) {
      const o = i * 8, k = L[o + 4], r = L[o + 5]; let a = L[o], b = L[o + 1], c = L[o + 2]; if (k === 3) { const s = (rnd() - .5) * 2 * r; a += L[o + 6] * s; c += L[o + 7] * s; } else { a += (rnd() - .5) * 2 * r; b += (rnd() - .5) * 2 * r; c += (rnd() - .5) * 2 * r; } a -= x; b -= y; c -= z;
      const d2 = a * a + b * b + c * c, d = sqrt(d2) || 1e-6; lx = a / d; ly = b / d; lz = c / d; ld = d; const co = nx * lx + ny * ly + nz * lz; if (co <= 0) return 0; let q = 1 / max(d2, .02); if (k === 1) q *= step(.62, .93, ly) * 4.6; else if (k >= 2) { q *= step(.1, .9, -ly) * 2.4; if (k === 3) q = min(q, 14); } return L[o + 3] * co * q * .34; }
    const free = (x, y, z) => trace(x, y, z, lx, ly, lz, max(.01, ld - .24), true, -9, 99) < 0;
    // Lamps of the same room are looked at one by one, the brightest with a ray of their own; what is left gets one ray by lot
    function lit(x, y, z, nx, ny, nz) {
      let all = 0, out = 0; for (let j = 0; j < mine; j++) { const f = F[j] = reach(near[j], x, y, z, nx, ny, nz); all += f; } const least = all * .07; let rest = 0; for (let j = 0, m = 0; j < mine; j++) { const f = F[j]; if (f > least && m < 5) { m++; reach(near[j], x, y, z, nx, ny, nz); if (free(x, y, z)) out += f; F[j] = 0; } else rest += f; }
      for (let j = mine; j < nn; j++) rest += F[j] = reach(near[j], x, y, z, nx, ny, nz); if (rest > .002) { let q = rnd() * rest, j = 0; for (; j < nn - 1; j++) { q -= F[j]; if (q <= 0) break; } if (F[j] > 0) { reach(near[j], x, y, z, nx, ny, nz); if (free(x, y, z)) out += rest; } } return min(out, 40); }

    // ---------- a handful of points ----------
    // P: where, N: which way it faces, own: its storey, room, id: its place in the light map, no: its turn in the sequence of directions
    function look(q) {
      const { P, D, own, room, no, sun, bare } = q, n = own.length, H = bare ? null : new Uint32Array(n * RAYS), open = bare ? null : new Float32Array(n), lamp = bare || q.again ? null : new Float32Array(n), day = q.sun || !q.late ? new Float32Array(n) : null; let cx = 1e9, cy = 0, cz = 0, cr = -2;
      // directions towards the sun are spread over its disc
      let tx = 0, ty = 0, tz = 0, bx = 0, by = 0, bz = 0; if (sun) { const [x, y, z] = sun, up = y < .9; tx = up ? -z : 0; ty = up ? 0 : z; tz = up ? x : -y; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l; bx = y * tz - z * ty; by = z * tx - x * tz; bz = x * ty - y * tx; }
      for (let i = 0; i < n; i++) {
        const o = i * 3, nx = D[o], ny = D[o + 1], nz = D[o + 2], x = P[o] + nx * .004, y = P[o + 1] + ny * .004, z = P[o + 2] + nz * .004; seed = imul(no[i] + 1, 0x9e3779b1) ^ 0x5bd1e995; rnd();
        if (sun) { const c = nx * sun[0] + ny * sun[1] + nz * sun[2]; if (c > 0) { const a = 6.2831853 * rnd(), r = .006 * sqrt(rnd()), u = r * Math.cos(a), v = r * Math.sin(a); if (trace(x, y, z, sun[0] + tx * u + bx * v, sun[1] + ty * u + by * v, sun[2] + tz * u + bz * v, 1e4, true, -9, 99) < 0) day[i] = c; } }
        if (bare) continue;
        if (lamp && Ln) { if (room[i] !== cr || (x - cx) * (x - cx) + (y - cy) * (y - cy) + (z - cz) * (z - cz) > 1) { gather(cx = x, cy = y, cz = z, cr = room[i]); } lamp[i] = lit(x, y, z, nx, ny, nz); }
        const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, ux = 1 + s * nx * nx * a, uy = s * b, uz = -s * nx, vx = b, vy = s + ny * ny * a, vz = -ny, top = own[i] < 0 ? 99 : own[i]; let clear = 0, back = 0;
        for (let j = 0; j < RAYS; j++) {
          const e = no[i] * RAYS + j + .5, g = e * .7548776662466927, h = e * .5698402909980532, u = g - floor(g), f = 6.283185307179586 * (h - floor(h)), r = sqrt(u), c = r * Math.cos(f), d = r * Math.sin(f), w = sqrt(1 - u), dx = ux * c + vx * d + nx * w, dy = uy * c + vy * d + ny * w, dz = uz * c + vz * d + nz * w, high = dy > -.02;
          let k = trace(x, y, z, dx, dy, dz, 1e4, false, -9, top), t = hT, hu = hU, hv = hV, hb = hB; if (k < 0) clear += high ? 1 : .2; if (top < 99) { const k2 = trace(x, y, z, dx, dy, dz, t, false, top + 1, 99); if (k2 >= 0) { k = k2; t = hT; hu = hU; hv = hV; hb = hB; } }
          let code = high ? SKY : LOW; if (k >= 0) { const leaf = (Z[k] & 2) > 0; if (hb && !leaf) { code = DARK; if (t < 1.5) back++; } else { const v = k * 6, w0 = 1 - hu - hv; let px, py; if (Z[k] & 1) { const m = w0 >= hu && w0 >= hv ? 0 : hu >= hv ? 2 : 4; px = V[v + m]; py = V[v + m + 1]; } else { px = V[v] * w0 + V[v + 2] * hu + V[v + 4] * hv; py = V[v + 1] * w0 + V[v + 3] * hu + V[v + 5] * hv; } code = (py >> 4) * W + (px >> 4); if (hb) code |= HALF; } } H[i * RAYS + j] = code;
        }
        open[i] = back > RAYS * .75 ? -1 : clear / RAYS;
      }
      return { at: q.at, rev: q.rev, H, open, lamp, day };
    }
    const goods = r => [r.H, r.open, r.lamp, r.day].filter(Boolean).map(a => a.buffer);

    // ==================== the one who keeps the books ====================
    let B = null;
    function books(q) {
      const { H, rows, rects, near0, kin, dots, info, tint, uv } = q, n = W * H, nt = info.length;
      // which triangle covers each texel of the walls and floors
      const who = new Uint32Array(n); for (let k = 0; k < nt; k++) {
        if (Z[k] & 1) continue; const v = k * 6, ax = uv[v] / 16, ay = uv[v + 1] / 16, bx = uv[v + 2] / 16 - ax, by = uv[v + 3] / 16 - ay, cx = uv[v + 4] / 16 - ax, cy = uv[v + 5] / 16 - ay, det = bx * cy - by * cx; if (det < 1e-9 && det > -1e-9) continue;
        const x0 = max(0, floor(min(ax, ax + bx, ax + cx) - .5)), x1 = min(W - 1, floor(max(ax, ax + bx, ax + cx) + .5)), y0 = max(rows, floor(min(ay, ay + by, ay + cy) - .5)), y1 = min(H - 1, floor(max(ay, ay + by, ay + cy) + .5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = y * W + x, px = x + .5 - ax, py = y + .5 - ay, u = (px * cy - py * cx) / det, w = (py * bx - px * by) / det; if (u >= -1e-6 && w >= -1e-6 && u + w <= 1.000001) { who[t] = k + 1 | 0x80000000; continue; } if (who[t]) continue; const [cu, cw] = inside(u, w); if (Math.abs(cu * bx + cw * cx - px) <= .51 && Math.abs(cu * by + cw * cy - py) <= .51) who[t] = k + 1; } }
      // a corner of a chair belongs to one point of its own
      const LP = new Float32Array(near0 * 3), LN = new Float32Array(near0 * 3), LO = new Int8Array(near0), LR = new Uint8Array(near0), has = new Uint8Array(near0); for (const d of dots) for (let i = 0; i < d.p.length / 3; i++) { const t = floor(d.l[i * 2 + 1]) * W + floor(d.l[i * 2]); if (t >= near0) continue; const l = Math.hypot(d.n[i * 4], d.n[i * 4 + 1], d.n[i * 4 + 2]) || 1; for (let j = 0; j < 3; j++) { LP[t * 3 + j] = d.p[i * 3 + j]; LN[t * 3 + j] = d.n[i * 4 + j] / l; } LO[t] = d.own; LR[t] = d.i[i * 4 + 1]; has[t] = 1; }
      // how much each corner takes from the ones it is joined to
      const kw = new Uint8Array(near0 * 8); for (let t = 0; t < near0; t++) for (let j = 0; j < 8; j++) { const c = kin[t * 8 + j]; if (c < 0 || c >= near0) break; kw[t * 8 + j] = 1 + 254 * .8 * step(.35, .95, LN[t * 3] * LN[c * 3] + LN[t * 3 + 1] * LN[c * 3 + 1] + LN[t * 3 + 2] * LN[c * 3 + 2]); }
      // patches: what light bounces off is kept half as finely as what is seen. `pat` says which patch a texel is in
      const pat = new Uint32Array(n), key = new Uint32Array(n); let np = near0; for (let t = 0; t < near0; t++) pat[t] = t; const nc = rects.length >> 2; for (let c = 0; c < nc; c++) { const x = rects[c * 4], y = rects[c * 4 + 1], w = rects[c * 4 + 2], h = rects[c * 4 + 3], pw = w + 1 >> 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = (y + j) * W + x + i, k = who[t] & 0x7fffffff; pat[t] = np + (j >> 1) * pw + (i >> 1); key[t] = k ? (c + 1) * 256 + (info[k - 1] >>> 16 & 255) : 0; } np += (h + 1 >> 1) * pw; }
      const edge = []; for (let t = rows * W; t < n; t++) { if (key[t]) continue; let q = 0; for (let j = -W; j <= W; j += W) for (let i = -1; i < 2; i++) if (key[t + j + i]) q = 1; if (q) edge.push(t); } const rim = Uint32Array.from(edge);
      // The points to look around from, in four rounds: a quarter of the walls and every corner first, so that there is light early on
      const rounds = [[], [], [], []], pack = (r, ids, at) => { if (ids.length) rounds[r].push({ ids: Uint32Array.from(ids), loose: at }); }, C = [[], [], []]; let a = [], b = [];
      for (let t = 0; t < near0; t++) { if (!has[t]) continue; a.push(t); if (a.length === SIZE) { pack(0, a, 1); pack(2, a, 2); a = []; } } pack(0, a, 1); pack(2, a, 2);
      for (let c = 0; c < nc; c++) { const x = rects[c * 4], y = rects[c * 4 + 1], w = rects[c * 4 + 2], h = rects[c * 4 + 3]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = (y + j) * W + x + i; if (!key[t]) continue; const r = (i | j) & 1 ? (i & j & 1 ? 1 : 2) : 0; C[r].push(t); if (C[r].length === SIZE) { pack([0, 1, 3][r], C[r], 0); C[r] = []; } } } C.forEach((l, r) => pack([0, 1, 3][r], l, 0));
      const jobs = []; rounds.forEach((l, r) => l.forEach(j => { j.r = r; j.at = jobs.length; jobs.push(j); })); const nP = np;
      const of = new Int32Array(40); for (let r = 0; r < Rn; r++) of[Rk[r] + 1] = r;
      return B = { rim, of, n, H, rows, near0, kin, kw, LN, LP, LO, LR, has, who, key, pat, np: nP, jobs, rounds, info, tint, uv, alb: new Float32Array(nP * 3), glow: new Float32Array(nP), E: new Float32Array(nP * 9), dir: new Float32Array(nP * 2), left: rounds.map(l => l.length), rev: 0, sun: null, high: false, next: 0, shown: -1 };
    }
    const inside = (u, w) => { if (u < 0) u = 0; if (w < 0) w = 0; const s = u + w; if (s > 1) { const d = (s - 1) / 2; u -= d; w -= d; if (u < 0) { u = 0; w = 1; } if (w < 0) { w = 0; u = 1; } } return [u, w]; };
    // the points of one job, ready to be sent to whoever does it
    const turn = new Uint8Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]); // the order in which a block of sixteen takes its turns
    function points(j, bare) {
      const { ids, loose } = j, n = ids.length, P = new Float32Array(n * 3), D = new Float32Array(n * 3), own = new Int8Array(n), room = new Uint8Array(n), no = new Uint32Array(n), { uv, info } = B;
      if (loose) for (let i = 0; i < n; i++) { const t = ids[i]; for (let k = 0; k < 3; k++) { P[i * 3 + k] = B.LP[t * 3 + k]; D[i * 3 + k] = B.LN[t * 3 + k]; } own[i] = B.LO[t]; room[i] = B.LR[t]; no[i] = t * 2 + loose - 1; }
      else for (let i = 0; i < n; i++) { const t = ids[i], k = (B.who[t] & 0x7fffffff) - 1, v = k * 6, u = k * 9, lv = (info[k] >>> 11 & 31) - 1, g = B.of[lv + 1] * 3, gx = Rg[g], gy = Rg[g + 1], gz = Rg[g + 2], ax = uv[v] / 16, ay = uv[v + 1] / 16, bx = uv[v + 2] / 16 - ax, by = uv[v + 3] / 16 - ay, cx = uv[v + 4] / 16 - ax, cy = uv[v + 5] / 16 - ay, det = bx * cy - by * cx, x = t % W, y = t / W | 0, px = x + .5 - ax, py = y + .5 - ay; let a = (px * cy - py * cx) / det, w = (py * bx - px * by) / det; if (a < 0 || w < 0 || a + w > 1) [a, w] = inside(a, w); const x0 = T[u], y0 = T[u + 1], z0 = T[u + 2], e1 = (T[u + 3] - x0) * gx, e2 = (T[u + 4] - y0) * gy, e3 = (T[u + 5] - z0) * gz, f1 = (T[u + 6] - x0) * gx, f2 = (T[u + 7] - y0) * gy, f3 = (T[u + 8] - z0) * gz; P[i * 3] = Ro[g] + x0 * gx + e1 * a + f1 * w; P[i * 3 + 1] = Ro[g + 1] + y0 * gy + e2 * a + f2 * w; P[i * 3 + 2] = Ro[g + 2] + z0 * gz + e3 * a + f3 * w; let nx = e2 * f3 - e3 * f2, ny = e3 * f1 - e1 * f3, nz = e1 * f2 - e2 * f1; const l = sqrt(nx * nx + ny * ny + nz * nz) || 1; D[i * 3] = nx / l; D[i * 3 + 1] = ny / l; D[i * 3 + 2] = nz / l; own[i] = lv; room[i] = info[k] >>> 16 & 255;
        // neighbours look in different directions, and a block of sixty-four of them together looks everywhere
        const X = x & 7, Y = y & 7, cl = (X | Y) & 1 ? X & Y & 1 ? 1 : X & 1 ? 2 : 3 : 0, bl = imul(x >> 3, 0x2545f) ^ imul(y >> 3, 0x6b43a9) ^ imul(k, 0); no[i] = (bl & 0xfff) * 64 + cl * 16 + turn[(X >> 1) + (Y >> 1) * 4]; }
      return { at: j.at, rev: B.rev, P, D, own, room, no, sun: B.high && !j.r ? B.sun : null, bare: !!bare, again: loose === 2, late: j.r > 0 };
    }
    // what came back: rays now point at patches instead of texels
    function file(r) { const j = B.jobs[r.at]; if (r.day) j.day = r.day; j.rev = r.rev; if (r.H) { const H = r.H, pat = B.pat; for (let i = 0; i < H.length; i++) { const h = H[i]; if (h < DARK) H[i] = pat[h & MASK] | h & HALF; } j.H = H; j.open = r.open; j.lamp = r.lamp || B.jobs.find(q => q.loose === 1 && q.ids[0] === j.ids[0])?.lamp; B.left[j.r]--; } }

    // ---------- colours ----------
    // the average colour of every patch, as light sees it
    function paint(mats, W2) { const { info, tint, alb, glow, pat, who, uv, near0, n } = B, nm = W2, col = k => { const id = info[k] & 255, t = tint[k], m = r => (r * nm + id) * 4, a = m(0), b = m(1), dull = 1 - .2 * mats[m(2) + 1], gray = mats[m(5) + 3] > .5 ? .25 : .9; let q = [0, 0, 0]; for (let j = 0; j < 3; j++) { const c = (t >>> j * 8 & 255) / 255; q[j] = min(.9, (mats[a + j] * .6 + mats[b + j] * .4) * c * c * dull); } const l = q[0] * .3 + q[1] * .55 + q[2] * .15; for (let j = 0; j < 3; j++) q[j] = l + (q[j] - l) * gray; const g = mats[m(5)]; return [q, g > 0 && g < 12 ? g * .12 : 0]; }; let lk = -1, c = null; const put = (p, k) => { if (k !== lk) { c = col(k); lk = k; } alb[p * 3] = c[0][0]; alb[p * 3 + 1] = c[0][1]; alb[p * 3 + 2] = c[0][2]; glow[p] = c[1]; };
      for (let k = 0; k < info.length; k++) if (Z[k] & 1) for (let j = 0; j < 6; j += 2) { const t = (uv[k * 6 + j + 1] >> 4) * W + (uv[k * 6 + j] >> 4); if (t < near0) put(t, k); } for (let t = near0; t < n; t++) { const k = who[t] & 0x7fffffff; if (k) put(pat[t], k - 1); } }

    const pools = {}, pool = (k, n, clean) => { const a = pools[k]; if (a?.length === n) { if (clean) a.fill(0); return a; } return pools[k] = new Float32Array(n); };

    // ---------- light goes round ----------
    // E: for each patch what arrives from the sky, from the lamps and by way of the sun, three colours each
    // dir: what comes to it straight from the lamps and from the sun
    function straight(done) { const { dir, pat, np } = B, c = new Uint8Array(np); dir.fill(0); for (const j of done) { if (j.loose === 2) continue; const { ids, open, lamp, day } = j; for (let i = 0; i < ids.length; i++) { if (open[i] < 0) continue; const p = pat[ids[i]]; dir[p * 2] += lamp[i]; if (day) dir[p * 2 + 1] = day[i]; c[p]++; } } for (let p = 0; p < np; p++) if (c[p] > 1) dir[p * 2] /= c[p]; }
    function rounds(done, times, only) {
      const { E, alb, glow, dir, pat, np } = B, S = pool('S', np * 9), sum = pool('sum', np * 9), cnt = new Uint8Array(np), from = only === 'sun' ? 6 : 0;
      for (let b = 0; b < times; b++) {
        // what each patch gives back
        for (let p = 0; p < np; p++) { const o = p * 9, a = p * 3, r = alb[a], g = alb[a + 1], h = alb[a + 2], l = dir[p * 2], s = dir[p * 2 + 1], e = glow[p]; if (!from) { S[o] = r * E[o]; S[o + 1] = g * E[o + 1]; S[o + 2] = h * E[o + 2]; S[o + 3] = r * (E[o + 3] + l + e); S[o + 4] = g * (E[o + 4] + l + e); S[o + 5] = h * (E[o + 5] + l + e); } S[o + 6] = r * (E[o + 6] + s); S[o + 7] = g * (E[o + 7] + s); S[o + 8] = h * (E[o + 8] + s); }
        if (b === times - 1) return S; sum.fill(0); cnt.fill(0);
        for (const j of done) { if (j.r) continue; const { ids, H, open } = j; for (let i = 0; i < ids.length; i++) { if (open[i] < 0) continue; const p = pat[ids[i]]; add(S, H, i * RAYS, from); const o = p * 9; for (let k = from; k < 9; k++) sum[o + k] += G[k]; cnt[p]++; } }
        for (let p = 0; p < np; p++) if (cnt[p]) { const o = p * 9; for (let k = from; k < 9; k++) E[o + k] = sum[o + k] / cnt[p]; }
      }
    }
    const G = new Float64Array(9);
    function add(S, H, a, from) {
      let g0 = 0, g1 = 0, g2 = 0, g3 = 0, g4 = 0, g5 = 0, g6 = 0, g7 = 0, g8 = 0; for (let e = a + RAYS; a < e; a++) { const h = H[a]; if (h >= DARK) { if (h !== DARK) { const v = h === SKY ? 1 : .2; g0 += v; g1 += v; g2 += v; } continue; } const o = (h & MASK) * 9, f = h & HALF ? .5 : 1; if (!from) { g0 += S[o] * f; g1 += S[o + 1] * f; g2 += S[o + 2] * f; g3 += S[o + 3] * f; g4 += S[o + 4] * f; g5 += S[o + 5] * f; } g6 += S[o + 6] * f; g7 += S[o + 7] * f; g8 += S[o + 8] * f; }
      const k = 1 / RAYS; G[0] = g0 * k; G[1] = g1 * k; G[2] = g2 * k; G[3] = g3 * k; G[4] = g4 * k; G[5] = g5 * k; G[6] = g6 * k; G[7] = g7 * k; G[8] = g8 * k; }

    // ---------- from what was gathered to a picture ----------
    // One kind of light for every point: what it saw, averaged. Sky light comes with how open the point is, lamp light with what
    // the lamps give directly; the sun itself is drawn with sharp shadows elsewhere
    function collect(done, S, ch, A, w) {
      const c = ch ? 3 : 4, n = B.n, k = 1 / RAYS; A.fill(0); w.fill(0);
      for (const j of done) { const { ids, H, open, lamp } = j; for (let i = 0; i < ids.length; i++) { if (open[i] < 0) continue; let r = 0, g = 0, b = 0; for (let a = i * RAYS, e = a + RAYS; a < e; a++) { const h = H[a]; if (h >= DARK) { if (!ch && h !== DARK) { const v = h === SKY ? 1 : .2; r += v; g += v; b += v; } continue; } const o = (h & MASK) * 9 + ch, f = h & HALF ? .5 : 1; r += S[o] * f; g += S[o + 1] * f; b += S[o + 2] * f; } const t = ids[i], o = t * c, l = ch === 3 ? lamp[i] : 0; A[o] += r * k + l; A[o + 1] += g * k + l; A[o + 2] += b * k + l; if (!ch) A[o + 3] += open[i]; w[t]++; } }
      for (let t = 0; t < B.near0; t++) if (w[t] > 1) { const q = 1 / w[t], o = t * c; for (let i = 0; i < c; i++) A[o + i] *= q; w[t] = 1; }
      return A;
    }
    // Neighbours on the same wall in the same room even out each other's grain; corners of a chair do so with the corners next to them
    function even(A, w, c, widths, turns) {
      const { n, rows, near0, key, kin, kw } = B, t0 = rows * W; let X = A, x = w, Y = pool('Y', n * 4), y = pool('y', n);
      for (let r = 0; r < turns; r++) { for (let t = 0; t < near0; t++) { let q = x[t], s0 = 0, s1 = 0, s2 = 0, s3 = 0; const o = t * c, seen = q > 0; if (seen) { s0 = X[o] * q; s1 = X[o + 1] * q; s2 = X[o + 2] * q; if (c > 3) s3 = X[o + 3] * q; } for (let j = t * 8, e = j + 8; j < e; j++) { const k = kin[j]; if (k < 0) break; const v = x[k]; if (!(v > 0)) continue; const g = seen ? v * kw[j] / 255 : v, m = k * c; s0 += X[m] * g; s1 += X[m + 1] * g; s2 += X[m + 2] * g; if (c > 3) s3 += X[m + 3] * g; q += g; } if (q > 0) { q = 1 / q; Y[o] = s0 * q; Y[o + 1] = s1 * q; Y[o + 2] = s2 * q; if (c > 3) Y[o + 3] = s3 * q; y[t] = 1; } else y[t] = 0; } let z = X; X = Y; Y = z; z = x; x = y; y = z; }
      // an even number of turns ends where it began, so the walls can go on in the same place
      if (turns & 1) { Y.set(X.subarray(0, near0 * c)); y.set(x.subarray(0, near0)); X = Y; x = y; Y = pools.Y === X ? A : pools.Y; y = pools.y === x ? w : pools.y; }
      for (const s of widths) {
        for (let t = t0; t < n; t++) { const id = key[t]; if (!id) continue; const o = t * c; let q = x[t] * 2, s0 = X[o] * q, s1 = X[o + 1] * q, s2 = X[o + 2] * q, s3 = c > 3 ? X[o + 3] * q : 0; let k = t - s; if (key[k] === id) { const g = x[k]; if (g > 0) { const m = k * c; s0 += X[m] * g; s1 += X[m + 1] * g; s2 += X[m + 2] * g; if (c > 3) s3 += X[m + 3] * g; q += g; } } k = t + s; if (key[k] === id) { const g = x[k]; if (g > 0) { const m = k * c; s0 += X[m] * g; s1 += X[m + 1] * g; s2 += X[m + 2] * g; if (c > 3) s3 += X[m + 3] * g; q += g; } } Y[o] = s0; Y[o + 1] = s1; Y[o + 2] = s2; if (c > 3) Y[o + 3] = s3; y[t] = q; }
        const d = s * W; for (let t = t0; t < n; t++) { const id = key[t]; if (!id) continue; const o = t * c; let q = y[t] * 2, s0 = Y[o] * 2, s1 = Y[o + 1] * 2, s2 = Y[o + 2] * 2, s3 = c > 3 ? Y[o + 3] * 2 : 0; let k = t - d; if (k >= t0 && key[k] === id) { const m = k * c; s0 += Y[m]; s1 += Y[m + 1]; s2 += Y[m + 2]; if (c > 3) s3 += Y[m + 3]; q += y[k]; } k = t + d; if (k < n && key[k] === id) { const m = k * c; s0 += Y[m]; s1 += Y[m + 1]; s2 += Y[m + 2]; if (c > 3) s3 += Y[m + 3]; q += y[k]; } if (q > 0) { const v = 1 / q; X[o] = s0 * v; X[o + 1] = s1 * v; X[o + 2] = s2 * v; if (c > 3) X[o + 3] = s3 * v; x[t] = q < 1 ? q : 1; } else x[t] = 0; } }
      // What nobody could see, and the seam around each piece, takes on what is beside it, so that no dark rim shows where a wall ends
      const holes = []; for (let t = t0; t < n; t++) if (key[t] && !(x[t] > 0)) holes.push(t); for (const list of [holes, holes, holes, B.rim, B.rim]) for (const t of list) { if (x[t] > 0) continue; let q = 0, s0 = 0, s1 = 0, s2 = 0, s3 = 0; for (let j = -W; j <= W; j += W) for (let i = -1; i < 2; i++) { const k = t + j + i; if (k < t0 || k >= n || !(x[k] > 0)) continue; const m = k * c; s0 += X[m]; s1 += X[m + 1]; s2 += X[m + 2]; if (c > 3) s3 += X[m + 3]; q++; } if (q) { const o = t * c; X[o] = s0 / q; X[o + 1] = s1 / q; X[o + 2] = s2 / q; if (c > 3) X[o + 3] = s3 / q; x[t] = 1; } }
      return X;
    }
    const fb = new Float32Array(1), ub = new Uint32Array(fb.buffer);
    // two ways to write a colour in few bits: four halves, or three small numbers that share how large they are
    const wide = A => { const n = B.n * 4, o = new Uint16Array(n); for (let i = 0; i < n; i++) { const v = A[i]; if (!(v > 1e-8)) continue; fb[0] = sqrt(v); const u = ub[0], e = u >>> 23; if (e > 112) o[i] = e - 112 << 10 | u >>> 13 & 1023; } return o; }, slip = A => { const n = B.n, o = new Uint32Array(n); for (let i = 0; i < n; i++) { const a = A[i * 3], c = A[i * 3 + 1], e0 = A[i * 3 + 2]; let m = a > c ? a : c; if (e0 > m) m = e0; if (!(m > 1e-9)) continue; const r = sqrt(a), g = sqrt(c), b = sqrt(e0); fb[0] = sqrt(m); let e = max(-16, (ub[0] >>> 23) - 127) + 16, d = POW[e]; if (fb[0] * d + .5 >= 512) { e++; d /= 2; } o[i] = (r * d + .5 | 0) | (g * d + .5 | 0) << 9 | (b * d + .5 | 0) << 18 | e << 27; } return o; }, POW = Float64Array.from({ length: 40 }, (_, e) => 2 ** (24 - e));
    function show(only) {
      const { jobs, n, shown } = B, done = jobs.filter(j => j.H && j.r <= shown), all = shown >= 3, t0 = performance.now(); straight(done); const S = rounds(done, 5, only), t1 = performance.now(), A = pool('A', n * 4), w = pool('w', n), ways = all ? [1, 2, 4] : [2, 4, 2, 1], out = { t: 'light', k: shown };
      if (!only) { collect(done, S, 0, A, w); out.L0 = wide(even(A, w, 4, ways, 6)); collect(done, S, 3, A, w); out.L1 = slip(even(A, w, 3, all ? [1, 2] : [2, 1, 1], 4)); } collect(done, S, 6, A, w); out.L2 = slip(even(A, w, 3, ways, 6));
      out.ms = [t1 - t0, performance.now() - t1].map(Math.round); self.postMessage(out, [out.L2, out.L0, out.L1].filter(Boolean).map(a => a.buffer));
    }

    // ---------- who does what ----------
    const team = []; let busy = false, due = null, told = 0; const pipe = new MessageChannel(); let wakeUp = null; pipe.port1.onmessage = () => { const f = wakeUp; wakeUp = null; f?.(); }; const pause = () => new Promise(f => { wakeUp = f; pipe.port2.postMessage(0); });
    // the next piece of work: rays towards a sun that has moved come first, then the rounds in their order
    function next() { if (B.high) { const j = B.rounds[0].find(q => q.H && q.rev !== B.rev && !q.out); if (j) { j.out = true; return points(j, true); } } if (B.next < B.jobs.length) return points(B.jobs[B.next++]); return null; }
    const back = r => { const j = B.jobs[r.at]; j.out = false; file(r); if (r.rev !== B.rev) j.rev = -1; };
    function feed() { const rest = B.jobs.length - B.next; for (const h of team) { const most = max(1, min(6, Math.ceil(rest / (2 * team.length + 2)))); while (h.out < most) { const q = next(); if (!q) return; h.out++; h.port.postMessage(q, [q.P.buffer, q.D.buffer, q.own.buffer, q.room.buffer, q.no.buffer]); } } }
    const level = () => { let r = -1; while (r < 3 && !B.left[r + 1]) r++; return r; }, stale = () => B.high && B.rounds[0].some(j => j.H && j.rev !== B.rev);
    async function toil() {
      if (busy) return; busy = true;
      for (;;) {
        await pause(); if (!B?.ready) break; const r = level(); if (r > B.shown) { B.shown = r; due = 'all'; }
        if (due && B.shown >= 0 && !(due === 'sun' && stale())) { const d = due, old = stale(); due = null; show(d === 'sun' ? 'sun' : null); if (old) due = 'sun'; tell(); continue; }
        feed(); const q = next(); if (q) { back(look(q)); tell(); continue; } if (team.some(h => h.out)) { await new Promise(f => { rest = f; }); continue; } if (!due) break;
      }
      busy = false; if (B?.ready && !due && B.shown >= 3) { team.length = 0; for (const k in pools) delete pools[k]; self.postMessage({ t: 'done' }); }
    }
    let rest = null; const tell = () => { const t = performance.now(); if (t - told < 120) return; told = t; const n = B.jobs.length, d = B.left.reduce((s, v) => s + v, 0); self.postMessage({ t: 'part', p: .97 * (1 - d / n) }); };
    self.onmessage = e => {
      const q = e.data;
      if (q.t === 'help') { const p = e.ports[0]; p.onmessage = m => { lay(m.data); p.onmessage = work1; p.postMessage(0); }; const work1 = m => { const r = look(m.data); p.postMessage(r, goods(r)); }; return; }
      if (q.t === 'books') { const t0 = performance.now(); lay(q); books(q); const queue = [...e.ports], send = () => { const p = queue.shift(); if (!p || !B || B.jobs.length - B.next < 8) return; const d = { roots: q.roots, lamps: q.lamps }; for (const k of PARTS) d[k] = q[k].slice(); p.onmessage = () => { const h = { port: p, out: 0 }; p.onmessage = m => { h.out--; back(m.data); feed(); const f = rest; rest = null; f?.(); }; team.push(h); if (B?.ready) feed(); send(); }; p.postMessage(d, PARTS.map(k => d[k].buffer)); }; send(); self.postMessage({ t: 'laid', ms: Math.round(performance.now() - t0), jobs: B.jobs.length, points: B.jobs.reduce((s, j) => s + j.ids.length, 0), np: B.np }); return; }
      if (!B) return; const sun = q.sun; if (sun) { const moved = !B.sun || sun[0] * B.sun[0] + sun[1] * B.sun[1] + sun[2] * B.sun[2] < .9999995 || q.high !== B.high; if (moved) { B.sun = sun; B.high = q.high; B.rev++; if (!B.high) for (const j of B.jobs) if (j.day) { j.day.fill(0); j.rev = B.rev; } if (B.shown >= 0) due ||= 'sun'; } }
      if (q.ids) { const f = B.info; for (let i = 0; i < f.length; i++) f[i] = f[i] & 0xffffff00 | q.ids[i]; } if (q.mats) { paint(q.mats, q.wide); if (B.shown >= 0) due = 'all'; } B.ready = true; toil(); const f = rest; rest = null; f?.();
    };
  }
  if (typeof document === 'undefined') { work(); return {}; }

  // ==================== in the page ====================
  const T = THREE, ONE = [1], NONE = []; let href = '';
  const helper = () => { href ||= URL.createObjectURL(new Blob(['(' + work + ')()'], { type: 'text/javascript' })); return new Worker(href); };
  class Light {
    constructor(stage) { this.s = stage; this.ready = this.busy = false; this.part = 0; this.team = []; }
    get jobs() { return this.busy ? ONE : NONE; } get progress() { return this.busy ? this.part : 1; }
    async learn() { } step() { return false; } glimpse() { return null; }
    free() { for (const w of this.team) w.terminate(); this.team = []; this.from = null; for (const k of ['L0', 'L1', 'L2']) { this[k]?.dispose(); this[k] = null; } this.ready = this.busy = false; const U = this.s.U; U.uBaked.value = U.uInner.value = 0; U.uL0.value = U.uL1.value = U.uL2.value = this.s.white; }
    // hands what works.js prepared to the helpers
    *load(q, lamps, rooms, size) {
      this.free(); const few = lamps.map(({ x, y, z, power, room, kind, turn, up, r }) => ({ x, y, z, power, room, kind, turn, up, r })), cores = navigator.hardwareConcurrency || 4, count = Math.max(1, Math.min(this.s.care > 1 ? 2 : 4, cores - 1)), ports = []; this.from = q.from; this.w = 2048; this.h = size.H; yield;
      try { for (let i = 0; i < count; i++) this.team.push(helper()); } catch (e) { console.error(e); this.fail(); return; } const chief = this.team[0], live = () => this.team[0] === chief; for (const w of this.team) w.onerror = e => { e.preventDefault?.(); console.error('light:', e.message, e.lineno); if (live()) this.fail(); }; for (let i = 1; i < count; i++) { const c = new MessageChannel(); ports.push(c.port1); this.team[i].postMessage({ t: 'help' }, [c.port2]); }
      chief.onmessage = e => { if (live()) this.hear(e.data); }; this.t0 = performance.now(); this.log = []; const { box, kids, pts, kind, uv, info, tint, kin, dots, roots, near0 } = q; chief.postMessage({ t: 'books', box, kids, pts, kind, uv, info, tint, kin, dots, roots, near0, lamps: few, H: size.H, rows: size.rows, rects: size.rects }, [...ports, ...new Set([box, kids, pts, kind, uv, info, tint, kin].map(a => a.buffer))]); this.ready = true;
    }
    // without helpers the house keeps the plain light it came with
    fail() { for (const w of this.team) w.terminate(); this.team = []; this.busy = false; this.ready = true; setTimeout(() => { this.onshow?.(); this.onshow?.(); }, 30); }
    start(what = 'all') { if (!this.team.length) { if (what === 'all') this.fail(); return; } const s = this.s, d = s.U.uSunD.value, q = { t: 'go', sun: [d.x, d.y, d.z], high: s.day.el > -1 && s.day.dir[1] > 0 }; if (what !== 'sun') { q.mats = s.mats.slice(0, s.mats.length / 2); q.wide = Styles.SLOTS.length; if (this.ids) { q.ids = this.ids; this.ids = null; } } this.busy = true; if (what === 'all') this.part = 0; this.team[0].postMessage(q); }
    hear(q) { this.log?.push([q.t, q.k ?? q.ms ?? '', Math.round(performance.now() - this.t0), q.ms]); if (q.t === 'part') this.part = q.p; else if (q.t === 'done') { this.busy = false; this.part = 1; for (const w of this.team.slice(1)) w.terminate(); this.team.length = 1; } else if (q.t === 'light') { this.put('L0', q.L0, T.RGBAFormat, T.HalfFloatType); this.put('L1', q.L1, T.RGBFormat, T.UnsignedInt5999Type); this.put('L2', q.L2, T.RGBFormat, T.UnsignedInt5999Type); const U = this.s.U; U.uL0.value = this.L0; U.uL1.value = this.L1; U.uL2.value = this.L2; U.uLs.value.set(1 / this.w, 1 / this.h); U.uBaked.value = U.uInner.value = 1; this.onshow?.(); } }
    put(k, d, format, type) { if (!d) return; let t = this[k]; if (!t) { t = this[k] = new T.DataTexture(d, this.w, this.h, format, type); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; } else t.image = { data: d, width: this.w, height: this.h }; t.needsUpdate = true; }
    // new finishes: which surface each triangle now has
    repaint(floors) { if (!this.from) return false; let n = 0; for (const { v } of this.from) n += v.length; const ids = new Uint8Array(n); let o = 0; for (const { k, v } of this.from) { const f = floors.find(f => (f.garden ? -1 : f.k) === k), A = f?.solid.geometry.attributes.info.array; if (A) for (let j = 0; j < v.length; j++) ids[o + j] = A[v[j] * 4]; o += v.length; } this.ids = ids; return true; }
  }
  return { Light, work };
})();
