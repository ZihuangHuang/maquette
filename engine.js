/* engine.js: the stage. Builds solids from traced outlines, lights them and lets people handle them.
   World: the design is 10 units on its long side, x right, y up the sheet, z off the table. */
const Engine = (() => {
  const T = THREE, SPAN = 10, V3 = (x, y, z) => new T.Vector3(x, y, z);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t), halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = s => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // Image light is for reflections. Soft daylight comes from the shadow-casting lights instead, so it can be blocked.
  T.ShaderChunk.lights_fragment_maps = T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += getIBLIrradiance( geometryNormal ) * 0.3;');

  // ---------- surface textures, drawn once when first needed ----------
  const texCache = {};
  function noiseGrid(n, seed) { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = rnd(i * 1.37 + seed * 91.7); return g; }
  function sampler(n, seed) {
    const g = noiseGrid(n, seed);
    return (x, y, px = n, py = n) => { x = ((x % px) + px) % px; y = ((y % py) + py) % py; const a = x | 0, b = y | 0, u = ease(x - a), v = ease(y - b), a1 = (a + 1) % px, b1 = (b + 1) % py; return mix(mix(g[b * n + a], g[b * n + a1], u), mix(g[b1 * n + a], g[b1 * n + a1], u), v); };
  }
  function tex(name) {
    if (texCache[name]) return texCache[name];
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N), a = sampler(64, 1), b = sampler(64, 2), f = sampler(128, 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / N, v = j / N; let g;
      if (name === 'wood') {
        const warp = a(u * 4, v * 8, 4, 8) * 1.5 + b(u * 2, v * 4, 2, 4) * 2.4, ring = .5 + .5 * Math.sin((v * 16 + warp) * 6.283);
        g = .8 + .14 * ring ** 2 + .08 * (f(u * 8, v * 128, 8) - .5) - .14 * Math.max(0, f(u * 16, v * 128, 16) - .74) * 3;
      } else if (name === 'brush') g = .62 + .3 * f(u * 2, v * 128, 2) + .1 * a(u * 8, v * 64, 8);
      else if (name === 'stone') { const p = f(u * 64, v * 64), q = a(u * 32, v * 32, 32, 32); g = .86 + .12 * (a(u * 8, v * 8, 8, 8) - .5) + .1 * (b(u * 64, v * 64) - .5) - (p > .86 && q > .55 ? .34 * (p - .86) / .14 : 0); }
      else g = .5 + .3 * (f(u * 128, v * 128) - .5) + .4 * (a(u * 64, v * 64) - .5);
      const k = (j * N + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = clamp(g) * 255; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    return texCache[name] = t;
  }
  const tile = (name, rx, ry, seed) => { const t = tex(name).clone(); t.repeat.set(rx, ry); t.offset.set(rnd(seed), rnd(seed + 5)); t.needsUpdate = true; return t; };
  const ramp = (stops, t) => { const p = clamp(t) * (stops.length - 1), i = Math.min(stops.length - 2, p | 0); return new T.Color(stops[i]).lerp(new T.Color(stops[i + 1]), p - i); };
  const light = hex => { const c = new T.Color(hex); return Math.cbrt(.2126 * c.r + .7152 * c.g + .0722 * c.b); };

  // ---------- finishes ----------
  const FINISHES = {
    card: { name: 'Card', make: (h, s) => { const c = new T.Color(h); return { p: { color: c, roughness: .92, specularIntensity: .35, bumpMap: tile('fibre', 5, 5, s), bumpScale: .35 }, edge: c.clone().lerp(new T.Color('#fff'), .3), k: .85 }; } },
    white: { name: 'White model', make: (h, s) => { const c = new T.Color('#f1efec').multiplyScalar(mix(.93, 1, light(h))); return { p: { color: c, roughness: .95, specularIntensity: .35, bumpMap: tile('fibre', 5, 5, s), bumpScale: .3 }, edge: c, k: 0 }; } },
    timber: { name: 'Timber', make: (h, s) => { const c = ramp(['#6a3f26', '#95603a', '#bd8752', '#dcb988', '#f0dcb8'], (light(h) - .3) / .62); return { p: { color: c, roughness: .62, map: tile('wood', 1, 1, s), bumpMap: tile('wood', 1, 1, s), bumpScale: .5 }, edge: c.clone().multiplyScalar(.5).lerp(new T.Color('#4a2814'), .35), k: .85 }; } },
    acrylic: { name: 'Acrylic', clear: true, make: h => { const c = new T.Color(h); return { p: { color: c, roughness: .06, transparent: true, opacity: .56, clearcoat: 1, clearcoatRoughness: .03 }, edge: c.clone().lerp(new T.Color('#fff'), .18).multiplyScalar(1.25), k: 1, a: .93 }; } },
    glaze: { name: 'Glaze', make: h => ({ p: { color: new T.Color(h), roughness: .45, specularIntensity: .35, clearcoat: 1, clearcoatRoughness: .04 }, edge: new T.Color(h), k: 0 }) },
    metal: { name: 'Metal', make: (h, s) => { const c = ramp(['#5a3a2c', '#b0623f', '#cf9a52', '#dcbf8a', '#dadada'], (light(h) - .25) / .7); return { p: { color: c, metalness: 1, roughness: .42, roughnessMap: tile('brush', 2, 2, s) }, edge: c.clone().multiplyScalar(1.1), k: 1 }; } },
    stone: { name: 'Concrete', make: (h, s) => { const c = ramp(['#58585a', '#8b8986', '#b4b0aa', '#d2cec7'], (light(h) - .25) / .7); return { p: { color: c, roughness: .96, map: tile('stone', 2, 2, s), bumpMap: tile('stone', 2, 2, s), bumpScale: 1.1 }, edge: c, k: 0 }; } },
  };

  function material(finish, hex, seed, { print, cap, side } = {}) {
    const f = FINISHES[finish] || FINISHES.card, d = f.make(hex, seed), clear = !!f.clear;
    const m = new T.MeshPhysicalMaterial(d.p);
    if (cap) m.color = new T.Color(cap);
    if (print && ['card', 'glaze', 'acrylic'].includes(finish)) { m.map = print; m.color = new T.Color('#fff'); }
    const U = { uEdge: { value: side ? new T.Color(side) : d.edge }, uK: { value: cap ? 1 : d.k }, uA: { value: d.a ?? 1 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge; varying float vEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge; uniform vec3 uEdge; uniform float uK, uA;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uEdge, vEdge * uK); diffuseColor.a = mix(diffuseColor.a, uA, vEdge);');
    };
    m.customProgramCacheKey = () => 'edge';
    m.userData = { U, clear, finish };
    return m;
  }

  // ---------- solids ----------
  // Extrudes one outline with a rolled top edge. solid(x, y) says whether a source pixel belongs to the piece.
  function slab(shape, h, S, W, H, { bevel = .035, solid, rings = 2 } = {}) {
    const loops = [shape.outer, ...shape.holes].map((l, li) => {
      let p = l.map(q => [(q[0] + .5 - W / 2) * S, (H / 2 - q[1] - .5) * S]);
      if ((Trace.areaOf(p) > 0) !== (li === 0)) p.reverse();
      return p;
    });
    const bm = Math.min(bevel, h * .45), pos = [], nor = [], uv = [], uv1 = [], edge = [], idx = [], contour = [];
    let vn = 0;
    const push = (x, y, z, nx, ny, nz, e) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(x / SPAN + z * .02, y / SPAN + z * .02); uv1.push(x / (W * S) + .5, y / (H * S) + .5); edge.push(e); return vn++; };
    for (const p of loops) {
      const n = p.length, en = [], mi = [], b = new Float32Array(n);
      for (let i = 0; i < n; i++) { const q = p[(i + 1) % n], dx = q[0] - p[i][0], dy = q[1] - p[i][1], L = Math.hypot(dx, dy) || 1; en.push([dy / L, -dx / L]); }
      for (let i = 0; i < n; i++) {
        const a = en[(i + n - 1) % n], c = en[i], d = Math.max(.35, 1 + a[0] * c[0] + a[1] * c[1]); mi.push([(a[0] + c[0]) / d, (a[1] + c[1]) / d]);
        b[i] = bm;
        if (solid) for (let s = 1; s <= 2.2 * bm / S; s++) if (!solid(p[i][0] - mi[i][0] * s * S, p[i][1] - mi[i][1] * s * S)) { b[i] = Math.min(bm, Math.max(.2, s - .6) * S * .36); break; }
      }
      for (let it = 0; it < 7; it++) {
        let bad = 0;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], qx = ex - mi[j][0] * b[j] + mi[i][0] * b[i], qy = ey - mi[j][1] * b[j] + mi[i][1] * b[i];
          if (ex * qx + ey * qy < .08 * (ex * ex + ey * ey)) { b[i] *= .55; b[j] *= .55; bad++; }
        }
        if (!bad) break;
      }
      contour.push(p.map((q, i) => new T.Vector2(q[0] - mi[i][0] * b[i], q[1] - mi[i][1] * b[i])));
      const norm = (i, k) => { const a = en[(i + n - 1) % n], c = en[i]; if (a[0] * c[0] + a[1] * c[1] < .86) return k ? c : a; const x = a[0] + c[0], y = a[1] + c[1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, A = norm(i, 1), B = norm(j, 0); let prev;
        for (let r = -1; r <= rings; r++) {
          const th = r < 0 ? 0 : r / rings * Math.PI / 2, co = Math.cos(th), si = Math.sin(th), e = r <= 0 ? 1 : r === rings ? 0 : .55, row = [];
          for (const [k, N] of [[i, A], [j, B]]) { const o = b[k] * (1 - co); row.push(push(p[k][0] - mi[k][0] * o, p[k][1] - mi[k][1] * o, r < 0 ? 0 : h - b[k] + b[k] * si, N[0] * co, N[1] * co, si, e)); }
          if (prev) idx.push(prev[0], prev[1], row[1], prev[0], row[1], row[0]);
          prev = row;
        }
      }
    }
    const tris = T.ShapeUtils.triangulateShape(contour[0], contour.slice(1)), all = contour.flat(), raw = loops.flat();
    const t0 = vn; for (const q of all) push(q.x, q.y, h, 0, 0, 1, 0);
    const b0 = vn; for (const q of raw) push(q[0], q[1], 0, 0, 0, -1, 1);
    for (const [a, b, c] of tris) { idx.push(t0 + a, t0 + b, t0 + c); idx.push(b0 + a, b0 + c, b0 + b); }
    let big = 0, at = null; for (const [a, b, c] of tris) { const A = all[a], B = all[b], C = all[c], s = Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)); if (s > big) { big = s; at = [(A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3]; } }
    const g = pack(pos, nor, uv, uv1, edge, idx); g.userData.at = at; g.userData.loops = loops; return g;
  }
  const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > pt[1]) !== (poly[j][1] > pt[1]) && pt[0] < (poly[j][0] - poly[i][0]) * (pt[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };

  function pack(pos, nor, uv, uv1, edge, idx) {
    const g = new T.BufferGeometry(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < pos.length; i += 3) { x0 = Math.min(x0, pos[i]); x1 = Math.max(x1, pos[i]); y0 = Math.min(y0, pos[i + 1]); y1 = Math.max(y1, pos[i + 1]); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; for (let i = 0; i < pos.length; i += 3) { pos[i] -= cx; pos[i + 1] -= cy; }
    const F = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s));
    F('position', pos, 3); F('normal', nor, 3); F('uv', uv, 2); F('uv1', uv1, 2); F('aEdge', edge, 1); g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData = { cx, cy, w: x1 - x0, h: y1 - y0 };
    return g;
  }

  // A cushion: surface from a height-squared field, with normals taken from its slope.
  function cushion(g, f, ids, id, w, h, S, tall, power = 1) {
    const pos = [], nor = [], uv = [], uv1 = [], edge = [], idx = [], at = new Map(), k = tall * tall;
    const val = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : g[y * w + x], cov = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : (ids[y * w + x] === id ? f[y * w + x] : Math.min(.49, f[y * w + x]));
    const vert = (x, y) => {
      const key = Math.round(x * 64) * 100003 + Math.round(y * 64); let v = at.get(key); if (v !== undefined) return v;
      const a = Math.floor(x), b = Math.floor(y), u = x - a, t = y - b, s = (X, Y) => mix(mix(val(X, Y), val(X + 1, Y), u), mix(val(X, Y + 1), val(X + 1, Y + 1), u), t);
      const q = Math.max(0, s(a, b)), z = Math.sqrt(q) * tall, gx = (s(a + 1, b) - s(a - 1, b)) / (2 * S) * k / 2, gy = -(s(a, b + 1) - s(a, b - 1)) / (2 * S) * k / 2, L = Math.hypot(gx, gy, z) || 1;
      const X = (x + .5 - w / 2) * S, Y = (h / 2 - y - .5) * S; v = pos.length / 3;
      pos.push(X, Y, z); nor.push(-gx / L, -gy / L, z / L); uv.push(X / SPAN, Y / SPAN); uv1.push(X / (w * S) + .5, Y / (h * S) + .5); edge.push(0); at.set(key, v); return v;
    };
    const cut = (x1, y1, a, x2, y2, b) => { const t = clamp((.5 - a) / (b - a || 1e-6), .02, .98); return vert(mix(x1, x2, t), mix(y1, y2, t)); };
    let bx = [w, h, -1, -1]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ids[y * w + x] === id) { bx[0] = Math.min(bx[0], x); bx[1] = Math.min(bx[1], y); bx[2] = Math.max(bx[2], x); bx[3] = Math.max(bx[3], y); }
    for (let y = bx[1] - 1; y <= bx[3]; y++) for (let x = bx[0] - 1; x <= bx[2]; x++) {
      const c = [[x, y, cov(x, y)], [x, y + 1, cov(x, y + 1)], [x + 1, y + 1, cov(x + 1, y + 1)], [x + 1, y, cov(x + 1, y)]], poly = [];
      for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; if (p[2] >= .5) poly.push(vert(p[0], p[1])); if ((p[2] >= .5) !== (q[2] >= .5)) poly.push(p[2] >= .5 ? cut(...p, ...q) : cut(...q, ...p)); }
      for (let i = 2; i < poly.length; i++) idx.push(poly[0], poly[i - 1], poly[i]);
    }
    return idx.length ? pack(pos, nor, uv, uv1, edge, idx) : null;
  }

  // ---------- full-screen passes ----------
  const quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  quad.frustumCulled = false; const flatCam = new T.Camera(), VS = 'varying vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }';
  const blend = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 } }, fragmentShader: 'varying vec2 v; uniform sampler2D a,b; uniform float k; void main(){ gl_FragColor = mix(texture2D(a,v), min(texture2D(b,v), vec4(24.)), k); }' });
  const show = new T.ShaderMaterial({
    vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 }, vig: { value: .1 }, asp: { value: 1 }, seed: { value: 0 } }, fragmentShader: `
    varying vec2 v; uniform sampler2D a,b; uniform float k,vig,asp,seed;
    vec3 roll(vec3 c){ float s=.78, p=max(c.r,max(c.g,c.b)); if(p<s) return c; float d=1.-s, n=1.-d*d/(p+d-s); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
    vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,0.),vec3(1./2.4))-.055, step(.0031308,c)); }
    void main(){ vec3 c = mix(texture2D(a,v).rgb, texture2D(b,v).rgb, k); vec2 q=(v-.5)*vec2(min(asp,1.4),1.); c *= 1.-vig*smoothstep(.1,.95,dot(q,q)*2.);
      c = srgb(roll(c)); float n = fract(52.9829189*fract(dot(gl_FragCoord.xy+seed,vec2(.06711056,.00583715)))); gl_FragColor = vec4(c+(n-.5)/255.,1.); }` });

  class Stage {
    constructor(canvas) {
      this.canvas = canvas; this.parts = []; this.layers = []; this.mode = 'turn'; this.lift = 0; this.liftTo = 1; this.on = {}; this.maxN = 110; this.quality = 1; this.slow = 0;
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
      // a phone may take the graphics away for a while: what had been drawn into them is made anew once they are back
      canvas.addEventListener('webglcontextlost', () => { this.gone = setTimeout(() => this.on.lost?.(), 2500); }); canvas.addEventListener('webglcontextrestored', () => { clearTimeout(this.gone); setTimeout(() => { this.studio(); this.targets(this.pw, this.ph); r.shadowMap.needsUpdate = true; this.moved = 3; this.on.back?.(); }); });
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; r.info.autoReset = true;
      this.float = r.extensions.has('EXT_color_buffer_float') ? T.FloatType : T.HalfFloatType;
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, .05, 400); this.cam.position.set(0, 30, .01);
      this.piece = new T.Group(); this.piece.rotation.x = -Math.PI / 2; this.scene.add(this.piece);
      this.sky = []; const L = (size) => { const l = new T.DirectionalLight(); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -.0004; l.shadow.normalBias = .012; this.scene.add(l, l.target); return l; };
      this.key = L(2048); this.key.shadow.radius = 2.2; for (let i = 0; i < 4; i++) { const l = L(1024); l.shadow.radius = 5; l.shadow.normalBias = .03; this.sky.push(l); }
      this.bounce = new T.HemisphereLight(0x000000, 0xffffff, .95); this.scene.add(this.bounce);
      this.floorU = { uC: { value: new T.Color() }, uE: { value: new T.Color(1, 1, 1) } };
      const fm = new T.MeshLambertMaterial({ color: 0xffffff }); fm.onBeforeCompile = s => { Object.assign(s.uniforms, this.floorU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uC, uE;').replace('#include <opaque_fragment>', 'vec3 lit = min(vec3(1.), reflectedLight.directDiffuse / uE); vec3 tint = uC / max(uC.r, max(uC.g, max(uC.b, .001))); outgoingLight = uC * lit * mix(vec3(1.), mix(vec3(1.), tint, .6), 1. - lit);\n#include <opaque_fragment>'); };
      this.floor = new T.Mesh(new T.PlaneGeometry(500, 500), fm); this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -.002; this.floor.receiveShadow = true; this.scene.add(this.floor);
      this.scene.background = new T.Color(1, 1, 1); this.studio();
      this.ghost = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); this.ghostU = { uJ: { value: 0 } };
      this.ghost.onBeforeCompile = s => { Object.assign(s.uniforms, this.ghostU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uJ;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy) + uJ, vec2(.06711056, .00583715)))) > .5) discard;'); };
      this.hand(); this.controls = new T.OrbitControls(this.cam, canvas); Object.assign(this.controls, { enableDamping: true, dampingFactor: .07, maxPolarAngle: 1.46, minDistance: 3, maxDistance: 90, rotateSpeed: .6, zoomSpeed: .7, panSpeed: .6 });
      this.controls.addEventListener('change', () => { this.moved = 3; });
      this.controls.addEventListener('start', () => { this.fly = null; });
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement); this.resize();
      this.last = performance.now(); const loop = t => { this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop);
    }

    studio() {       // softboxes, only seen as reflections
      const s = new T.Scene(), box = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
      s.background = new T.Color(.1, .1, .11); const room = new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; void main(){ gl_FragColor=vec4(mix(vec3(.09),vec3(.3,.31,.34),smoothstep(-.3,.9,p.y)),1.); }' })); s.add(room);
      box(9, 5, -5, 10, -4, 6.5); box(2.2, 12, 11, 5, 3, 7.5); box(12, 1.4, 0, 6, 12, 4); box(5, 7, -12, 4, 5, 2.4);
      const p = new T.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, .02).texture; p.dispose(); this.scene.environmentIntensity = .8;
    }

    resize() {
      const e = this.canvas.parentElement, w = Math.max(2, e.clientWidth), h = Math.max(2, e.clientHeight), dpr = Math.min(devicePixelRatio || 1, 2) * this.quality;
      if (w === this.W && h === this.H && dpr === this.dpr) return;
      this.W = w; this.H = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.frame(); this.targets(Math.round(w * dpr), Math.round(h * dpr)); this.moved = 3; if (!this.parts.length || this.inside) return; const f = this.fly; this.refit(true); if (f && this.goal) this.swing(this.goal.az, this.goal.el, Math.max(.3, f.d - f.t));        // still on its way: aim again for the new shape
    }
    // Sits the piece a little above centre, clear of the controls below it.
    frame(jx = 0, jy = 0) { const w = this.pw || 2, h = this.ph || 2; this.cam.setViewOffset(w, h, jx - w * this.aside(), jy + (this.inside || this.busy ? 0 : h * (this.W < 560 ? .1 : .035)), w, h); }
    targets(w, h) {
      for (const k of ['rtM', 'rtF', 'rtA', 'rtB']) this[k]?.dispose();
      const o = { type: T.HalfFloatType, depthBuffer: true }; this.rtM = new T.WebGLRenderTarget(w, h, { ...o, samples: 4 }); this.rtF = new T.WebGLRenderTarget(w, h, o);
      const a = { type: this.float, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }; this.rtA = new T.WebGLRenderTarget(w, h, a); this.rtB = new T.WebGLRenderTarget(w, h, a); this.pw = w; this.ph = h; this.n = 0; this.frame();
    }

    // ---------- building ----------
    clear() { for (const p of this.parts) { p.mesh.geometry.dispose(); this.piece.remove(p.mesh); } if (this.pins) { this.piece.remove(this.pins.mesh); this.pins.mesh.geometry.dispose(); this.pins.mesh.dispose(); this.pins = null; } this.parts = []; this.load = []; this.wide = 0; this.picked = this.over = this.held = this.withPick = this.withOver = null; }

    build(s, src) {
      this.clear(); this.s = s; this.src = src; const { w, h } = src, S = this.S = SPAN / Math.max(w, h); this.bw = w * S; this.bh = h * S; this.layers = s.layers;
      if (s.build === 'plan') this.buildPlan(s, src); else if (s.build === 'pins') this.buildPins(s, src); else if (s.build === 'soft') this.buildSoft(s, src); else this.buildStack(s, src);
      this.dress(); this.shadowsDirty = true; this.moved = 3; this.on.built?.();
    }
    // Rebuilds while someone is still drawing. Pieces that were already there keep moving as they were, and new ones spring up from the sheet.
    grow(s, src) {
      const hue = (p, l) => l[p.layer]?.hex, was = this.s?.build === s.build ? this.parts.map(p => ({ hex: hue(p, this.layers), x: p.x, y: p.y, w: p.w, h: p.h, sq: p.sq, vsq: p.vsq, base: !p.order })) : []; this.build(s, src);
      for (const p of this.parts) {
        if (!p.order) continue; const o = was.find(q => !q.base && q.hex === hue(p, this.layers) && Math.min(p.x + p.w / 2, q.x + q.w / 2) - Math.max(p.x - p.w / 2, q.x - q.w / 2) > Math.min(p.w, q.w) * .5 && Math.min(p.y + p.h / 2, q.y + q.h / 2) - Math.max(p.y - p.h / 2, q.y - q.h / 2) > Math.min(p.h, q.h) * .5);
        if (o) { p.sq = o.sq; p.vsq = o.vsq; } else if (!calm()) p.sq = .8;
      }
    }
    part(geo, layer, i, z, extra = {}) {
      const u = geo.userData, mesh = new T.Mesh(geo); mesh.castShadow = mesh.receiveShadow = true;
      const p = { mesh, layer, i, key: this.s.build + ':' + this.layers[layer].id + ':' + i, x: u.cx, y: u.cy, w: u.w, h: u.h, z, r1: rnd(layer * 17 + i * 3.1), r2: rnd(layer * 7 + i * 11.3), sz: 0, vz: 0, sx: 0, vx: 0, sy: 0, vy: 0, tx: 0, ty: 0, vtx: 0, vty: 0, sq: 0, vsq: 0, ox: 0, oy: 0, up: 0, ...extra };
      mesh.userData.part = p; mesh.renderOrder = layer * 10; this.parts.push(p); this.piece.add(mesh); return p;
    }
    buildStack(s, src) {
      let z = 0; src.read.fresh?.(); const rank = []; const vis = s.layers.filter(l => !l.hide); vis.forEach((l, i) => rank[l.id] = i); const sheets = src.stack(vis.map(l => l.id)), { w, h, read } = src;
      this.tops = []; vis.forEach((l, k) => {
        const t = l.t * s.thick, li = s.layers.indexOf(l), solid = (x, y) => { const X = Math.round(x / this.S + w / 2 - .5), Y = Math.round(h / 2 - y / this.S - .5); return X >= 0 && Y >= 0 && X < w && Y < h && rank[read.labels[Y * w + X]] >= k; };
        const list = sheets[k].shapes; list.forEach((sh, i) => {
          if (i >= 260) return; const g = slab(sh, t, this.S, w, h, { solid, rings: list.length > 80 ? 1 : 2 }); let at = z;
          // Artwork on a clear ground: skip sheets that would only be hidden support, and rest each piece on what is really below it.
          if (read.cutout) { if (!read.owns(l.id, k, g.userData.at, this.S, (q) => rank[q] >= k)) { g.dispose(); return; } at = 0; for (const q of this.parts) if (inside(g.userData.at, q.mesh.geometry.userData.loops[0]) && !q.mesh.geometry.userData.loops.slice(1).some(o => inside(g.userData.at, o))) at = Math.max(at, q.z + q.t); }
          this.part(g, li, i, at, { t, order: k }); });
        z += t; this.tops[l.id] = z;
      });
      this.tall = read.cutout ? Math.max(.05, ...this.parts.map(p => p.z + p.t)) : z; this.count = vis.length; this.liftAll = read.cutout;
    }
    buildSoft(s, src) {
      const vis = s.layers.filter(l => !l.hide), { w, h } = src, q = src.soft(), S2 = SPAN / Math.max(q.w, q.h), base = vis[0]; this.tall = 0; let z = 0;
      vis.forEach((l, k) => {
        const li = s.layers.indexOf(l);
        if (k === 0 && !src.read.cutout) { const sh = src.stack(vis.map(v => v.id))[0].shapes; sh.forEach((o, i) => this.part(slab(o, .16, this.S, w, h, { bevel: .05 }), li, i, 0, { t: .16, order: 0 })); z = .16; return; }
        const f = q.field(l.id), g = q.puff(l.id), pc = q.pieces(l.id), tall = l.t * s.puff; let i = 0;
        const ids = pc.list.map((o, n) => [o, n]).filter(o => o[0] && o[0].area > 14).sort((a, b) => b[0].area - a[0].area).slice(0, 90);
        for (const [, id] of ids) { const geo = cushion(g, f, pc.id, id, q.w, q.h, S2, tall); if (geo) this.part(geo, li, i++, Math.max(0, z - .012), { t: tall, order: k, soft: true }); }
        this.tall = Math.max(this.tall, z + tall);
      });
      this.count = vis.length;
    }
    buildPlan(s, src) {
      const P = src.plan(s), { w, h } = P, S = SPAN / Math.max(w, h), L = Object.fromEntries(s.layers.map((l, i) => [l.id, i])), show = id => !s.layers[L[id]].hide; this.unit = this.bw / s.metres; this.wallH = s.wallH * this.unit; this.tops = [];
      if (show('floor')) this.part(slab({ outer: [[-.5, -.5], [w - .5, -.5], [w - .5, h - .5], [-.5, h - .5]], holes: [] }, .14, S, w, h, { bevel: .03 }), L.floor, 0, 0, { t: .14, order: 0 });
      if (show('rooms')) P.rooms.forEach((r, i) => this.part(slab(r.shapes[0], .05, S, w, h, { bevel: .012 }), L.rooms, i, .14, { t: .05, order: 1, room: r, m2: r.m2 }));
      const solid = (x, y) => { const X = Math.round(x / S + w / 2 - .5), Y = Math.round(h / 2 - y / S - .5); return X >= 0 && Y >= 0 && X < w && Y < h && P.wallMask[Y * w + X] > 0; };
      if (show('walls')) P.walls.forEach((o, i) => { if (i < 260) this.part(slab(o, this.wallH, S, w, h, { bevel: .016, solid }), L.walls, i, .14, { t: this.wallH, order: 2, wall: true }); });
      if (show('glass')) P.glass.forEach((o, i) => this.part(slab({ outer: o, holes: [] }, this.wallH * .985, S, w, h, { bevel: .003, rings: 1 }), L.glass, i, .14, { t: this.wallH, order: 3, wall: true }));
      this.tall = .14 + this.wallH; this.count = 3; this.rooms = P.rooms.length;
    }
    buildPins(s, src) {
      const nx = Math.round(src.w >= src.h ? s.pins : s.pins * src.w / src.h), ny = Math.round(src.w >= src.h ? s.pins * src.h / src.w : s.pins), g = src.grid(nx, ny), step = this.bw / nx, a = step * .47, c = step * .1, b = a - c, D = 9;
      const pos = [], nor = [], idx = [], ed = [], Q = (p, n, e) => { const o = pos.length / 3; for (const q of p) { pos.push(...q); nor.push(...n); ed.push(e); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      Q([[-b, -b, 0], [b, -b, 0], [b, b, 0], [-b, b, 0]], [0, 0, 1], 0); const r = .7071;
      for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const t = [-y, x], P = (o, k, z) => [x * o + t[0] * k, y * o + t[1] * k, z]; Q([P(a, -a, -c), P(a, a, -c), P(b, b, 0), P(b, -b, 0)], [x * r, y * r, r], 0); Q([P(a, -a, -D), P(a, a, -D), P(a, a, -c), P(a, -a, -c)], [x, y, 0], 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setAttribute('aEdge', new T.Float32BufferAttribute(ed, 1)); geo.setIndex(idx);
      const cells = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (g.a[y * nx + x] > .5) cells.push(y * nx + x);
      const mesh = new T.InstancedMesh(geo, undefined, cells.length); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      const m = new T.Matrix4(); cells.forEach((c, i) => { m.makeTranslation((c % nx + .5) * step - this.bw / 2, this.bh / 2 - ((c / nx | 0) + .5) * step, 0); mesh.setMatrixAt(i, m); });
      const base = new Float32Array(nx * ny), order = Object.fromEntries(s.layers.map((l, i) => [l.id, i / Math.max(1, s.layers.length - 1)]));
      for (let i = 0; i < nx * ny; i++) base[i] = .16 + s.pinH * (s.pinBy === 'layers' ? order[g.l[i]] ?? 0 : s.pinBy === 'dark' ? 1 - g.v[i] : g.v[i]);
      this.pins = { mesh, nx, ny, cells, base, step, col: g.c, lab: g.l, h: new Float32Array(nx * ny), v: new Float32Array(nx * ny), live: 0 }; this.piece.add(mesh); this.tall = .16 + s.pinH; this.count = 1; this.layPins(1);
    }

    // ---------- finishes, light and backdrop: no geometry changes ----------
    dress() {
      const s = this.s; for (const m of this.mats || []) { m.map?.userData?.own && m.map.dispose(); m.dispose(); } this.mats = [];
      if (this.pins) {
        const p = this.pins, f = s.finish, own = ['card', 'glaze', 'acrylic'].includes(f), m = material(f, own ? '#ffffff' : '#ffffff', 1), c = new T.Color(); m.map = m.bumpMap = m.roughnessMap = null; if (own) { m.color.set('#fff'); m.userData.U.uK.value = 0; } else { m.color.set('#fff'); m.userData.U.uK.value = 0; }
        p.cells.forEach((q, i) => { const hex = '#' + p.col[q].toString(16).padStart(6, '0'); own ? c.set(hex) : c.copy(FINISHES[f].make(hex, 0).p.color); p.mesh.setColorAt(i, c); }); p.mesh.instanceColor.needsUpdate = true; p.mesh.material = m; p.mesh.customDepthMaterial = m.userData.clear ? this.ghost : undefined; this.mats.push(m);
      }
      const byLayer = s.layers.map((l, i) => {
        const f = l.finish || s.finish, o = {};
        if (s.build === 'plan') { if (l.id === 'walls' && s.poche) { const w = material(f, l.hex, i); o.cap = '#1d1b1c'; o.side = f === 'card' || f === 'white' ? l.hex : w.color; w.dispose(); } if (l.id !== 'walls') o.print = this.src.planPrint(s, l.hex); }
        else if (s.print && this.src.print) o.print = this.src.print(l.id, l.hex);
        const m = material(f, l.hex, i + 1, o); if (o.print) o.print.channel = 1;
        if (s.build === 'plan' && o.print && !m.map) m.map = null; this.mats.push(m); return m;
      });
      for (const p of this.parts) { p.mesh.material = byLayer[p.layer]; p.mesh.customDepthMaterial = byLayer[p.layer].userData.clear ? this.ghost : undefined; }
      this.backdrop(s.backdrop); this.sun(s.sun); this.moved = 3; this.shadowsDirty = true;
    }
    backdrop(hex) { const c = new T.Color(hex); this.scene.background.copy(c); this.floorU.uC.value.copy(c); this.bounce.groundColor.copy(c).lerp(new T.Color(.9, .88, .86), .45); this.moved = 3; }
    sun({ az, alt }) { this.sunAt = { az, alt }; this.lightsAt = null; this.shadowsDirty = true; this.moved = 3; }

    // One key light for the sun and four for the sky. While you look, they wander, and the average is true soft light.
    aim(n) {
      const { az, alt } = this.sunAt, H = this.tall * (1 + 0) + this.apart(), R = Math.hypot(this.bw, this.bh, H) / 2 + .6 + this.spread(), c = V3(0, H / 2, 0), warm = clamp(1 - (alt - .12) / .75), key = new T.Color('#fff4e6').lerp(new T.Color('#ff9a55'), warm ** 1.6 * .85), sky = new T.Color('#eef1fb').lerp(new T.Color('#cfc8ee'), warm * .6);
      const E = new T.Color(0, 0, 0), kShare = .6, put = (l, d, power, col) => { l.position.copy(c).addScaledVector(d, R * 2.2); l.target.position.copy(c); l.target.updateMatrixWorld(); l.color.copy(col); l.intensity = power / Math.max(d.y, .16); const o = l.shadow.camera; o.left = o.bottom = -R; o.right = o.top = R; o.near = .1; o.far = R * 3.3 + R * 2.4 / Math.max(d.y, .16); o.updateProjectionMatrix(); E.r += col.r * power * Math.min(1, d.y / .16); E.g += col.g * power * Math.min(1, d.y / .16); E.b += col.b * power * Math.min(1, d.y / .16); };
      let a = az, e = Math.max(alt, .1); const soft = .035 + (this.s?.soft ?? .3) * .24;
      if (n >= 0) { const r = Math.sqrt(halton(n + 1, 2)) * soft, t = halton(n + 1, 3) * 6.2832; a += r * Math.cos(t) / Math.max(.3, Math.cos(e)); e = Math.max(.08, e + r * Math.sin(t)); }
      put(this.key, V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), Math.PI * kShare * .98, key);
      this.sky.forEach((l, i) => { let t, y; if (n >= 0) { const j = n * 4 + i + 1; t = (halton(j, 3) + i / 4) * 6.2832; y = Math.sqrt(mix(.05, 1, halton(j, 2))); } else { t = .5 + i * Math.PI / 2; y = .74; } const q = Math.sqrt(1 - y * y); put(l, V3(Math.cos(t) * q, y, Math.sin(t) * q), Math.PI * (1 - kShare) * .98 / 4, sky); });
      this.floorU.uE.value.setRGB(E.r / Math.PI, E.g / Math.PI, E.b / Math.PI); this.r.shadowMap.needsUpdate = true;
    }
    apart() { const e = Math.max(0, this.lift - 1); if (!e) return 0; return e * (this.s?.build === 'plan' ? 4.6 : this.pins ? this.tall : this.s?.build === 'soft' ? 2.6 : Math.min(9, this.count * 1.15)); }
    spread() { if (this.wide) return Math.hypot(this.bw, this.bh) * (this.wide - 1) * .55; return this.s?.build === 'soft' ? Math.max(0, this.lift - 1) * 2.4 : 0; }

    // ---------- where every piece is right now ----------
    pose() {
      const L = this.lift, e = ease(clamp(L - 1)), kind = this.s?.build, n = Math.max(1, this.count - 1);
      for (const p of this.parts) {
        const ph = (1 - p.order / (n + 1)) * .55 + p.r1 * Math.min(.12, .55 / (n + 1)), /* upper sheets lead, so none is ever swallowed by the one below */ b = ease(clamp((Math.min(L, 1) * 1.67 - ph) / 1)), m = p.mesh; let z = p.z * b + p.order * .004, x = p.x, y = p.y;
        if (e) { if (kind === 'plan') z += p.wall ? e * 4.2 : p.room ? e * (.5 + p.r1 * 1.6) : 0; else if (kind === 'soft') { if (p.order) { const k = 1 + e * .42; x *= k; y *= k; z += e * (.5 + p.r1 * 1.9); } } else z += e * (p.order * Math.min(1.15, 9 / this.count) + (p.i ? p.r1 * .5 : 0)); }
        m.position.set(x + p.sx, y + p.sy, z + p.sz); const sq = clamp(p.sq, -.5, .8); m.scale.set(1 + sq * .16, 1 + sq * .16, Math.max(.012, mix(.012, 1, b) * (1 - sq))); m.rotation.set(p.tx, p.ty, 0); 
      }
      if (this.pins) this.layPins(clamp(L) + e * 1.4);
    }
    layPins(k) { const p = this.pins, a = p.mesh.instanceMatrix.array; for (let i = 0; i < p.cells.length; i++) { const q = p.cells[i]; a[i * 16 + 14] = Math.max(.03, .05 + p.base[q] * k + p.h[q]); } p.mesh.instanceMatrix.needsUpdate = true; }

    // ---------- movement ----------
    springs(dt) {
      let live = false; const st = Math.min(3, Math.ceil(dt / .012)), h = dt / st;
      for (const p of this.parts) {
        const zt = p.up + (p === this.picked || this.withPick?.has(p) ? .55 : p === this.over || this.withOver?.has(p) ? .13 : 0), xt = p.ox, yt = p.oy, qt = p.press ? .5 : 0, far = Math.abs(p.sz - zt) + Math.abs(p.sx - xt) + Math.abs(p.sy - yt) + Math.abs(p.vz) + Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.sq - qt) + Math.abs(p.vsq) + Math.abs(p.tx) + Math.abs(p.ty);
        if (far < .004) { if (far) { p.sz = zt; p.sx = xt; p.sy = yt; p.sq = qt; p.vz = p.vx = p.vy = p.vsq = p.tx = p.ty = p.vtx = p.vty = 0; } continue; }
        live = true;
        for (let i = 0; i < st; i++) {
          p.vz += ((zt - p.sz) * 190 - p.vz * 19) * h; p.sz += p.vz * h; p.vx += ((xt - p.sx) * 230 - p.vx * 25) * h; p.sx += p.vx * h; p.vy += ((yt - p.sy) * 230 - p.vy * 25) * h; p.sy += p.vy * h;
          p.vsq += ((qt - p.sq) * 420 - p.vsq * 11) * h; p.sq += p.vsq * h;
          const ax = this.held === p && !this.load.length ? clamp(-p.vy * .035, -.5, .5) : 0, ay = this.held === p && !this.load.length ? clamp(p.vx * .035, -.5, .5) : 0; p.vtx += ((ax - p.tx) * 160 - p.vtx * 18) * h; p.tx += p.vtx * h; p.vty += ((ay - p.ty) * 160 - p.vty * 18) * h; p.ty += p.vty * h;
        }
      }
      const P = this.pins; if (P && P.live > 0) {
        const { nx, ny, h: H, v: V } = P, sub = 2; let en = 0;
        for (let s = 0; s < sub; s++) { for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x, c = H[i], av = ((x ? H[i - 1] : c) + (x < nx - 1 ? H[i + 1] : c) + (y ? H[i - nx] : c) + (y < ny - 1 ? H[i + nx] : c)) / 4; V[i] += (av - c) * .62 - c * .012; V[i] *= .972; } for (let i = 0; i < nx * ny; i++) { H[i] += V[i]; const q = Math.abs(V[i]) + Math.abs(H[i]) * .2; if (q > en) en = q; } }
        P.live = en < .0015 ? 0 : 1; if (!P.live) { H.fill(0); V.fill(0); } live = true;
      }
      return live;
    }

    tick(t) {
      if (this.asleep) { this.last = t; return; }
      const gap = t - this.last, dt = Math.min(.05, gap / 1000 || .016); this.last = t; if (!this.s) return;
      let shape = false; const d = this.liftTo - this.lift;
      if (Math.abs(d) > .0004) { const was = this.lift; if (calm()) this.lift = this.liftTo; else if (this.intro) { this.intro.t += dt / this.intro.d; const k = clamp(this.intro.t); this.lift = mix(this.intro.from, this.liftTo, ease(k)); if (k >= 1) { this.lift = this.liftTo; this.intro = null; } } else this.lift += d * (1 - Math.exp(-dt * 9)); if (!this.fly && !this.inside) this.reframe(was, this.lift); shape = true; } else if (d) { this.lift = this.liftTo; this.intro = null; shape = true; }
      if (this.fly) { const f = this.fly; f.t += dt / f.d; const k = ease(clamp(f.t)); f.step(k); if (f.t >= 1) { this.fly = null; f.end?.(); } this.moved = 3; }
      if (this.springs(dt)) shape = true;
      if (!this.inside && !(this.fly && this.fly.free)) this.controls.update();
      if (shape || this.shadowsDirty) { this.pose(); this.moved = 3; this.shadowsDirty = true; }
      if (this.moved > 0) {
        this.moved--; const t0 = performance.now();
        if (this.shadowsDirty || this.lightsAt !== 'still') { this.aim(-1); this.lightsAt = 'still'; this.shadowsDirty = false; }
        this.draw(this.rtM); this.n = 0; this.present(this.rtM, this.rtM, 0); this.on.frame?.();
        if (dt > .034 && gap < 400 && this.moved > 1) { if (++this.slow > 24 && this.quality > .55) { this.slow = 0; this.quality *= .8; this.resize(); } } else this.slow = Math.max(0, this.slow - .5);
      } else if (this.n < this.maxN) { this.gather(); if (this.n < 24 || this.n % 4 === 0 || this.n >= this.maxN) this.present(this.rtM, this.rtA, ease(clamp((this.n - 5) / 22))); if (this.n >= this.maxN) this.on.still?.(); }
    }
    // Sheets lying flat are a hair apart. Keeping the near limit close to the piece leaves enough depth precision to tell them apart from far away, as on a phone.
    depth() { if (this.inside || this.fly?.free) return; const c = this.cam, near = Math.max(.05, c.position.distanceTo(this.controls.target) * .22); if (Math.abs(near - c.near) > c.near * .05) { c.near = near; c.updateProjectionMatrix(); } }
    draw(rt) { this.depth(); this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); }
    pass(mat, rt) { quad.material = mat; this.r.setRenderTarget(rt); this.r.render(quad, flatCam); this.r.setRenderTarget(null); }
    present(a, b, k) { const u = show.uniforms; u.a.value = a.texture; u.b.value = b.texture; u.k.value = k; u.asp.value = this.pw / this.ph; u.seed.value = this.n % 7; this.pass(show, this.out || null); }

    // One more exposure: nudge the sun, the sky, the lens and the pixel grid, then fold it into the average.
    gather() {
      const n = this.n, c = this.cam, p0 = c.position.clone(), q0 = c.quaternion.clone(); this.ghostU.uJ.value = n * 5.588238; this.aim(n); this.lightsAt = 'moving';
      const ap = this.inside ? 0 : (this.s.lens || 0) * p0.distanceTo(this.controls.target) * .022;
      if (ap) { const r = Math.sqrt(halton(n + 1, 5)) * ap, t = halton(n + 1, 7) * 6.2832, f = this.focus || this.controls.target; const x = V3(1, 0, 0).applyQuaternion(q0), y = V3(0, 1, 0).applyQuaternion(q0), look = f.clone(); const dir = V3(0, 0, -1).applyQuaternion(q0), dist = look.sub(p0).dot(dir), at = p0.clone().addScaledVector(dir, dist); c.position.addScaledVector(x, r * Math.cos(t)).addScaledVector(y, r * Math.sin(t)); c.up.copy(y); c.lookAt(at); c.up.set(0, 1, 0); }
      this.frame(halton(n + 1, 2) - .5, halton(n + 1, 3) - .5); this.draw(this.rtF); this.frame(); c.position.copy(p0); c.quaternion.copy(q0); c.updateMatrixWorld();
      blend.uniforms.a.value = this.rtA.texture; blend.uniforms.b.value = this.rtF.texture; blend.uniforms.k.value = 1 / (n + 1); this.pass(blend, this.rtB); [this.rtA, this.rtB] = [this.rtB, this.rtA]; this.n++;
    }

    // ---------- camera ----------
    centre(L = this.lift) { const was = this.lift; this.lift = L; const y = (this.tall * clamp(L) + this.apart()) / 2; this.lift = was; return V3(0, y * .86, 0); }
    fit(dir, L = this.lift) {
      const was = this.lift; this.lift = L; const H = this.tall * clamp(L) + this.apart(), k = this.wide || 1 + (this.s?.build === 'soft' ? Math.max(0, L - 1) * .42 : 0), c = this.centre(L); this.lift = was; const cam = this.cam.clone(); let d = 20; cam.clearViewOffset();
      for (let it = 0; it < 7; it++) { cam.position.copy(c).addScaledVector(dir, d); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); let m = 0; for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, H]) { const v = V3(x * this.bw / 2 * k, y, z * this.bh / 2 * k).project(cam); m = Math.max(m, Math.abs(v.x) / this.fillX(), Math.abs(v.y) / (this.W < 560 ? this.bare ? .68 : .56 : .76)); } d *= mix(1, m, .9); }
      return d;
    }
    fillX() { return this.bare || this.W <= 560 ? .86 : Math.min(.8, 1 - 170 / this.W); }
    aside() { return this.bare || this.W <= 560 || this.inside || this.busy ? 0 : 45 * clamp((1000 - this.W) / 230) / this.W; } // on a narrow stage, step right of the height control
    refit(hard) { const c = this.controls, dir = this.cam.position.clone().sub(c.target).normalize(); if (!isFinite(dir.x) || dir.lengthSq() < .5) dir.set(.4, .8, .7).normalize(); c.target.copy(this.centre()); this.cam.position.copy(c.target).addScaledVector(dir, this.fit(dir)); c.update(); this.moved = 3; }
    reframe(a, b) { const c = this.controls, dir = this.cam.position.clone().sub(c.target), d = dir.length(); dir.normalize(); const k = this.fit(dir, b) / this.fit(dir, a), off = this.centre(b).sub(this.centre(a)); c.target.add(off); this.cam.position.copy(c.target).addScaledVector(dir, d * k); }
    dir(az, el) { return V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); }
    swing(az, el, d = 1.6, L = this.liftTo) {
      this.goal = { az, el };
      const c = this.controls, from = this.cam.position.clone().sub(c.target), s = new T.Spherical().setFromVector3(from), t0 = c.target.clone(), t1 = this.centre(L), dir = this.dir(az, el), r1 = this.fit(dir, L), to = new T.Spherical(r1, Math.PI / 2 - el, az); let dth = to.theta - s.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); const a = s.clone();
      const step = k => { a.radius = mix(s.radius, r1, k); a.phi = mix(s.phi, to.phi, k); a.theta = s.theta + dth * k; c.target.lerpVectors(t0, t1, k); this.cam.position.setFromSpherical(a).add(c.target); this.cam.lookAt(c.target); }; if (calm() || !d) { this.fly = null; step(1); this.moved = 3; } else this.fly = { t: 0, d, step };
      this.focus = null;
    }
    reveal(view = [.5, .72]) { this.leave(true); this.inside = null; this.controls.target.copy(this.centre(0)); const dir = this.dir(0, 1.545); this.lift = 0; this.cam.position.copy(this.controls.target).addScaledVector(dir, this.fit(dir, 0)); this.cam.lookAt(this.controls.target); this.liftTo = 1; if (calm()) this.lift = 1; else this.intro = { t: -.16, d: 2.3, from: 0 }; this.swing(view[0], view[1], 2.6, 1); this.shadowsDirty = true; }
    nudge(a, e, z = 1) { const c = this.controls, s = new T.Spherical().setFromVector3(this.cam.position.clone().sub(c.target)); s.theta += a; s.phi = clamp(s.phi - e, .03, 1.46); s.radius = clamp(s.radius * z, 3, 90); this.fly = null; this.cam.position.setFromSpherical(s).add(c.target); this.moved = 3; }
    setLift(v) { this.intro = null; this.liftTo = v; }

    // ---------- standing in the plan ----------
    enter(at) {
      if (this.s.build !== 'plan') return; const room = this.parts.filter(p => p.room).sort((a, b) => b.m2 - a.m2)[0], p = at || (room ? this.world(...this.px(room.room.at)) : V3(0, 0, 0)); this.back = this.back || { p: this.cam.position.clone(), t: this.controls.target.clone() }; this.controls.enabled = false; this.setLift(1); this.pick(null);
      const y = .19 + 1.62 * this.unit, a = this.cam.position.clone(), b = V3(p.x, y, p.z), q0 = this.cam.quaternion.clone(), f0 = this.cam.fov; const was = this.inside; if (!was) this.inside = { yaw: this.vista(b), pitch: -.05 }; this.look(); const q1 = this.cam.quaternion.clone(); this.cam.quaternion.copy(q0);
      const go = k => { this.cam.position.lerpVectors(a, b, k); if (was) this.look(); else this.cam.quaternion.slerpQuaternions(q0, q1, k); this.cam.fov = mix(f0, 64, k); this.cam.near = .01; this.frame(); }; if (calm()) { go(1); this.moved = 3; } else this.fly = { t: 0, d: was ? .9 : 1.8, step: go, free: true }; this.on.inside?.(true);
    }
    // The longest clear view from a spot, so nobody starts out facing a wall.
    vista(at) { const rc = new T.Raycaster(), walls = this.parts.filter(p => p.wall).map(p => p.mesh); this.piece.updateMatrixWorld(true); const far = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; rc.set(at, V3(-Math.sin(a), 0, -Math.cos(a))); far.push(Math.min(9, rc.intersectObjects(walls, false).find(h => h.object.userData.part.layer !== 3)?.distance ?? 5)); } let best = 0, yaw = 0; far.forEach((d, i) => { const s = d * 1.4 + far[(i + 1) % 36] + far[(i + 35) % 36]; if (s > best) { best = s; yaw = i / 36 * 6.2832; } }); return yaw; }
    leave(quiet) { if (!this.inside) return; this.inside = null; this.fly = null; this.cam.fov = 26; this.cam.near = .05; this.frame(); this.controls.enabled = true; if (this.back) { this.cam.position.copy(this.back.p); this.controls.target.copy(this.back.t); this.back = null; } this.cam.up.set(0, 1, 0); this.controls.update(); this.moved = 3; if (!quiet) this.refit(); this.on.inside?.(false); }
    look() { const i = this.inside; this.cam.quaternion.setFromEuler(new T.Euler(i.pitch, i.yaw, 0, 'YXZ')); }
    px([x, y]) { return [(x + .5 - this.src.w / 2) * this.S, (this.src.h / 2 - y - .5) * this.S]; }
    world(x, y, z = 0) { return V3(x, z, -y); }

    // ---------- hands ----------
    ray(ev) { const b = this.canvas.getBoundingClientRect(); (this.rc ||= new T.Raycaster()).setFromCamera(new T.Vector2((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2), this.cam); return this.rc; }
    hit(ev) { const h = this.ray(ev).intersectObjects(this.parts.map(p => p.mesh), false)[0]; return h ? { part: h.object.userData.part, point: h.point } : null; }
    plane(ev, y) { const r = this.ray(ev).ray, t = (y - r.origin.y) / r.direction.y; return t > 0 ? r.at(t, V3()) : null; }
    ripple(ev, force) { const P = this.pins, w = this.plane(ev, this.tall * .55 * clamp(this.lift)); if (!w) return; const X = (w.x + this.bw / 2) / P.step, Y = (w.z + this.bh / 2) / P.step, R = Math.max(2.4, P.nx * .035); if (X < -R || Y < -R || X > P.nx + R || Y > P.ny + R) return; for (let y = Math.max(0, Math.floor(Y - R * 2)); y < Math.min(P.ny, Y + R * 2); y++) for (let x = Math.max(0, Math.floor(X - R * 2)); x < Math.min(P.nx, X + R * 2); x++) P.v[y * P.nx + x] -= force * Math.exp(-((x + .5 - X) ** 2 + (y + .5 - Y) ** 2) / (R * R)); P.live = 1; }
    // Everything resting on a sheet travels with it, as it would in your hand.
    riders(p) { const l = p?.mesh.geometry.userData.loops; if (!l || this.s.build !== 'stack') return []; return this.parts.filter(q => { const at = q.mesh.geometry.userData.at; return q.order > p.order && at && Math.abs(q.ox - p.ox) + Math.abs(q.oy - p.oy) < .01 && inside(at, l[0]) && !l.slice(1).some(h => inside(at, h)); }); }
    pick(p) { if (this.picked === p) return; this.picked = p; this.withPick = new Set(this.riders(p)); this.kick(); this.on.pick?.(p); }
    kick() { for (const p of this.parts) if (p === this.picked || p === this.over || this.withPick?.has(p) || this.withOver?.has(p) || Math.abs(p.sz) > .001) p.vz += .001; }
    whole() { return this.parts.every(p => !p.ox && !p.oy && !p.up); }
    refly(d = 1.1) { const f = this.cam.position.clone().sub(this.controls.target), s = new T.Spherical().setFromVector3(f); this.fly && this.goal ? this.swing(this.goal.az, this.goal.el, d) : this.swing(s.theta, Math.PI / 2 - s.phi, d); }
    rebuild() { if (this.wide) { this.wide = 0; this.refly(); } for (const p of this.parts) { p.ox = p.oy = p.up = 0; p.vz += .3 + p.r1; } this.pick(null); this.on.loose?.(false); }
    scatter() { const list = this.parts.filter(p => p.order && !p.wall).sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)), RX = this.bw * .74, RY = this.bh * .74; for (const [i, p] of list.entries()) { const a = -Math.PI + (i + .5) / list.length * 6.2832, d = 1 + (i % 2) * .2; p.ox = Math.cos(a) * d * RX - p.x; p.oy = Math.sin(a) * d * RY - p.y; p.up = -p.z + .02 + p.r1 * .02; p.vz += 3 + p.r2 * 4; } this.wide = 1.95; this.refly(); this.on.loose?.(true); }
    drop(p) { const x = p.x + p.ox, y = p.y + p.oy; if (Math.hypot(p.ox, p.oy) < .55) { p.ox = p.oy = p.up = 0; } else if (Math.abs(x) > this.bw / 2 + p.w * .3 || Math.abs(y) > this.bh / 2 + p.h * .3) p.up = -p.z + .01; else p.up = Math.max(.02, this.tall - p.z + .02); this.on.loose?.(!this.whole()); }

    hand() {
      const c = this.canvas; let down = null; c.style.touchAction = 'none';
      c.addEventListener('pointerdown', e => {
        if (!this.s) return; down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: 0 }; if (this.inside) { c.setPointerCapture(e.pointerId); return; }
        if (this.pins) { this.ripple(e, .08); return; } const h = this.hit(e); down.hit = h; if (!h) return;
        if (h.part.soft) { h.part.press = true; h.part.vsq += .01; }
        if (this.mode === 'pull' && h.part.order > 0 && e.button === 0) { this.controls.enabled = false; this.held = h.part; this.load = this.riders(h.part); this.over = this.withOver = null; c.setPointerCapture(e.pointerId); down.y0 = h.point.y; down.gx = h.point.x - h.part.ox; down.gy = -h.point.z - h.part.oy; for (const q of [h.part, ...this.load]) q.up = Math.max(q.up, this.tall - h.part.z + .5); this.pick(null); }
      });
      c.addEventListener('pointermove', e => {
        if (!this.s) return; const m = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 0; if (down) down.moved = Math.max(down.moved, m);
        if (this.inside) { if (down) { this.inside.yaw += e.movementX * .0042; this.inside.pitch = clamp(this.inside.pitch + e.movementY * .0036, -.9, .8); if (!this.fly) this.look(); this.moved = 3; } return; }
        if (this.held) { const w = this.plane(e, down.y0); if (w) { this.held.ox = w.x - down.gx; this.held.oy = -w.z - down.gy; this.held.vx += .001; for (const q of this.load) { q.ox = this.held.ox; q.oy = this.held.oy; q.vx += .001; } } return; }
        if (this.pins) { if (!down && e.pointerType !== 'touch') this.ripple(e, .034); return; }
        if (!down && e.pointerType !== 'touch') { const h = this.hit(e), p = h && h.part.order > 0 ? h.part : null; if (p !== this.over) { this.over = p; this.withOver = new Set(this.riders(p)); this.kick(); this.on.over?.(p); } c.style.cursor = p ? (this.mode === 'pull' ? 'grab' : 'pointer') : ''; }
      });
      const up = e => {
        if (!down) return; const d = down; down = null; for (const p of this.parts) if (p.press) { p.press = false; p.vsq -= .01; }
        if (this.held) { const p = this.held; this.held = null; this.controls.enabled = true; this.drop(p); p.vz -= .01; for (const q of this.load) { q.ox = p.ox; q.oy = p.oy; q.up = p.up; q.vz -= .01; } this.load = []; return; } if (d.moved > 6 || performance.now() - d.t > 500) return;
        if (this.inside) { const h = this.hit(e); if (h && !h.part.wall) this.enter(h.point); return; } if (this.pins) { this.ripple(e, .42); return; }
        const p = d.hit?.part; if (d.hit) this.focus = d.hit.point.clone(); this.pick(p && p.order > 0 && p !== this.picked ? p : null);
      };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { if (this.over) { this.over = null; this.withOver = null; this.kick(); this.on.over?.(null); } });
    }
    edge(p) { let x = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) { const v = V3(a * p.w / 2, b * p.h / 2, p.t).applyMatrix4(p.mesh.matrixWorld).project(this.cam); x = Math.max(x, (v.x + 1) / 2 * this.W); } return x; }
    spot(p) { const v = V3(0, 0, p.t).applyMatrix4(p.mesh.matrixWorld).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H, v.z < 1]; }

    // ---------- taking it away ----------
    // Renders a finished picture at any size without disturbing the view.
    async photo(w, h, samples = 160) {
      const keep = { q: this.quality, W: this.W, H: this.H, dpr: this.dpr, a: this.cam.aspect, m: this.maxN }, c = document.createElement('canvas'); c.width = w; c.height = h; this.busy = true;
      this.settle(); this.cam.aspect = w / h; const wide = (w / h) / keep.a; if (wide < 1 && !this.inside) { this.cam.fov = 2 * Math.atan(Math.tan(this.cam.fov * Math.PI / 360) / wide) * 180 / Math.PI; } this.cam.updateProjectionMatrix(); this.targets(w, h); this.maxN = samples; const s = this.s; cancelAnimationFrame(this.raf);
      this.aim(-1); this.draw(this.rtM); for (let i = 0; i < samples; i++) { this.gather(); if (i % 12 === 11) { this.on.progress?.(i / samples); await new Promise(r => setTimeout(r)); } }
      const o = this.out = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); this.present(this.rtA, this.rtA, 0); this.out = null; const px = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(o, 0, 0, w, h, px); o.dispose();
      const x = c.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0);
      this.maxN = keep.m; this.cam.aspect = keep.a; this.cam.fov = this.inside ? 64 : 26; this.cam.updateProjectionMatrix(); this.targets(Math.round(keep.W * keep.dpr), Math.round(keep.H * keep.dpr)); this.moved = 3; this.shadowsDirty = true; this.busy = false; const loop = t => { this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop); return c;
    }
    settle() { this.lift = this.liftTo; this.intro = null; if (this.fly) { this.fly.step(1); this.fly = null; } for (let i = 0; i < 240; i++) this.springs(.016); this.pose(); this.cam.updateMatrixWorld(); }
    now(samples = 60) { this.settle(); this.aim(-1); this.draw(this.rtM); this.n = 0; while (this.n < samples) this.gather(); this.present(this.rtA, this.rtA, 0); this.moved = 0; this.maxN = Math.min(this.maxN, 110); }

    solids() {       // plain meshes for other 3D tools: 30 cm on the long side
      const g = new T.Group(), was = this.lift, L = this.s.layers; this.lift = 1; this.pose(); this.piece.updateMatrixWorld(true); const std = (m, col, map) => { const o = new T.MeshStandardMaterial({ color: col, roughness: m.roughness, metalness: m.metalness, transparent: m.transparent, opacity: m.transparent ? .6 : 1 }); if (map) o.map = map; return o; };
      const split = (list, m, name) => {
        const cap = { p: [], n: [], u: [] }, side = { p: [], n: [], u: [] }, v = V3(), nm = new T.Matrix3(), pr = m.map && m.map.channel === 1;
        for (const mesh of list) { const q = mesh.geometry, P = q.attributes.position, N = q.attributes.normal, U = pr ? q.attributes.uv1 : q.attributes.uv, E = q.attributes.aEdge, I = q.index; nm.getNormalMatrix(mesh.matrixWorld); for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), o = E.getX(a) + E.getX(b) + E.getX(c) > 1.4 ? side : cap; for (const k of [a, b, c]) { v.fromBufferAttribute(P, k).applyMatrix4(mesh.matrixWorld); o.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); o.u.push(U.getX(k), U.getY(k)); } } }
        const eU = m.userData.U, add = (o, col, map, n) => { if (!o.p.length) return; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); const k = new T.Mesh(q, std(m, col, map)); k.name = n; g.add(k); };
        add(cap, m.color.clone(), m.map, name); const sc = m.color.clone().lerp(eU.uEdge.value, eU.uK.value); sc.r = clamp(sc.r); sc.g = clamp(sc.g); sc.b = clamp(sc.b); add(side, sc, null, name + ' edges');
      };
      if (this.pins) {
        const P = this.pins, by = new Map(), tmp = new T.Object3D(); P.cells.forEach((q, i) => { const k = P.lab[q]; (by.get(k) || by.set(k, []).get(k)).push([q, i]); }); const pg = P.mesh.geometry, top = pg.attributes.position;
        for (const [k, list] of by) { const l = L.find(o => o.id === k); if (!l) continue; const p = [], n = []; for (const [q, i] of list) { const a = P.mesh.instanceMatrix.array, x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14]; for (let t = 0; t < pg.index.count; t++) { const j = pg.index.getX(t), Z = Math.max(0, top.getZ(j) + z); p.push(top.getX(j) + x, Z, -(top.getY(j) + y)); n.push(pg.attributes.normal.getX(j), pg.attributes.normal.getZ(j), -pg.attributes.normal.getY(j)); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.add(new T.Mesh(q, std(P.mesh.material, new T.Color(l.hex)))); }
      } else L.forEach((l, i) => { const list = this.parts.filter(p => p.layer === i).map(p => p.mesh); if (list.length) split(list, list[0].material, l.name || 'Layer ' + (i + 1)); });
      g.scale.setScalar(.03); g.updateMatrixWorld(true); this.lift = was; this.pose(); return g;
    }
    async glb() { return new Blob([await new T.GLTFExporter().parseAsync(this.solids(), { binary: true })], { type: 'model/gltf-binary' }); }
    async usdz() { return new Blob([await new T.USDZExporter().parseAsync(this.solids())], { type: 'model/vnd.usdz+zip' }); }

    // A little tile in each finish, photographed by the same renderer.
    chips(hex, size = 112) {
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 50), out = {}; scene.environment = this.scene.environment; scene.environmentIntensity = 1; cam.position.set(2.5, 5.4, 5.2); cam.lookAt(0, .32, 0);
      const k = new T.DirectionalLight('#fff1e0', 2.3), f = new T.DirectionalLight('#dfe8ff', 1); k.position.set(-3, 5, 1); f.position.set(3, 4, 5); scene.add(k, f, new T.HemisphereLight('#fff', '#888', .5));
      const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, c = Math.cos(a), s = Math.sin(a), q = 4.2; pts.push([90 * Math.sign(c) * Math.abs(c) ** (2 / q) + 99.5, 90 * Math.sign(s) * Math.abs(s) ** (2 / q) + 99.5]); }
      const g = slab({ outer: pts, holes: [] }, .62, .011, 200, 200, { bevel: .13, rings: 5 }), m = new T.Mesh(g); m.rotation.x = -Math.PI / 2; scene.add(m); const rt = new T.WebGLRenderTarget(size * 2, size * 2, { type: T.HalfFloatType, samples: 4 }), o = new T.WebGLRenderTarget(size * 2, size * 2), sv = show.clone(); const bg = new T.Color(); this.r.getClearColor(bg); const al = this.r.getClearAlpha(); this.r.setClearColor(0, 0);
      sv.fragmentShader = sv.fragmentShader.replace('gl_FragColor = vec4(c+(n-.5)/255.,1.)', 'gl_FragColor = vec4(c, texture2D(a,v).a)'); sv.uniforms.vig.value = 0;
      for (const id in FINISHES) { m.material = material(id, hex, 3); if (m.material.transparent) m.material.opacity = .8; this.draw2(scene, cam, rt); sv.uniforms.a.value = sv.uniforms.b.value = rt.texture; this.pass(sv, o); const N = size * 2, px = new Uint8Array(N * N * 4); this.r.readRenderTargetPixels(o, 0, 0, N, N, px); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3] / 255; if (a && a < 1) for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, im.data[i + j]); } x.putImageData(im, 0, 0); out[id] = c.toDataURL(); m.material.dispose(); }
      this.r.setClearColor(bg, al); rt.dispose(); o.dispose(); g.dispose(); sv.dispose(); return out;
    }
    draw2(s, c, rt) { this.r.setRenderTarget(rt); this.r.clear(); this.r.render(s, c); this.r.setRenderTarget(null); }
  }

  // ---------- from a picture to everything the stage asks for, remembered between edits ----------
  function source(img, print) {
    const memo = {}, once = (k, f) => { const [n, v] = k; if (memo[n]?.v !== v) memo[n] = { v, r: f() }; return memo[n].r; };
    const { width: w, height: h } = img, src = { w, h, img };
    src.reading = s => { const r = once(['read', [s.colours, s.detail, s.smooth, s.inks].join()], () => Trace.read(img, s)); if (src.read !== r) { src.read = r; memo.stack = memo.q = null; for (const k in memo) if (k[0] === '_') delete memo[k]; } src.smooth = s.smooth; const seen = {}; r.owns = (id, k, at, S, above) => { const m = seen[id + '/' + k] ||= (() => { const n = new Uint8Array(w * h); for (let i = 0; i < n.length; i++) n[i] = r.labels[i] !== Trace.VOID && above(r.labels[i]) ? 1 : 0; const p = Trace.pieces(n, w, h), c = new Uint32Array(p.list.length); for (let i = 0; i < n.length; i++) if (r.labels[i] === id) c[p.id[i]]++; return { p, c }; })(); const X = Math.round(at[0] / S + w / 2 - .5), Y = Math.round(h / 2 - at[1] / S - .5), q = m.p.id[Y * w + X]; return q > 0 && m.c[q] > 8; }; r.fresh = () => { for (const q in seen) delete seen[q]; }; return r; };
    src.stack = ids => once(['stack', ids.join() + src.smooth], () => Trace.stack(src.read, ids, { smooth: src.smooth }));
    src.plan = s => once(['plan', [s.ink, s.thin, s.metres, !!s.hollow].join()], () => Trace.plan(img, s));
    src.soft = () => {
      const N = 500, k = Math.max(w, h) / N, qw = Math.round(w / k), qh = Math.round(h / k), r = src.read;
      return once(['q', qw + 'x' + qh], () => { const memo2 = {}, get = (n, id, f) => memo2[n + id] ||= f(); const o = { w: qw, h: qh };
        o.field = id => get('f', id, () => { const f = new Float32Array(qw * qh); for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) { let s = 0, n = 0; for (let j = Math.floor(y * k); j < Math.min(h, (y + 1) * k); j++) for (let i = Math.floor(x * k); i < Math.min(w, (x + 1) * k); i++) { s += r.labels[j * w + i] === id; n++; } f[y * qw + x] = s / n; } return Trace.soften(f, qw, qh, 3); });
        o.puff = id => get('p', id, () => Trace.puff(o.field(id), qw, qh, 32)); o.pieces = id => get('c', id, () => { const f = o.field(id), m = new Uint8Array(qw * qh); for (let i = 0; i < m.length; i++) m[i] = f[i] >= .5; return Trace.pieces(m, qw, qh); }); return o; });
    };
    src.grid = (nx, ny) => { const c = new Uint32Array(nx * ny), v = new Float32Array(nx * ny), a = new Float32Array(nx * ny), l = new Uint8Array(nx * ny), d = img.data; let lo = 9, hi = -9; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let R = 0, G = 0, B = 0, A = 0, n = 0; const x0 = Math.floor(x * w / nx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w / nx)), y0 = Math.floor(y * h / ny), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / ny)); const votes = {}, L = src.read.labels; let top = 0, win = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const k = L[j * w + i], t = votes[k] = (votes[k] || 0) + 1; if (t > top) { top = t; win = k; } } for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const p = (j * w + i) * 4; A += d[p + 3]; if (L[j * w + i] !== win) continue; R += d[p]; G += d[p + 1]; B += d[p + 2]; n++; } const q = y * nx + x; R /= n; G /= n; B /= n; c[q] = Math.round(R) << 16 | Math.round(G) << 8 | Math.round(B); a[q] = A / ((x1 - x0) * (y1 - y0)) / 255; v[q] = Trace.oklab(Math.round(R), Math.round(G), Math.round(B))[0]; if (a[q] > .5) { lo = Math.min(lo, v[q]); hi = Math.max(hi, v[q]); } l[q] = win; } for (let i = 0; i < v.length; i++) v[i] = clamp((v[i] - lo) / (hi - lo || 1)); return { c, v, a, l }; };
    const toTex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.channel = 1; return t; };
    // The original artwork, kept only where this colour really was, and plain colour everywhere it is hidden.
    src.print = (id, hex) => { const k = '_p' + id + hex; if (memo[k]) return memo[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), q = new T.Color(hex).getHex(), d = img.data, L = src.read.labels, own = src.read.hexes[id] === hex; for (let i = 0; i < w * h; i++) { const p = i * 4, o = own && L[i] === id; im.data[p] = o ? d[p] : q >> 16; im.data[p + 1] = o ? d[p + 1] : q >> 8 & 255; im.data[p + 2] = o ? d[p + 2] : q & 255; im.data[p + 3] = 255; } x.putImageData(im, 0, 0); return memo[k] = toTex(c); };
    // Furniture, doors and text stay as ink on the floor.
    src.planPrint = (s, hex) => { const P = src.plan(s), k = '_f' + [s.ink, s.thin, s.metres, !!s.hollow, hex]; if (memo[k]) return memo[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), q = new T.Color(hex).getHex(), C = [q >> 16, q >> 8 & 255, q & 255], d = img.data; const near = Trace.distance(P.wallMask.map(v => v ? 0 : 1), w, h); for (let i = 0; i < w * h; i++) { const f = clamp((near[i] - 1.2) / 1.5) * (d[i * 4 + 3] / 255); for (let j = 0; j < 3; j++) im.data[i * 4 + j] = C[j] * mix(1, d[i * 4 + j] / 255, f * .72); im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return memo[k] = toTex(c); };
    return src;
  }

  return { Stage, FINISHES, source, light, clamp, mix };
})();
