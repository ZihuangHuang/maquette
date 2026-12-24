/* turf.js: a lawn that is really grass. The garden is looked at once from straight above to learn where grass grows and how high
   the ground lies there; blades are sown on it, and each takes its colour from the light that falls on that very spot. */
const Turf = (() => {
  const T = THREE, { clamp } = Form, EDGE = 13, LAWN = Styles.id('lawn'), WILD = Styles.id('ground'), LAND = Styles.id('land'), MOSS = Styles.id('moss');
  const WHERE = Place.IN + `
  out vec4 o;
  void main(){ int id = int(kin().x + .5); float k = id == ${LAWN} || id == ${MOSS} ? 1. : id == ${WILD} || id == ${LAND} ? .5 : 0., h = clamp((vP.y + 16.)/32., 0., .9999)*255.; o = vec4(k, floor(h)/255., fract(h), 1.); }`;
  const BLADE = near => (near ? '#define NEAR\n' : '') + Skin.SKY + `
  in vec3 position; in vec4 at; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition, uSunC, uBlade; uniform vec4 uPlot; uniform vec2 uWind; uniform float uFar, uNear, uShore; uniform sampler2D uAbove; out vec3 vC;
  #ifdef NEAR
  uniform sampler2D uWhere; uniform vec3 uRing;
  #endif
  float hh(vec2 p){ p = fract(p*vec2(.1031, .11369)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y)*p.x); }
  float patchy(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
  void main(){
    #ifdef NEAR
    // the same few thousand blades are always the ones around whoever walks, each in its own place in the garden
    vec3 g = vec3(cameraPosition.x + mod(at.x*uRing.x - cameraPosition.x, uRing.x) - uRing.x*.5, 0., cameraPosition.z + mod(at.z*uRing.x - cameraPosition.z, uRing.x) - uRing.x*.5); vec4 w0 = textureLod(uWhere, vec2((g.x - uPlot.x)*uPlot.z, 1. - (g.z - uPlot.y)*uPlot.z), 0.); if (w0.r < .3) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0); return; } g.y = (w0.g + w0.b/255.)*32. - 16.;
    float ring = length(g.xz - cameraPosition.xz)/uRing.x, wild = step(w0.r, .8), r = at.w, room = (1. - smoothstep(.36, .49, ring))*smoothstep(uRing.y, uRing.z, ring);
    #else
    vec3 g = at.xyz; float wild = step(1., at.w), r = at.w - wild, room = 1.;
    #endif
    if (g.y < uShore + .05) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0); return; }
    float a = fract(r*97.31), b = fract(r*571.7), c = fract(r*331.3), d = fract(r*1031.7), t = position.y; vec3 V = cameraPosition - g; float D = length(V), m = D*uBlade.y; V /= D;
    // mown short in the garden; beyond it long, uneven and in drifts
    float drift = patchy(g.xz*.55)*.6 + patchy(g.xz*1.7 + 9.)*.4, tall = mix(.034 + .034*b, .05 + .2*b*b*smoothstep(.3, .75, drift) + .05*c, wild)*uBlade.z*(.35 + .65*room), wide = max(mix(.0042, .0052, wild)*(.7 + .6*c), m*1.2)*room, yaw = a*6.2832, lean = (.2 + .8*d)*tall*mix(.7, .95, wild);
    vec2 dir = vec2(cos(yaw), sin(yaw)), own = vec2(-dir.y, dir.x), face = normalize(vec2(-V.z, V.x) + 1e-5), sd = normalize(mix(own*(dot(own, face) < 0. ? -1. : 1.), face, clamp(m*260., .3, 1.)));
    vec3 p = g + vec3(dir.x*lean*t*t, tall*(t - .14*t*t), dir.y*lean*t*t); p.xz += sd*position.x*wide*.5*(1. - .85*t*t);
    if (uWind.y > 0.) p.xz += uWind.y*t*t*tall*vec2(.9, .42)*(.24*sin(uWind.x*1.25 + dot(g.xz, vec2(.35, .22))*2.2) + .09*sin(uWind.x*3.9 + r*40.));
    vec3 light = textureLod(uAbove, vec2((g.x - uPlot.x)*uPlot.z, 1. - (g.z - uPlot.y)*uPlot.z), 0.).rgb, sun = uSunC/(uSunC + dot(uSunC, vec3(.1)) + .35);
    float side = dot(dir, uSunD.xz)*.3*sun.g, thru = pow(max(0., dot(-V, uSunD)), 4.)*sun.g*1.1*t;
    vec3 tone = mix(vec3(.86, 1., .8), vec3(1.3, 1.16, .8), c*c*mix(.7, 1., wild)); if (d > .93) tone = mix(tone, vec3(1.75, 1.42, .95), .55);
    vC = light*tone*mix(.5, 1.36 + .2*wild, t)*(.84 + .32*b)*(1. + side)*(1. + thru);
    vec4 hz = mist(V, max(0., D - uNear)/uFar); vC = mix(vC, hz.rgb, 1. - (1. - hz.a)*exp(-dew(g, D))); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
  }`;
  const PAINT = 'in vec3 vC; out vec4 o; void main(){ o = vec4(clamp(vC, 0., 60.), .5); }';

  // draws only what is solid, from above, into rt
  function above(S, t, rt, coat) { const r = S.r, U = S.U, was = r.getRenderTarget(), old = [], bg = S.scene.children[1], cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), k = [U.uFar.value, U.uCut.value.w, U.uTurfK.value, U.uSweepW.value, U.uDew.value.x]; U.uDew.value.x = 0; U.uFar.value = 1e7; U.uCut.value.w = 999; U.uTurfK.value = 0; U.uSweepW.value = 0; bg.visible = false; S.extra?.forEach(q => { q.visible = false; }); for (const f of S.floors) { old.push(f.solid.material, f.leaves?.visible, f.glass?.visible, f.group.position.y); if (f.leaves) f.leaves.visible = false; if (f.glass) f.glass.visible = false; f.group.position.y = 0; if (coat) f.solid.material = coat; }
    r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(S.scene, t.cam); r.setRenderTarget(was); r.setClearColor(cc, ca); bg.visible = true; S.extra?.forEach(q => { q.visible = true; }); S.floors.forEach((f, i) => { f.solid.material = old[i * 4]; if (f.leaves) f.leaves.visible = old[i * 4 + 1]; if (f.glass) f.glass.visible = old[i * 4 + 2]; f.group.position.y = old[i * 4 + 3]; }); [U.uFar.value, U.uCut.value.w, U.uTurfK.value, U.uSweepW.value, U.uDew.value.x] = k; }

  function grow(S) {
    const b = S.box, cx = (b[0] + b[3]) / 2, cz = (b[2] + b[5]) / 2, half = clamp(Math.max(b[3] - b[0], b[5] - b[2]) / 2 + EDGE, 18, 60), size = half * 2, n = S.small ? 768 : 1024, cam = new T.OrthographicCamera(-half, half, half, -half, 1, 260); cam.position.set(cx, 120, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld();
    const t = { cam, at: 0, rise: 0 }, where = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), coat = S.raw(Place.VERT, WHERE, { plain: true, u: S.floors[0].own, side: T.DoubleSide }), px = new Uint8Array(n * n * 4); above(S, t, where, coat); S.r.readRenderTargetPixels(where, 0, 0, n, n, px); coat.dispose();
    // sown thickly inside the garden, thinning out into the meadow
    const X = (b[3] - b[0]) / 2, Z = (b[5] - b[2]) / 2, thin = (x, z) => { const q = Math.hypot(Math.max(0, Math.abs(x - cx) - X), Math.max(0, Math.abs(z - cz) - Z)), k = clamp((q - 2) / (EDGE - 2.5)); return 1 - k * k * (3 - 2 * k); }, s = size / n, W = new Float32Array(n * n); let sum = 0; for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) if (px[i * 4] > 100) sum += W[i] = thin(cx - half + (k + .5) * s, cz + half - (j + .5) * s) * (px[i * 4] > 200 ? 1 : .75);
    if (sum < 200) { where.dispose(); t.free = () => {}; return t; } let q = 48271, R = () => (q = q * 16807 % 2147483647) / 2147483647, most = Math.min(S.care > 1 ? 45000 : S.small ? 95000 : 210000, sum * s * s * (S.small ? 170 : 420)), rate = most / sum, A = new Float32Array(Math.ceil(most * 1.05 + 400) * 4), k = 0; const end = A.length / 4;
    for (let j = 0, i = 0; j < n && k < end; j++) for (let c = 0; c < n && k < end; c++, i++) { if (!W[i]) continue; let m = Math.floor(W[i] * rate + R()); while (m-- > 0 && k < end) { A[k * 4] = cx - half + (c + R()) * s; A[k * 4 + 1] = (px[i * 4 + 1] + px[i * 4 + 2] / 255) / 255 * 32 - 16; A[k * 4 + 2] = cz + half - (j + R()) * s; A[k * 4 + 3] = R() * .998 + (px[i * 4] > 200 ? 0 : 1); k++; } }
    const two = !S.small, blades = (A, k) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(two ? [-1, 0, 0, 1, 0, 0, -1, .5, 0, 1, .5, 0, 0, 1, 0] : [-1, 0, 0, 1, 0, 0, 0, 1, 0]), 3)); g.setIndex(two ? [0, 1, 2, 2, 1, 3, 2, 3, 4] : [0, 1, 2]); g.setAttribute('at', new T.InstancedBufferAttribute(A.subarray(0, k * 4), 4)); g.instanceCount = k; return g; }, g = blades(A, k);
    const lit = new T.WebGLRenderTarget(n / 2, n / 2, { type: S.half ? T.HalfFloatType : T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }), own = { uAbove: { value: lit.texture }, uPlot: { value: new T.Vector4(cx - half, cz - half, 1 / size, 0) }, uBlade: { value: new T.Vector3(0, .001, 0) } }, mesh = new T.Mesh(g, S.raw(BLADE(false), PAINT, { u: own, side: T.DoubleSide }));
    mesh.frustumCulled = false; mesh.renderOrder = .5; mesh.layers.set(1); S.world.add(mesh);
    // round the feet of whoever walks: a thick ring close by, and a thinner one further out
    const close = (S.care > 1 ? [[8, 0, .001, 9000], [18, .1, .16, 9000]] : S.small ? [[8, 0, .001, 15000], [22, .1, .16, 24000]] : [[8, 0, .001, 42000], [22, .1, .16, 80000]]).map(([wide, i0, i1, n]) => { const B = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) B[i] = R(); const q = new T.Mesh(blades(B, n), S.raw(BLADE(true), PAINT, { u: { ...own, uWhere: { value: where.texture }, uRing: { value: new T.Vector3(wide, i0, i1) } }, side: T.DoubleSide })); q.frustumCulled = false; q.renderOrder = .5; q.layers.set(1); q.visible = false; S.world.add(q); return q; }); S.U.uTurf.value.set(cx, cz, X, Z); t.count = k; t.mesh = mesh; t.close = close; t.lit = lit; t.own = own; t.free = () => { for (const q of [mesh, ...close]) { q.parent?.remove(q); q.geometry.dispose(); q.material.dispose(); } where.dispose(); lit.dispose(); S.U.uTurfK.value = 0; }; return t;
  }

  // called before each picture: grass is there once the house stands, grows for a moment, and keeps up with the light
  function tend(S, rt) {
    const g = S.floors.find(f => f.garden); if (!g || Turf.off) return; const up = g.group.visible && S.floors.every(f => f.own.uGrow.value > 900) && !S.U.uTest.value && !S.extra; if (!S.turf) { if (!up) return; S.turf = grow(S); } const t = S.turf; if (!t.mesh) return; t.mesh.visible = up; for (const q of t.close) q.visible = up && !!S.view.eye; if (!up) { S.U.uTurfK.value = 0; t.rise = 0; return; }
    const now = performance.now(); if (!t.born) t.born = now; t.rise = Place.calm() ? 1 : clamp((now - t.born) / 1100); const e = 1 - Math.pow(1 - t.rise, 3); S.U.uTurfK.value = e; t.own.uBlade.value.set(0, 2 * Math.tan(S.cam.fov * Math.PI / 360) * S.tall / S.h / rt.height, e);
    if (t.rev !== S.sunRev && now - t.at > 90 || now - t.at > (S.count ? 4000 : 700) || !S.count && rt === S.still) { t.rev = S.sunRev; t.at = now; above(S, t, t.lit); }
  }
  return { tend, off: false, EDGE };
})();
