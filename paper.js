/* paper.js: turns a photo of a drawing on paper into clean, flat artwork.
   No DOM: every function takes and returns { width, height, data } pictures and plain arrays. */
const Paper = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const picture = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });

  // ---------- where is the sheet? ----------
  function hull(pts) {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = list => { const o = []; for (const p of list) { while (o.length > 1) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; o.pop(); } o.push(p); } o.pop(); return o; };
    return [...half(pts), ...half(pts.slice().reverse())];
  }
  const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s / 2); };

  // Folds a many-sided outline down to four sides, each time giving up the edge that costs the least.
  // Rounded corners, a thumb on the edge or a curl in the paper therefore still leave the true corners.
  function quad(p) {
    p = p.slice(); const meet = (a, b, c, d) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], k = x1 * y2 - y1 * x2; if (Math.abs(k) < 1e-9) return null; const s = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / k; return s > 1 ? [a[0] + x1 * s, a[1] + y1 * s] : null; };
    while (p.length > 4) {
      const n = p.length; let best = Infinity, at = -1, to = null;
      for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], q = meet(a, b, d, c); if (!q) continue; const v = area([b, q, c]); if (v < best) { best = v; at = i; to = q; } }
      if (at < 0) return null; p[at] = to; p.splice((at + 1) % n, 1);
    }
    return p.length === 4 ? p : null;
  }

  // Corners clockwise from the top left, as fractions of the photo. Null when no sheet stands out.
  function find(img) {
    const { width: w, height: h, data: d } = img, n = w * h, v = new Float32Array(n), hist = new Float64Array(256);
    for (let i = 0; i < n; i++) v[i] = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);        // paper is bright in every channel, wood and skin are not
    const s = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, c = 0; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) { t += v[j * w + i]; c++; } s[y * w + x] = t / c; hist[(t / c) | 0]++; }
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i]; let wb = 0, sb = 0, top = -1, cut = 128, gapAt = 0;
    for (let i = 0; i < 255; i++) { wb += hist[i]; if (!wb || wb === n) continue; sb += i * hist[i]; const a = sb / wb, b = (sum - sb) / (n - wb), k = wb * (n - wb) * (a - b) ** 2; if (k > top) { top = k; cut = i; gapAt = b - a; } }
    if (gapAt < 28) return null;
    const seen = new Uint8Array(n), st = new Int32Array(n); let big = 0, edge = null;
    for (let q = 0; q < n; q++) {
      if (seen[q] || s[q] <= cut) continue; let t = 0, cnt = 0; const lo = new Int32Array(h).fill(w), hi = new Int32Array(h).fill(-1); st[t++] = q; seen[q] = 1;
      while (t) { const i = st[--t], x = i % w, y = (i / w) | 0; cnt++; if (x < lo[y]) lo[y] = x; if (x > hi[y]) hi[y] = x; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && s[j] > cut) { seen[j] = 1; st[t++] = j; } }
      if (cnt > big) { big = cnt; edge = { lo, hi }; }
    }
    if (big < n * .08) return null; const pts = []; for (let y = 0; y < h; y++) if (edge.hi[y] >= 0) pts.push([edge.lo[y], y], [edge.hi[y] + 1, y], [edge.lo[y], y + 1], [edge.hi[y] + 1, y + 1]);
    const rim = hull(pts), q = quad(rim); if (!q) return null; const A = area(q); if (area(rim) / A < .84 || big / A < .3 || A < n * .12) return null;
    if (q.some(p => p[0] < -w * .12 || p[1] < -h * .12 || p[0] > w * 1.12 || p[1] > h * 1.12)) return null;
    return upright(q.map(([x, y]) => [clamp(x / w, 0, 1), clamp(y / h, 0, 1)]), w / h);
  }
  function upright(q, ratio = 1) {
    const c = [0, 1].map(k => q.reduce((s, p) => s + p[k], 0) / 4), a = q.slice().sort((p, r) => Math.atan2(p[1] - c[1], (p[0] - c[0]) * ratio) - Math.atan2(r[1] - c[1], (r[0] - c[0]) * ratio)); let k = 0, best = Infinity;
    a.forEach((p, i) => { const v = p[0] * ratio + p[1]; if (v < best) { best = v; k = i; } }); return [...a.slice(k), ...a.slice(0, k)];
  }

  // Output size for a sheet with these corners, keeping its proportions.
  function size(q, w, h, long) {
    const p = q.map(([x, y]) => [x * w, y * h]), W = (dist(p[0], p[1]) + dist(p[3], p[2])) / 2, H = (dist(p[0], p[3]) + dist(p[1], p[2])) / 2, k = long / Math.max(W, H, 1);
    return [Math.max(16, Math.round(W * k)), Math.max(16, Math.round(H * k))];
  }

  // Pulls the four corners square, as if the camera had been straight above.
  function flatten(img, q, W, H, inset = .006) {
    const { width: w, height: h, data: s } = img, out = picture(W, H), o = out.data, p = q.map(([x, y]) => [x * w - .5, y * h - .5]);
    const dx1 = p[1][0] - p[2][0], dx2 = p[3][0] - p[2][0], sx = p[0][0] - p[1][0] + p[2][0] - p[3][0], dy1 = p[1][1] - p[2][1], dy2 = p[3][1] - p[2][1], sy = p[0][1] - p[1][1] + p[2][1] - p[3][1], den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den, a = p[1][0] - p[0][0] + g * p[1][0], b = p[3][0] - p[0][0] + k * p[3][0], d = p[1][1] - p[0][1] + g * p[1][1], e = p[3][1] - p[0][1] + k * p[3][1];
    const n = Math.max(1, Math.min(3, Math.round(Math.max(dist(p[0], p[1]) / W, dist(p[0], p[3]) / H))));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let R = 0, G = 0, B = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = inset + (x + (i + .5) / n) / W * (1 - 2 * inset), v = inset + (y + (j + .5) / n) / H * (1 - 2 * inset), z = g * u + k * v + 1, X1 = (a * u + b * v + p[0][0]) / z, Y1 = (d * u + e * v + p[0][1]) / z, X = X1 < 0 ? 0 : X1 > w - 1.001 ? w - 1.001 : X1, Y = Y1 < 0 ? 0 : Y1 > h - 1.001 ? h - 1.001 : Y1;
        const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i0 = (y0 * w + x0) * 4, i1 = i0 + (x0 < w - 1 ? 4 : 0), i2 = i0 + (y0 < h - 1 ? w * 4 : 0), i3 = i2 + (x0 < w - 1 ? 4 : 0), A = (1 - fx) * (1 - fy), C = fx * (1 - fy), D = (1 - fx) * fy, E = fx * fy;
        R += s[i0] * A + s[i1] * C + s[i2] * D + s[i3] * E; G += s[i0 + 1] * A + s[i1 + 1] * C + s[i2 + 1] * D + s[i3 + 1] * E; B += s[i0 + 2] * A + s[i1 + 2] * C + s[i2 + 2] * D + s[i3 + 2] * E;
      }
      const i = (y * W + x) * 4, m = n * n; o[i] = R / m; o[i + 1] = G / m; o[i + 2] = B / m; o[i + 3] = 255;
    }
    return out;
  }

  // ---------- light: what would blank paper look like at each spot? ----------
  function daylight(img) {
    const { width: w, height: h, data: d } = img, step = Math.max(6, Math.round(Math.max(w, h) / 30)), gx = Math.ceil(w / step), gy = Math.ceil(h / step), g = new Float32Array(gx * gy * 3), L = new Float32Array(gx * gy);
    for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) {
      const px = []; for (let j = y * step; j < Math.min(h, (y + 1) * step); j += 1) for (let i = x * step; i < Math.min(w, (x + 1) * step); i += 1) { const p = (j * w + i) * 4; px.push([d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11, d[p], d[p + 1], d[p + 2]]); }
      px.sort((a, b) => a[0] - b[0]); const a = Math.floor(px.length * .7), b = Math.max(a + 1, Math.floor(px.length * .95)), k = y * gx + x; for (let i = a; i < b; i++) for (let c = 0; c < 3; c++) g[k * 3 + c] += px[i][c + 1] / (b - a); L[k] = g[k * 3] * .3 + g[k * 3 + 1] * .59 + g[k * 3 + 2] * .11;
    }
    const by = [...L.keys()].sort((a, b) => L[b] - L[a]), best = by.slice(0, Math.max(3, by.length * .25 | 0)), mid = c => { const l = best.map(k => g[k * 3 + c] / Math.max(1, L[k])).sort((a, b) => a - b); return l[l.length >> 1]; }, tone = [mid(0), mid(1), mid(2)], full = L[by[by.length * .08 | 0]];
    // A block counts as paper if it has the paper's tint and is not far darker than the paper beside it.
    const ok = new Uint8Array(gx * gy); let any = 0; for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { const k = y * gx + x; let near = 0; for (let j = Math.max(0, y - 2); j <= Math.min(gy - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(gx - 1, x + 2); i++) near = Math.max(near, L[j * gx + i]); const off = Math.max(...[0, 1, 2].map(c => Math.abs(g[k * 3 + c] / Math.max(1, L[k]) - tone[c]))); if (off < .1 && L[k] > near * .72 && L[k] > full * .34) { ok[k] = 1; any++; } }
    if (!any) { ok[by[0]] = 1; }
    for (let left = 1, guard = 0; left && guard < 80; guard++) { left = 0; const add = []; for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { const k = y * gx + x; if (ok[k]) continue; const s = [0, 0, 0]; let n = 0; for (let j = Math.max(0, y - 1); j <= Math.min(gy - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(gx - 1, x + 1); i++) if (ok[j * gx + i]) { for (let c = 0; c < 3; c++) s[c] += g[(j * gx + i) * 3 + c]; n++; } if (n) add.push([k, s.map(v => v / n)]); else left++; } for (const [k, s] of add) { ok[k] = 1; for (let c = 0; c < 3; c++) g[k * 3 + c] = s[c]; } }
    const f = new Float32Array(g.length); for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) for (let c = 0; c < 3; c++) { let s = 0, n = 0; for (let j = Math.max(0, y - 1); j <= Math.min(gy - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(gx - 1, x + 1); i++) { const q = i === x && j === y ? 4 : 1; s += g[(j * gx + i) * 3 + c] * q; n += q; } f[(y * gx + x) * 3 + c] = s / n; }
    return { f, gx, gy, step, tone };
  }

  // The same, close up: brighten away everything thinner than a pen line, then shrink back. This keeps the exact edge of a shadow.
  function closeup(img) {
    const { width: W, height: H, data: d } = img, k = Math.max(1, Math.round(Math.max(W, H) / 420)), w = Math.ceil(W / k), h = Math.ceil(H / k), r = Math.max(3, Math.round(Math.max(w, h) * .017)), out = [];
    const run = (src, len, lines, stepIn, stepOut, up) => { const dst = new Float32Array(src.length), q = new Int32Array(len); for (let l = 0; l < lines; l++) { let a = 0, b = 0; const o = l * stepOut; for (let i = 0; i < len + r; i++) { if (i < len) { const v = src[o + i * stepIn]; while (b > a && (up ? src[o + q[b - 1] * stepIn] <= v : src[o + q[b - 1] * stepIn] >= v)) b--; q[b++] = i; } const c = i - r; if (c >= 0) { while (q[a] < c - r) a++; dst[o + c * stepIn] = src[o + q[a] * stepIn]; } } } return dst; };
    for (let c = 0; c < 3; c++) { let g = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, n = 0; for (let j = y * k; j < Math.min(H, y * k + k); j++) for (let i = x * k; i < Math.min(W, x * k + k); i++) { t += d[(j * W + i) * 4 + c]; n++; } g[y * w + x] = t / n; } g = Trace.soften(g, w, h, 1); for (const up of [true, false]) g = run(run(g, w, h, 1, w, up), h, w, w, 1, up); out.push(Trace.soften(g, w, h, 1)); }
    return { g: out, w, h, k };
  }

  // ---------- pens: which marks are there, and in which colours? ----------
  // pick: 0 takes only bold marks, 1 takes the faintest pencil. weight: how thick thin lines become.
  function clean(img, { pick = .5, weight = .5 } = {}) {
    const { width: w, height: h, data: d } = img, n = w * h, { f, gx, gy, step, tone } = daylight(img), near = closeup(img), lab = new Float32Array(n * 3), m = new Float32Array(n), big = Math.max(w, h) / 1000;
    const rgb = new Float32Array(n * 3);
    const bg = [0, 0, 0], fine = [0, 0, 0], put = (o, g, u, v, W, H, every, off) => { const x0 = u | 0, y0 = v | 0, x1 = x0 < W - 1 ? x0 + 1 : x0, y1 = y0 < H - 1 ? y0 + 1 : y0, a = u - x0, b = v - y0, A = (1 - a) * (1 - b), B = a * (1 - b), C = (1 - a) * b, D = a * b; for (let c = 0; c < 3; c++) { const q = off ? g : g[c], z = off ? c : 0; o[c] = q[(y0 * W + x0) * every + z] * A + q[(y0 * W + x1) * every + z] * B + q[(y1 * W + x0) * every + z] * C + q[(y1 * W + x1) * every + z] * D; } };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      put(bg, f, clamp((x + .5) / step - .5, 0, gx - 1), clamp((y + .5) / step - .5, 0, gy - 1), gx, gy, 3, true); put(fine, near.g, clamp((x + .5) / near.k - .5, 0, near.w - 1), clamp((y + .5) / near.k - .5, 0, near.h - 1), near.w, near.h, 1, false);
      // Trust the close-up where it still has the paper's tint and is only shaded. Elsewhere it is a filled-in area of the drawing.
      const A = bg[0] * .3 + bg[1] * .59 + bg[2] * .11, B = fine[0] * .3 + fine[1] * .59 + fine[2] * .11, off = Math.max(Math.abs(fine[0] / B - tone[0]), Math.abs(fine[1] / B - tone[1]), Math.abs(fine[2] / B - tone[2])), use = clamp((.1 - off) / .03, 0, 1) * clamp((B / A - .5) / .07, 0, 1), i = y * w + x;
      for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.min(255, d[i * 4 + c] / Math.max(12, bg[c] + (fine[c] - bg[c]) * use) * 255);
    }
    // A light blur takes out camera grain without moving the lines.
    const soft = new Float32Array(n * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, l = x ? i - 1 : i, r = x < w - 1 ? i + 1 : i, u = y ? i - w : i, b = y < h - 1 ? i + w : i; for (let c = 0; c < 3; c++) soft[i * 3 + c] = (rgb[i * 3 + c] * 4 + (rgb[l * 3 + c] + rgb[r * 3 + c] + rgb[u * 3 + c] + rgb[b * 3 + c]) * 2) / 12; }
    for (let i = 0; i < n; i++) { const [L, a, b] = Trace.oklab(Math.round(soft[i * 3]), Math.round(soft[i * 3 + 1]), Math.round(soft[i * 3 + 2])); lab[i * 3] = L; lab[i * 3 + 1] = a; lab[i * 3 + 2] = b; m[i] = Math.max(0, 1 - L) + 1.15 * Math.hypot(a, b); }
    // Grain sets the floor, so a noisy evening photo does not turn into freckles.
    const calm = []; for (let i = 0; i < n; i += 37) if (m[i] < .2) calm.push(m[i]); calm.sort((a, b) => a - b); const mid = calm[calm.length >> 1] || 0, dev = (calm[calm.length * .84 | 0] || 0) - mid, low = Math.max(mid + dev * 3, .21 - pick * .16), high = Math.max(low * 1.45, mid + dev * 5);
    const ink = new Uint8Array(n), st = new Int32Array(n); let t = 0; for (let i = 0; i < n; i++) if (m[i] > high) { ink[i] = 1; st[t++] = i; }
    while (t) { const i = st[--t], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !ink[j] && m[j] > low) { ink[j] = 1; st[t++] = j; } }
    // Specks, dust and the shadow of the paper's own edge.
    const pc = Trace.pieces(ink, w, h), box = pc.list.map(() => [w, h, 0, 0]); for (let i = 0; i < n; i++) { const k = pc.id[i]; if (!k) continue; const b = box[k], x = i % w, y = (i / w) | 0; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
    const min = Math.max(6, 42 * big * big), rim = Math.max(3, 14 * big), drop = pc.list.map((p, k) => { if (!p) return true; const b = box[k]; return p.area < min || p.rim && (b[2] < rim || b[3] < rim || b[0] > w - 1 - rim || b[1] > h - 1 - rim); }); for (let i = 0; i < n; i++) if (ink[i] && drop[pc.id[i]]) ink[i] = 0;

    // True pen colour sits in the middle of a line, where it is strongest. Find those spots, then group them.
    const core = [], R = 2; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!ink[i]) continue; let top = 0; for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) for (let q = Math.max(0, x - R); q <= Math.min(w - 1, x + R); q++) top = Math.max(top, m[j * w + q]); if (m[i] > top * .86) core.push(i); }
    const grey = L => .045 + Math.max(0, .5 - L) * .22;        // the darker a mark, the less its tint means
    const label = new Uint8Array(n); if (!core.length) return { img: paint(w, h, label, []), colours: [], marks: 0 };
    const feel = i => { const L = lab[i * 3], a = lab[i * 3 + 1], b = lab[i * 3 + 2], c = Math.hypot(a, b), g = grey(L), k = clamp((c - g * .7) / (g * .6), 0, 1); return [L * (.22 + .28 * k), a * k * 1.3, b * k * 1.3]; }, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const pts = [], hop = Math.max(1, Math.floor(core.length / 6000)); for (let i = 0; i < core.length; i += hop) pts.push(feel(core[i])); let cs = [pts[pts.length >> 1].slice()]; while (cs.length < 14) { let far = 0, at = null; for (const p of pts) { let k = 9; for (const c of cs) k = Math.min(k, gap(p, c)); if (k > far) { far = k; at = p; } } if (far < .06) break; cs.push(at.slice()); }
    let cnt; for (let it = 0; it < 8; it++) { const s = cs.map(() => [0, 0, 0, 0]); for (const p of pts) { let b = 0, k = 9; cs.forEach((c, i) => { const v = gap(p, c); if (v < k) { k = v; b = i; } }); const q = s[b]; q[0] += p[0]; q[1] += p[1]; q[2] += p[2]; q[3]++; } cs = s.filter(q => q[3]).map(q => [q[0] / q[3], q[1] / q[3], q[2] / q[3], q[3]]); }
    for (;;) { let a = -1, b = -1, k = Infinity; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const few = Math.min(cs[i][3], cs[j][3]) / pts.length, v = gap(cs[i], cs[j]) * (few < .012 ? .35 : few < .04 ? .75 : 1); if (v < k) { k = v; a = i; b = j; } } if (a < 0 || (k > .085 && cs.length <= 7)) break; const A = cs[a], B = cs[b], q = A[3] + B[3]; cs[a] = [0, 1, 2].map(c => (A[c] * A[3] + B[c] * B[3]) / q).concat(q); cs.splice(b, 1); }
    // Each remaining ink pixel takes the colour of the line it belongs to, so soft edges never become a colour of their own.
    let head = 0, tail = 0; const sum = cs.map(() => [0, 0, 0, 0]); for (const i of core) { const p = feel(i); let b = 0, k = 9; cs.forEach((c, j) => { const v = gap(p, c); if (v < k) { k = v; b = j; } }); label[i] = b + 1; st[tail++] = i; const s = sum[b]; s[0] += lab[i * 3]; s[1] += lab[i * 3 + 1]; s[2] += lab[i * 3 + 2]; s[3]++; }
    while (head < tail) { const i = st[head++], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && ink[j] && !label[j]) { label[j] = label[i]; st[tail++] = j; } }
    for (let pass = 0; pass < 2; pass++) { const was = label.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!was[i]) continue; const c = {}; let top = 0, win = was[i]; for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const l = was[i + j * w + q]; if (!l) continue; c[l] = (c[l] || 0) + 1; if (c[l] > top) { top = c[l]; win = l; } } label[i] = win; } }

    // Thin pen lines are given enough body to be cut, built or inflated.
    let ar = 0, pe = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!label[i]) continue; ar++; if (!x || !label[i - 1]) pe++; if (x === w - 1 || !label[i + 1]) pe++; if (!y || !label[i - w]) pe++; if (y === h - 1 || !label[i + w]) pe++; }
    const wide = 2.4 * ar / Math.max(1, pe), want = Math.max(6.5, (3 + weight * 13) * big), grow = clamp(Math.round((want - wide) / 2), 0, Math.max(3, Math.ceil(7 * big))); for (let g = 0; g < grow; g++) { const was = label.slice(), diag = g % 2; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (was[i]) continue; let v = (x && was[i - 1]) || (x < w - 1 && was[i + 1]) || (y && was[i - w]) || (y < h - 1 && was[i + w]); if (!v && diag) v = (x && y && was[i - w - 1]) || (x < w - 1 && y && was[i - w + 1]) || (x && y < h - 1 && was[i + w - 1]) || (x < w - 1 && y < h - 1 && was[i + w + 1]); if (v) label[i] = v; } }
    const colours = sum.map(s => { const L = s[0] / s[3], a = s[1] / s[3], b = s[2] / s[3], c = Math.hypot(a, b); if (c < grey(L)) return Trace.fromLab(L > .72 ? .5 : clamp(L * .62, .22, .4), .008, -.006); const k = Math.max(1.12, Math.min(1.6, .11 / c)); return Trace.fromLab(clamp(L, .38, .86), a * k, b * k); });
    return { img: paint(w, h, label, colours), colours, marks: ar / n };
  }
  function paint(w, h, label, colours) { const o = picture(w, h), v = new Uint32Array(o.data.buffer), c = [0xffffffff, ...colours.map(x => (255 << 24 | parseInt(x.slice(5, 7), 16) << 16 | parseInt(x.slice(3, 5), 16) << 8 | parseInt(x.slice(1, 3), 16)) >>> 0)]; for (let i = 0; i < v.length; i++) v[i] = c[label[i]]; return o; }

  // How different are two pictures of the same size, from 0 to 1? The camera uses it to wait for your hand to leave.
  function change(a, b) { if (!a || !b || a.width !== b.width || a.height !== b.height) return 1; let s = 0, n = 0; for (let i = 0; i < a.data.length; i += 16) { n++; if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 90) s++; } return s / n; }

  const whole = [[0, 0], [1, 0], [1, 1], [0, 1]];
  return { find, size, flatten, clean, change, upright, whole, picture };
})();
