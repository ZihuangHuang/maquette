/* trace.js: reads a flat picture and returns clean outlines.
   No DOM, no three.js: every function takes and returns plain arrays. */
const Trace = (() => {
  const VOID = 255;

  // ---------- colour ----------
  const LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }
  function oklab(r, g, b) {
    r = LIN[r]; g = LIN[g]; b = LIN[b];
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  }
  function fromLab(L, a, b) {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return hex(...[4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
  }
  const labOf = h => oklab(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

  function toLab(img) {
    const n = img.width * img.height, d = img.data, lab = new Float32Array(n * 3);
    let last = -1, L = 0, A = 0, B = 0;
    for (let i = 0; i < n; i++) {
      const k = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
      if (k !== last) { [L, A, B] = oklab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); last = k; }
      lab[i * 3] = L; lab[i * 3 + 1] = A; lab[i * 3 + 2] = B;
    }
    return lab;
  }

  function blurLab(lab, w, h, r) {
    if (r < 1) return lab;
    let src = lab;
    for (let pass = 0; pass < 2; pass++) {
      const mid = new Float32Array(src.length), out = new Float32Array(src.length), k = 1 / (2 * r + 1);
      for (let c = 0; c < 3; c++) {
        for (let y = 0; y < h; y++) {
          let s = 0; const o = y * w;
          for (let x = -r; x <= r; x++) s += src[(o + Math.min(w - 1, Math.max(0, x))) * 3 + c];
          for (let x = 0; x < w; x++) {
            mid[(o + x) * 3 + c] = s * k;
            s += src[(o + Math.min(w - 1, x + r + 1)) * 3 + c] - src[(o + Math.max(0, x - r)) * 3 + c];
          }
        }
        for (let x = 0; x < w; x++) {
          let s = 0;
          for (let y = -r; y <= r; y++) s += mid[(Math.min(h - 1, Math.max(0, y)) * w + x) * 3 + c];
          for (let y = 0; y < h; y++) {
            out[(y * w + x) * 3 + c] = s * k;
            s += mid[(Math.min(h - 1, y + r + 1) * w + x) * 3 + c] - mid[(Math.max(0, y - r) * w + x) * 3 + c];
          }
        }
      }
      src = out;
    }
    return src;
  }

  // Marks pixels that sit inside an area of even colour, away from soft edges.
  function flatMap(lab, img) {
    const { width: w, height: h, data } = img, flat = new Uint8Array(w * h);
    let nFlat = 0, nSolid = 0;
    const far = (i, j) => Math.abs(lab[i * 3] - lab[j * 3]) + Math.abs(lab[i * 3 + 1] - lab[j * 3 + 1]) + Math.abs(lab[i * 3 + 2] - lab[j * 3 + 2]) > .035;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (data[i * 4 + 3] < 128) continue;
      nSolid++;
      if ((x && far(i, i - 1)) || (x < w - 1 && far(i, i + 1)) || (y && far(i, i - w)) || (y < h - 1 && far(i, i + w))) continue;
      flat[i] = 1; nFlat++;
    }
    return { flat, share: nFlat / Math.max(1, nSolid), solid: nSolid };
  }

  function palette(lab, img, flat, useFlat, maxColours) {
    const d = img.data, n = img.width * img.height, bins = new Map();
    for (let i = 0; i < n; i++) {
      if (d[i * 4 + 3] < 128 || (useFlat && !flat[i])) continue;
      const k = ((d[i * 4] >> 3) << 10) | ((d[i * 4 + 1] >> 3) << 5) | (d[i * 4 + 2] >> 3);
      let b = bins.get(k);
      if (!b) bins.set(k, b = [0, 0, 0, 0]);
      b[0]++; b[1] += lab[i * 3]; b[2] += lab[i * 3 + 1]; b[3] += lab[i * 3 + 2];
    }
    const pts = [...bins.values()].map(b => [b[1] / b[0], b[2] / b[0], b[3] / b[0], b[0]]).sort((a, b) => b[3] - a[3]).slice(0, 4000);
    if (!pts.length) return [];
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    let cs = [pts[0].slice()];
    const near = pts.map(p => d2(p, cs[0]));
    while (cs.length < 22) {
      let best = -1, at = 0;
      pts.forEach((p, i) => { const s = Math.sqrt(p[3]) * near[i]; if (s > best) { best = s; at = i; } });
      if (best <= 0) break;
      const c = pts[at].slice(); cs.push(c);
      pts.forEach((p, i) => { near[i] = Math.min(near[i], d2(p, c)); });
    }
    for (let it = 0; it < 10; it++) {
      const acc = cs.map(() => [0, 0, 0, 0]);
      for (const p of pts) {
        let bi = 0, bd = 9; cs.forEach((c, i) => { const v = d2(p, c); if (v < bd) { bd = v; bi = i; } });
        const a = acc[bi]; a[0] += p[0] * p[3]; a[1] += p[1] * p[3]; a[2] += p[2] * p[3]; a[3] += p[3];
      }
      cs = acc.filter(a => a[3]).map(a => [a[0] / a[3], a[1] / a[3], a[2] / a[3], a[3]]);
    }
    const total = cs.reduce((s, c) => s + c[3], 0);
    for (;;) {
      let bi = -1, bj = -1, bc = Infinity, closest = Infinity;
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        const v = d2(cs[i], cs[j]), ni = cs[i][3] / total, nj = cs[j][3] / total;
        const cost = v * Math.sqrt(ni * nj / (ni + nj));
        const forced = v < .045 ** 2 || Math.min(ni, nj) < .0006;
        const c = forced ? cost - 10 : cost;
        if (c < bc) { bc = c; bi = i; bj = j; closest = v; }
      }
      if (bi < 0 || (cs.length <= maxColours && bc >= -5)) break;
      const a = cs[bi], b = cs[bj], t = a[3] + b[3];
      cs[bi] = [(a[0] * a[3] + b[0] * b[3]) / t, (a[1] * a[3] + b[1] * b[3]) / t, (a[2] * a[3] + b[2] * b[3]) / t, t];
      cs.splice(bj, 1);
    }
    return cs;
  }

  function assign(lab, img, flat, useFlat, pal) {
    const { width: w, height: h, data } = img, n = w * h, out = new Uint8Array(n).fill(254);
    const dist = (i, k) => (lab[i * 3] - pal[k][0]) ** 2 + (lab[i * 3 + 1] - pal[k][1]) ** 2 + (lab[i * 3 + 2] - pal[k][2]) ** 2;
    let todo = [];
    for (let i = 0; i < n; i++) {
      if (data[i * 4 + 3] < 128) { out[i] = VOID; continue; }
      let b = 0, bd = 9;
      for (let k = 0; k < pal.length; k++) { const v = dist(i, k); if (v < bd) { bd = v; b = k; } }
      if (!useFlat || flat[i] || bd < .0012) out[i] = b; else todo.push(i);
    }
    // Soft edge pixels take the best match among the colours that touch them, so no false in-between outlines appear.
    for (let pass = 0; pass < 5 && todo.length; pass++) {
      const next = [], set = [];
      for (const i of todo) {
        const x = i % w, y = (i / w) | 0; let b = 254, bd = 9;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const l = out[Y * w + X]; if (l >= 254) continue;
          const v = dist(i, l); if (v < bd) { bd = v; b = l; }
        }
        b === 254 ? next.push(i) : set.push(i, b);
      }
      for (let k = 0; k < set.length; k += 2) out[set[k]] = set[k + 1];
      todo = next;
    }
    for (const i of todo) { let b = 0, bd = 9; for (let k = 0; k < pal.length; k++) { const v = dist(i, k); if (v < bd) { bd = v; b = k; } } out[i] = b; }
    return out;
  }

  // Melts specks smaller than minArea into whichever colour surrounds them most.
  function despeckle(lab, w, h, minArea) {
    const n = w * h, seen = new Int32Array(n), stack = new Int32Array(n); let id = 0;
    for (let s = 0; s < n; s++) {
      if (seen[s] || lab[s] === VOID) continue;
      const l = lab[s]; let top = 0, cnt = 0; const cells = [], edge = new Map(); id++;
      stack[top++] = s; seen[s] = id;
      while (top) {
        const i = stack[--top], x = i % w; cnt++;
        if (cells.length <= minArea) cells.push(i);
        for (let q = 0; q < 4; q++) {
          if ((q === 0 && !x) || (q === 1 && x === w - 1)) continue;
          const j = q === 0 ? i - 1 : q === 1 ? i + 1 : q === 2 ? i - w : i + w;
          if (j < 0 || j >= n) continue;
          if (lab[j] === l) { if (!seen[j]) { seen[j] = id; stack[top++] = j; } }
          else if (cnt <= minArea) edge.set(lab[j], (edge.get(lab[j]) || 0) + 1);
        }
      }
      if (cnt < minArea && edge.size) { const to = [...edge].sort((a, b) => b[1] - a[1])[0][0]; for (const i of cells) lab[i] = to; }
    }
  }

  // Bottom-to-top order: large grounds first, and anything enclosed by a colour goes above it.
  function order(lab, w, h, k) {
    const area = new Float64Array(k), rim = new Float64Array(k), touch = Array.from({ length: k }, () => new Float64Array(k));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = lab[i]; if (a === VOID) continue; area[a]++;
      if (!x || !y || x === w - 1 || y === h - 1) rim[a]++;
      if (x < w - 1 && lab[i + 1] !== a && lab[i + 1] !== VOID) { touch[a][lab[i + 1]]++; touch[lab[i + 1]][a]++; }
      if (y < h - 1 && lab[i + w] !== a && lab[i + w] !== VOID) { touch[a][lab[i + w]]++; touch[lab[i + w]][a]++; }
    }
    const all = area.reduce((s, v) => s + v, 0), rims = rim.reduce((s, v) => s + v, 0) || 1;
    const ids = [...area.keys()].sort((a, b) => (area[b] / all + rim[b] / rims * .8) - (area[a] / all + rim[a] / rims * .8));
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < ids.length; i++) for (let j = 0; j < i; j++) {
      const lo = ids[j], hi = ids[i], t = touch[lo].reduce((s, v) => s + v, 0);
      if (!rim[lo] && t && touch[lo][hi] / t > .85) { ids.splice(j, 1); ids.splice(i, 0, lo); j = i; }
    }
    return ids;
  }

  // ---------- outlines ----------
  // Turns a yes/no mask into a field whose .5 line runs exactly where the soft edge says it should.
  function coverage(inside, w, h, frac) {
    const f = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = inside[i];
      const edge = (x && inside[i - 1] !== a) || (x < w - 1 && inside[i + 1] !== a) || (y && inside[i - w] !== a) || (y < h - 1 && inside[i + w] !== a);
      if (!edge) { f[i] = a; continue; }
      const t = frac(i, x, y);
      f[i] = a ? Math.max(.52, Math.min(1, t)) : Math.min(.48, Math.max(0, t));
    }
    return f;
  }
  function soften(f, w, h, passes) {
    let src = f;
    for (let p = 0; p < passes; p++) {
      const mid = new Float32Array(w * h), out = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; mid[i] = .5 * src[i] + .25 * (src[x ? i - 1 : i] + src[x < w - 1 ? i + 1 : i]); }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; out[i] = .5 * mid[i] + .25 * (mid[y ? i - w : i] + mid[y < h - 1 ? i + w : i]); }
      src = out;
    }
    return src;
  }

  // Marching squares. Returns closed loops with the solid on the left of travel.
  function loops(f, w, h) {
    const W = w + 2, H = h + 2, g = new Float32Array(W * H);
    for (let y = 0; y < h; y++) g.set(f.subarray(y * w, y * w + w), (y + 1) * W + 1);
    const next = new Int32Array(W * H * 2).fill(-1), starts = [];
    const add = (a, b) => { next[a] = b; starts.push(a); };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const i = y * W + x, a = g[i], b = g[i + 1], c = g[i + W + 1], d = g[i + W];
      const m = (a >= .5) | (b >= .5) << 1 | (c >= .5) << 2 | (d >= .5) << 3;
      if (!m || m === 15) continue;
      const T = i * 2, L = i * 2 + 1, R = (i + 1) * 2 + 1, B = (i + W) * 2;
      switch (m) {
        case 1: add(T, L); break; case 2: add(R, T); break; case 4: add(B, R); break; case 8: add(L, B); break;
        case 3: add(R, L); break; case 6: add(B, T); break; case 12: add(L, R); break; case 9: add(T, B); break;
        case 7: add(B, L); break; case 14: add(L, T); break; case 13: add(T, R); break; case 11: add(R, B); break;
        case 5: if ((a + b + c + d) / 4 >= .5) { add(T, R); add(B, L); } else { add(T, L); add(B, R); } break;
        case 10: if ((a + b + c + d) / 4 >= .5) { add(L, T); add(R, B); } else { add(R, T); add(L, B); } break;
      }
    }
    const out = [];
    for (const s of starts) {
      if (next[s] < 0) continue;
      const pts = []; let e = s;
      while (next[e] >= 0) {
        const i = e >> 1, x = i % W, y = (i / W) | 0, v = e & 1, a = g[i], b = g[v ? i + W : i + 1], t = (.5 - a) / (b - a || 1e-6);
        pts.push(v ? [x - 1, y - 1 + t] : [x - 1 + t, y - 1]);
        const nx = next[e]; next[e] = -1; e = nx;
      }
      if (pts.length > 3) out.push(pts);
    }
    return out;
  }

  const areaOf = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };

  function reduce(pts, tol) {
    const n = pts.length; if (n < 5) return pts;
    let far = 0, fd = -1;
    for (let i = 1; i < n; i++) { const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
    const keep = new Uint8Array(n + 1); keep[0] = keep[far] = keep[n] = 1;
    const at = i => pts[i % n], st = [[0, far], [far, n]];
    while (st.length) {
      const [a, b] = st.pop(); if (b - a < 2) continue;
      const A = at(a), B = at(b), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-9; let m = 0, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - A[0]) * dy - (pts[i][1] - A[1]) * dx) / L; if (d > m) { m = d; mi = i; } }
      if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }

  const turn = (a, b, c) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1]; return Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2); };

  // Pixels round off sharp corners. Where two long edges almost meet, put the true corner back.
  function sharpen(p) {
    for (let guard = 0, i = 0; i < p.length && p.length > 4 && guard < 4000; guard++) {
      const n = p.length, a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
      const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (len < 3.2) {
        const t1 = turn(a, b, c), t2 = turn(b, c, d), la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(d[0] - c[0], d[1] - c[1]);
        if (t1 * t2 > 0 && Math.abs(t1 + t2) > .7 && Math.abs(t1 + t2) < 2.6 && la > len && lb > len) {
          const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], den = x1 * y2 - y1 * x2;
          if (Math.abs(den) > 1e-6) {
            const s = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / den, q = [a[0] + x1 * s, a[1] + y1 * s];
            if (Math.hypot(q[0] - (b[0] + c[0]) / 2, q[1] - (b[1] + c[1]) / 2) < 3.5) { p[i] = q; p.splice((i + 1) % n, 1); if (i) i--; continue; }
          }
        }
      }
      i++;
    }
    return p;
  }

  // Rounds gentle bends into true curves and leaves real corners alone.
  function curve(p, step = .14) {
    const n = p.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], t = Math.abs(turn(a, b, c));
      if (t > .72 || t < .02) { out.push(b); continue; }
      const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const ka = Math.min(la / 2, lb) / la, kb = Math.min(lb / 2, la) / lb;
      const s = [b[0] + (a[0] - b[0]) * ka, b[1] + (a[1] - b[1]) * ka], e = [b[0] + (c[0] - b[0]) * kb, b[1] + (c[1] - b[1]) * kb];
      const m = Math.max(2, Math.ceil(t / step));
      for (let k = 0; k <= m; k++) { const u = k / m, v = 1 - u; out.push([v * v * s[0] + 2 * u * v * b[0] + u * u * e[0], v * v * s[1] + 2 * u * v * b[1] + u * u * e[1]]); }
    }
    return out.filter((q, i) => { const r = out[(i + 1) % out.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > .05; });
  }

  const within = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > pt[1]) !== (poly[j][1] > pt[1]) && pt[0] < (poly[j][0] - poly[i][0]) * (pt[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };

  // Field to solid shapes: [{outer, holes, box, area}]
  function shapes(f, w, h, { tol = .32, minArea = 12, step, bend = true } = {}) {
    const outer = [], holes = [];
    for (const raw of loops(f, w, h)) {
      const s = areaOf(raw); if (Math.abs(s) < minArea) continue;
      const q = sharpen(reduce(raw, tol)), p = bend ? curve(q, step) : q; if (p.length < 3) continue;
      (s > 0 ? outer : holes).push(p);
    }
    const res = outer.map(p => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } return { outer: p, holes: [], box: [x0, y0, x1, y1], area: Math.abs(areaOf(p)) }; }).sort((a, b) => a.area - b.area);
    for (const hole of holes) { const q = hole[0], o = res.find(o => q[0] >= o.box[0] && q[0] <= o.box[2] && q[1] >= o.box[1] && q[1] <= o.box[3] && within(q, o.outer)); if (o) o.holes.push(hole); }
    return res.sort((a, b) => b.area - a.area);
  }

  // ---------- distance, for walls and rooms ----------
  function distance(solid, w, h) {      // distance from each solid pixel to the nearest empty one
    const INF = 1e12, f = new Float64Array(w * h), m = Math.max(w, h), v = new Int32Array(m), z = new Float64Array(m + 1), d = new Float64Array(m), o = new Float64Array(m);
    for (let i = 0; i < w * h; i++) f[i] = solid[i] ? INF : 0;
    const line = n => {
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) {
        let s = ((d[q] + q * q) - (d[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((d[q] + q * q) - (d[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) ** 2 + d[v[k]]; }
    };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) d[y] = f[y * w + x]; line(h); for (let y = 0; y < h; y++) f[y * w + x] = o[y]; }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) d[x] = f[y * w + x]; line(w); for (let x = 0; x < w; x++) out[y * w + x] = Math.min(1e5, Math.sqrt(o[x])); }
    return out;
  }

  function pieces(mask, w, h) {
    const id = new Int32Array(w * h), st = new Int32Array(w * h), list = [null]; let n = 0;
    for (let s = 0; s < w * h; s++) {
      if (!mask[s] || id[s]) continue;
      let top = 0; const info = { area: 0, rim: false, sx: 0, sy: 0 }; n++; st[top++] = s; id[s] = n;
      while (top) {
        const i = st[--top], x = i % w, y = (i / w) | 0; info.area++; info.sx += x; info.sy += y;
        if (!x || !y || x === w - 1 || y === h - 1) info.rim = true;
        if (x && mask[i - 1] && !id[i - 1]) { id[i - 1] = n; st[top++] = i - 1; }
        if (x < w - 1 && mask[i + 1] && !id[i + 1]) { id[i + 1] = n; st[top++] = i + 1; }
        if (y && mask[i - w] && !id[i - w]) { id[i - w] = n; st[top++] = i - w; }
        if (y < h - 1 && mask[i + w] && !id[i + w]) { id[i + w] = n; st[top++] = i + w; }
      }
      list.push(info);
    }
    return { id, list };
  }

  // A drawing made here brings its own list of ink colours, so nothing has to be guessed and a thin line is never lost.
  const packed = h => (255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0, whole = img => new Uint32Array(img.data.buffer, img.data.byteOffset, img.width * img.height);
  function inksIn(img, inks) { const v = whole(img), n = new Map(); for (let i = 0; i < v.length; i++) n.set(v[i], (n.get(v[i]) || 0) + 1); return inks.filter((h, i) => inks.indexOf(h) === i && n.get(packed(h)) > 2); }
  function exactly(img, inks) { const v = whole(img), set = new Set(inks.map(packed)), out = new Uint8Array(v.length); for (let i = 0; i < v.length; i++) out[i] = set.has(v[i]) ? 1 : 0; return out; }

  // ---------- the four readings of a design ----------
  function read(img, { colours = 8, detail = .5, smooth = 0, inks } = {}) {
    const { width: w, height: h } = img, lab = toLab(img), known = inks && colours >= 10 ? inksIn(img, inks) : null;
    let fm = flatMap(lab, img), photo = !known && fm.share < .62, src = lab;
    const r = Math.round(smooth * 6) + (photo ? 2 : 0);
    if (r) { src = blurLab(lab, w, h, r); if (!photo) fm = flatMap(src, img); }
    if (known) fm = { flat: exactly(img, known), share: 1 }; const useFlat = !photo && fm.share > .2;
    const pal = known ? known.map(labOf) : palette(src, img, fm.flat, useFlat, colours);
    const labels = assign(known ? lab : src, img, fm.flat, useFlat, pal);
    const speck = Math.round(w * h * (photo ? .0009 : .00009) * (.15 + (1 - detail) * 1.7) ** 2) + 3;
    despeckle(labels, w, h, speck); despeckle(labels, w, h, speck);
    const d = img.data, sum = pal.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < w * h; i += 3) { const l = labels[i]; if (l === VOID || (useFlat && !fm.flat[i])) continue; const s = sum[l]; s[0] += d[i * 4]; s[1] += d[i * 4 + 1]; s[2] += d[i * 4 + 2]; s[3]++; }
    const hexes = known || sum.map(s => s[3] ? hex(s[0] / s[3], s[1] / s[3], s[2] / s[3]) : '#888888');
    let open = 0, off = 0, cnt = 0; for (let i = 0; i < w * h; i += 7) { const l = labels[i]; if (l === VOID) { open++; continue; } if (useFlat && !fm.flat[i]) continue; off += Math.sqrt((src[i * 3] - pal[l][0]) ** 2 + (src[i * 3 + 1] - pal[l][1]) ** 2 + (src[i * 3 + 2] - pal[l][2]) ** 2); cnt++; }
    return { w, h, img, lab: src, pal, hexes, labels, photo, shaded: photo || off / Math.max(1, cnt) > .016, cutout: open > w * h * .02 / 7, order: order(labels, w, h, pal.length).filter(k => sum[k][3]), share: sum.map(s => s[3] * 3 / (w * h)) };
  }

  // What is this picture? A drawing in ink, a photograph, or flat artwork.
  function guess(r) {
    let ink = 0, paper = 0, grey = 0, n = 0;
    for (let i = 0; i < r.w * r.h; i += 5) { if (r.labels[i] === VOID) continue; n++; const L = r.lab[i * 3], c = Math.hypot(r.lab[i * 3 + 1], r.lab[i * 3 + 2]); if (c < .035) grey++; if (L < .45) ink++; if (L > .88) paper++; }
    return grey / n > .9 && paper / n > .55 && ink / n > .008 && ink / n < .35 ? 'plan' : r.shaded ? 'pins' : 'stack';
  }

  function sheetField(r, inSet, smooth) {
    const { w, h, labels, lab, pal, img } = r, inside = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) inside[i] = labels[i] !== VOID && inSet[labels[i]] ? 1 : 0;
    const frac = (i, x, y) => {
      const me = inside[i]; let A = -1, B = -1, ad = 9, bd = 9, hole = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const l = labels[Y * w + X]; if (l === VOID) { hole = true; continue; }
        const v = (lab[i * 3] - pal[l][0]) ** 2 + (lab[i * 3 + 1] - pal[l][1]) ** 2 + (lab[i * 3 + 2] - pal[l][2]) ** 2;
        if (inSet[l]) { if (v < ad) { ad = v; A = l; } } else if (v < bd) { bd = v; B = l; }
      }
      if (hole && B < 0) return img.data[i * 4 + 3] / 255;
      if (A < 0 || B < 0) return me ? 1 : 0;
      const a = pal[A], b = pal[B], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      return ((lab[i * 3] - b[0]) * u[0] + (lab[i * 3 + 1] - b[1]) * u[1] + (lab[i * 3 + 2] - b[2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1);
    };
    return soften(coverage(inside, w, h, r.photo ? (i => inside[i]) : frac), w, h, (r.photo ? 5 : 1) + Math.round(smooth * 6));
  }

  // Each sheet also covers everything above it, the way a paper-cut or contour model is really built.
  function stack(r, ids, { smooth = 0 } = {}) {
    const out = [];
    for (let k = 0; k < ids.length; k++) {
      const inSet = r.pal.map((_, i) => ids.indexOf(i) >= k), f = sheetField(r, inSet, smooth);
      out.push({ label: ids[k], shapes: shapes(f, r.w, r.h, { tol: r.photo ? .6 : .32, minArea: r.photo ? 60 : 12 }) });
    }
    return out;
  }

  // Many plans draw a wall as two thin lines with nothing between. Find those strips so they can be filled.
  // most is the widest gap that can still be a wall. Stairs and windows are three or more strips side by side, so they are left alone.
  function hollow(mask, w, h, most) {
    const n = w * h, add = new Uint8Array(n), strips = [];
    for (const dir of [0, 1]) {      // 0: gaps along a row, so upright walls. 1: gaps down a column, so level walls.
      const cand = new Uint8Array(n), lines = dir ? w : h, len = dir ? h : w, at = dir ? (i, r) => i * w + r : (i, r) => r * w + i;
      for (let r = 0; r < lines; r++) for (let i = 0, last = -1; i < len; i++) if (mask[at(i, r)]) { const g = i - last - 1; if (last >= 0 && g >= 2 && g <= most) for (let k = last + 1; k < i; k++) cand[at(k, r)] = 1; last = i; }
      const p = pieces(cand, w, h), box = p.list.map(() => [w, h, -1, -1]);
      for (let i = 0; i < n; i++) if (p.id[i]) { const b = box[p.id[i]], x = i % w, y = (i / w) | 0; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
      const mine = []; for (let k = 1; k < p.list.length; k++) { const b = box[k], a = dir ? [b[0], b[2], b[1], b[3]] : [b[1], b[3], b[0], b[2]], long = a[1] - a[0] + 1, t = p.list[k].area / long; if (long < Math.max(8, t * 2.2) || a[3] - a[2] + 1 > t * 1.7 + 2) continue; mine.push({ k, p, a, long, t, side: 1 }); }
      mine.sort((q, r) => q.a[2] - r.a[2]); const next = mine.map(q => mine.find(r => r !== q && r.a[2] > q.a[3] && r.a[2] - q.a[3] <= 5 && Math.min(q.a[1], r.a[1]) - Math.max(q.a[0], r.a[0]) > .7 * Math.max(q.long, r.long)));
      const seen = new Set(); for (const q of mine) { if (seen.has(q)) continue; const run = []; for (let r = q; r && !seen.has(r); r = next[mine.indexOf(r)]) { seen.add(r); run.push(r); } for (const r of run) r.side = run.length; }
      strips.push(...mine.filter(q => q.side < 3));
    }
    if (!strips.length) return null; const by = new Float64Array(most + 4); for (const s of strips) { const k = Math.round(s.t); by[k] += s.long; if (k) by[k - 1] += s.long * .6; by[k + 1] += s.long * .6; }
    const usual = by.indexOf(Math.max(...by)), good = new Map(); for (const s of strips) if (s.t > usual * .27 && s.t < usual * 1.7) { if (!good.has(s.p)) good.set(s.p, new Set()); good.get(s.p).add(s.k); }
    for (const [p, set] of good) for (let i = 0; i < n; i++) if (set.has(p.id[i])) add[i] = 1;
    // Where walls meet there are no lines across, which leaves a small square open. It has filled wall on at least two sides.
    const far = Math.ceil(usual * 1.9) + 2, look = (i, step, room) => { for (let k = 1, j = i + step; k <= Math.min(far, room); k++, j += step) { if (add[j] === 1) return 2; if (mask[j]) return 1; } return 0; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (mask[i] || add[i]) continue; const a = look(i, -1, x), b = a && look(i, 1, w - 1 - x), c = b && look(i, -w, y), d = c && look(i, w, h - 1 - y); if (d && (a === 2) + (b === 2) + (c === 2) + (d === 2) >= 2) add[i] = 3; }
    // A small closed ring is a bed, a table or a sofa drawn with a double edge. A room that small is joined to other walls.
    const p = pieces(add, w, h), box = p.list.map(() => [w, h, -1, -1]), out = new Set(), deep = distance(mask, w, h), full = Math.max(2.6, usual * .32); for (let i = 0; i < n; i++) if (p.id[i]) { const b = box[p.id[i]], x = i % w, y = (i / w) | 0; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
    for (let k = 1; k < p.list.length; k++) { const [x0, y0, x1, y1] = box[k], W = x1 - x0 + 3, H = y1 - y0 + 3; if (Math.max(W, H) > most * 7.2) continue;
      // Standing alone, it must at least be straight and as thick as a wall, unless it meets something solid such as a column.
      let meets = false; for (let y = Math.max(0, y0 - 4); y <= Math.min(h - 1, y1 + 4) && !meets; y++) for (let x = Math.max(0, x0 - 4); x <= Math.min(w - 1, x1 + 4); x++) if (deep[y * w + x] > full) { meets = true; break; }
      if (!meets && (Math.min(W, H) - 2 > usual * 1.7 + 2 || Math.min(W, H) - 2 < usual * .72)) { out.add(k); continue; }
      const open = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + x0 - 1, Y = y + y0 - 1; open[y * W + x] = X >= 0 && Y >= 0 && X < w && Y < h && p.id[Y * w + X] === k ? 0 : 1; } if (pieces(open, W, H).list.some((q, j) => j && !q.rim && q.area > W * H * .18)) out.add(k); }
    if (out.size) for (let i = 0; i < n; i++) if (out.has(p.id[i])) add[i] = 0; return add;
  }

  function plan(img, { ink = .5, thin = .5, metres = 16, hollow: fill = false } = {}) {
    const { width: w, height: h } = img, n = w * h, lab = toLab(img), L = new Float32Array(n), hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) { L[i] = img.data[i * 4 + 3] < 128 ? 1 : lab[i * 3]; hist[Math.min(255, Math.max(0, (L[i] * 255) | 0))]++; }
    const pct = p => { let s = 0; for (let i = 0; i < 256; i++) { s += hist[i]; if (s >= n * p) return i / 255; } return 1; };
    const hi = pct(.75), lo = Math.min(pct(.01), hi - .2), c = new Float32Array(n), mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) { c[i] = Math.min(1, Math.max(0, (hi - L[i]) / (hi - lo))); mask[i] = c[i] > .25 + ink * .5 ? 1 : 0; }
    let faint = null; if (fill) { const thinner = faint = new Uint8Array(n); for (let i = 0; i < n; i++) thinner[i] = c[i] > .06 + ink * .26 ? 1 : 0; const add = hollow(thinner, w, h, Math.round(Math.max(6, Math.min(26, .42 * w / metres)))); if (add) for (let i = 0; i < n; i++) if (add[i]) { mask[i] = 1; c[i] = 1; } }
    const D = distance(mask, w, h), peaks = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, d = D[i]; if (d > 1 && d >= D[i - 1] && d >= D[i + 1] && d >= D[i - w] && d >= D[i + w]) peaks.push(d); }
    peaks.sort((a, b) => a - b);
    const wall = peaks.length ? peaks[Math.floor(peaks.length * .85)] : 2, cut = Math.max(1.1, wall * (.06 + thin * .68));
    const core = new Uint8Array(n); for (let i = 0; i < n; i++) core[i] = D[i] >= cut ? 0 : 1;
    const back = distance(core, w, h), walls = new Uint8Array(n);
    for (let i = 0; i < n; i++) walls[i] = mask[i] && back[i] <= cut + .6 ? 1 : 0;
    const p = pieces(walls, w, h), minW = Math.max(40, n * .00018);
    for (let i = 0; i < n; i++) if (walls[i] && p.list[p.id[i]].area < minW) walls[i] = 0;
    const f = soften(coverage(walls, w, h, i => c[i]), w, h, 1);
    // openings: a gap in a wall that carries on along the same line. If ink runs along the gap it is glass.
    const mpp = metres / w, reach = 5 / mpp, thick = wall * 2, barrier = Uint8Array.from(walls), gaps = [];
    const scan = (len, lines, at, dir) => { for (let r = 0; r < lines; r++) { let a0 = -1, a1 = -1, i = 0; while (i < len) { while (i < len && !walls[at(i, r)]) i++; if (i >= len) break; const b0 = i; while (i < len && walls[at(i, r)]) i++; const b1 = i; if (a1 > 0 && b0 - a1 > thick * .7 && b0 - a1 < reach && Math.max(a1 - a0, b1 - b0) > thick * 1.9) { let on = 0, pale = 0; for (let k = a1; k < b0; k++) { barrier[at(k, r)] = 1; on += mask[at(k, r)]; if (faint) pale += faint[at(k, r)]; } gaps.push({ dir, r, a: a1, b: b0, ink: on / (b0 - a1) > .72, pale: pale / (b0 - a1) > .72 }); } a0 = b0; a1 = b1; } } };
    scan(w, h, (i, r) => r * w + i, 'h'); scan(h, w, (i, r) => i * w + r, 'v');
    const panes = [];
    for (const g of gaps) { let p = panes.find(p => p.dir === g.dir && Math.abs(p.a - g.a) < 5 && Math.abs(p.b - g.b) < 5 && g.r - p.r1 <= 2); if (!p) panes.push(p = { dir: g.dir, a: g.a, b: g.b, r0: g.r, r1: g.r, n: 0, ink: 0, pale: 0, lines: 0 }); p.r1 = g.r; p.n++; if (g.ink) p.ink++; if (g.pale) { p.pale++; if (!p.on) p.lines++; } p.on = g.pale; }
    const glass = panes.filter(p => (p.ink || p.lines > 1 || p.pale > 2) && p.n > thick * .4)      // a window is several fine lines, a single one is only an axis
      .map(p => { const m = (p.r0 + p.r1) / 2, t = Math.max(1.2, .035 / mpp), a = p.a - .6, b = p.b - .4; return p.dir === 'h' ? [[a, m - t], [b, m - t], [b, m + t], [a, m + t]] : [[m - t, a], [m + t, a], [m + t, b], [m - t, b]]; });
    // rooms: open space more than half a doorway from any wall, grown back out to the walls
    const free = new Uint8Array(n), shut = new Uint8Array(n); for (let i = 0; i < n; i++) { free[i] = walls[i] ? 0 : 1; shut[i] = barrier[i] ? 0 : 1; }
    const F = distance(shut, w, h), door = .42 / mpp, seed = new Uint8Array(n); for (let i = 0; i < n; i++) seed[i] = F[i] > door ? 1 : 0;
    const s = pieces(seed, w, h), id = Int32Array.from(s.id); let q = []; for (let i = 0; i < n; i++) if (id[i]) q.push(i);
    q.sort((a, b) => F[b] - F[a]);
    const buckets = Array.from({ length: Math.ceil(door) + 2 }, () => []);
    for (const i of q) if (F[i] <= door + 1.5) buckets[Math.ceil(door) + 1 - Math.min(Math.ceil(door), Math.floor(F[i]))]?.push(i);
    for (let b = 0; b < buckets.length; b++) for (let k = 0; k < buckets[b].length; k++) {
      const i = buckets[b][k], x = i % w;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && free[j] && !id[j]) { id[j] = id[i]; buckets[Math.max(b, Math.min(buckets.length - 1, Math.ceil(door) + 1 - Math.floor(F[j])))].push(j); }
    }
    const count = new Uint32Array(s.list.length), cx = new Float64Array(s.list.length), cy = new Float64Array(s.list.length);
    for (let i = 0; i < n; i++) if (id[i]) { count[id[i]]++; cx[id[i]] += i % w; cy[id[i]] += (i / w) | 0; }
    const rooms = [];
    for (let k = 1; k < s.list.length; k++) {
      const m2 = count[k] * mpp * mpp; if (s.list[k].rim || m2 < 1.2) continue;
      const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = id[i] === k ? 1 : 0;
      const sh = shapes(soften(coverage(m, w, h, i => id[i] === k ? 1 : 0), w, h, 2), w, h, { tol: .6, minArea: 60 });
      if (sh.length) rooms.push({ shapes: sh.slice(0, 1), m2, at: [s.list[k].sx / s.list[k].area, s.list[k].sy / s.list[k].area] });
    }
    rooms.sort((a, b) => b.m2 - a.m2);
    return { w, h, walls: shapes(f, w, h, { tol: .3, minArea: minW * .6 }), wallMask: walls, rooms: rooms.slice(0, 40), glass, wallPx: wall * 2 };
  }

  // Inflates a region like a cushion: a membrane pinned at its outline.
  function puff(field, w, h, reach = 26) {
    const u = new Float32Array(w * h), lam = 1 / (reach * reach), om = 1.82;
    const box = [w, h, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (field[y * w + x] > .02) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    const x0 = Math.max(1, box[0]), y0 = Math.max(1, box[1]), x1 = Math.min(w - 2, box[2]), y1 = Math.min(h - 2, box[3]);
    for (let it = 0; it < 130; it++) for (let c = 0; c < 2; c++) for (let y = y0; y <= y1; y++) for (let x = x0 + ((x0 + y + c) & 1); x <= x1; x += 2) {
      const i = y * w + x, f = field[i]; if (f < .02) continue;
      const v = (u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + f) / (4 + lam + (1 - f) * 3);
      u[i] += om * (v - u[i]);
    }
    const g = new Float32Array(w * h), top = reach * reach * .8;
    for (let i = 0; i < w * h; i++) g[i] = Math.max(0, u[i]) / top * Math.min(1, Math.max(0, (field[i] - .5) * 1.6));
    return g;     // height squared, so slopes stay smooth right up to the rim
  }

  return { read, guess, stack, plan, hollow, puff, sheetField, shapes, soften, coverage, pieces, distance, areaOf, oklab, fromLab, labOf, VOID };
})();
if (typeof module !== 'undefined') module.exports = Trace;
