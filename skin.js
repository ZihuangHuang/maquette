/* skin.js: how surfaces look up close. Wood grain, concrete, stone, cloth and gravel are drawn by the graphics chip when the
   page opens, so nothing has to be downloaded. The same descriptions are used on screen, in the light map and in photographs. */
const Skin = (() => {
  const T = THREE;
  // ---------- noise that repeats at the edges of its tile ----------
  const NOISE = `
  uvec3 pcg(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
  vec3 h3(vec2 i, float s){ return vec3(pcg(uvec3(ivec3(ivec2(floor(i + .5)) + 4096, int(s))))) * (1./4294967295.); }
  float vn(vec2 p, vec2 per, float s){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h3(mod(i,per),s).x, h3(mod(i+vec2(1,0),per),s).x, f.x), mix(h3(mod(i+vec2(0,1),per),s).x, h3(mod(i+vec2(1,1),per),s).x, f.x), f.y); }
  float fbm(vec2 u, vec2 per, int o, float s){ float a = .5, r = 0., w = 0.; for (int i = 0; i < o; i++) { r += a*vn(u*per, per, s + float(i)*17.); w += a; a *= .5; per *= 2.; } return r / w; }
  // nearest and second nearest points: distance, distance, and the cell's own random numbers
  void cells(vec2 u, float per, float s, float jit, out float F1, out float F2, out vec3 id, out vec2 to){ vec2 p = u*per, i = floor(p), f = p - i; F1 = F2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec3 h = h3(mod(i + g, per), s); vec2 d = g + .5 + (h.xy - .5)*jit - f; float l = length(d); if (l < F1) { F2 = F1; F1 = l; id = h3(mod(i + g, per), s + 5.); to = d; } else if (l < F2) F2 = l; } }`;

  // each pattern gives: height, how much of the second colour, and a tone of its own
  const PATTERNS = `
  vec3 pat(int k, vec2 u){ const float PI2 = 6.2831853; float F1, F2; vec3 id; vec2 to; vec2 O = vec2(1);
    if (k == 0) return vec3(fbm(u, O*64., 3, 1.)*.0003, fbm(u, O*4., 4, 2.), .5);
    if (k == 1) { float a = fbm(u, O*5., 3, 3.), b = fbm(u, O*40., 4, 4.), c = abs(fbm(u + .04*vec2(a, b), O*9., 3, 5.) - .5); return vec3(a*.006 + b*.0016 - smoothstep(.06, 0., c)*.0008, clamp(fbm(u, O*3., 6, 6.)*1.6 - .3, 0., 1.), .5); }
    if (k == 2) { float w = fbm(u, vec2(1, 3), 3, 7.) - .5, w2 = fbm(u, vec2(3, 12), 3, 8.) - .5, v = u.y + .11*w + .012*w2, ring = .5 + .5*sin(PI2*(22.*v + 3.*(vn(vec2(u.x, fract(v))*vec2(1, 7), vec2(1, 7), 77.) - .5))), ln = fbm(vec2(u.x, fract(v)), vec2(2, 130), 4, 9.), pore = smoothstep(.62, .9, vn(vec2(u.x*22., v*460.), vec2(22, 460), 10.)), wide = fbm(vec2(u.x, fract(v)), vec2(1, 7), 2, 78.); float t = clamp(.05 + .13*pow(ring, 1.6) + .62*(ln - .3) + .3*(wide - .4) + .2*pore, 0., 1.); return vec3(-(pore*.0006 + ln*.0004 + ring*.0002), t, fbm(u, O*2., 3, 11.)); }
    if (k == 3) { float c = fbm(u, O*3., 7, 12.), st = vn(u*vec2(46, 2), vec2(46, 2), 13.); cells(u, 54., 14., 1., F1, F2, id, to); float r = .06 + .24*id.y*id.y, hole = id.x < .42 ? smoothstep(r, r*.35, F1) : 0.; return vec3(fbm(u, O*90., 3, 15.)*.0012 - hole*.004 + c*.002, clamp(mix(c*1.7 - .38 + (st - .5)*.16, 1.25, hole*.85), 0., 1.), 1. - hole); }
    if (k == 4) { // marble: a few long veins that lean one way, each swelling and fading along its length with a soft cloud on one side, and hairs between them
      vec2 w = vec2(fbm(u, O*2., 5, 16.), fbm(u, O*2., 5, 17.)) - .5, w2 = vec2(fbm(u, O*10., 4, 18.), fbm(u, O*10., 4, 19.)) - .5, p = u + .5*w + .03*w2; float m = fbm(u, O*2., 4, 20.), v = 0., cloud = 0.;
      for (int i = 0; i < 4; i++) { float I = float(i); vec2 dir = i == 0 ? vec2(1, 1) : i == 1 ? vec2(2, 1) : i == 2 ? vec2(1, 2) : vec2(1, -1); float t = fract(dot(p, dir) + .31*I + .12) - .5, far = abs(t)/length(dir), al = fbm(fract(u + .29*I), O*3., 4, 80. + I), on = smoothstep(.4, .6, fbm(fract(u + .17*I), O*2., 3, 86. + I) + (i == 0 ? .1 : i == 3 ? -.04 : .02)), wide = mix(.0009, .0085, pow(smoothstep(.38, .72, al), 2.))*(i == 0 ? 1. : .5); v = max(v, (1. - smoothstep(wide*.3, wide + .0016, far))*on*(.45 + .75*al)); cloud = max(cloud, exp(-far*(t > 0. ? 15. : 46.))*on*(i == 0 ? .34 : .2)); }
      float r = 1. - abs(2.*fbm(fract(p + .12*w.yx), O*5., 5, 22.) - 1.), hair = pow(r, 60.)*.3*smoothstep(.5, .62, fbm(u, O*3., 3, 23.)); return vec3(0., clamp(v*.8 + cloud + hair + .16*(fbm(u, O*3., 5, 21.) - .28), 0., 1.), m); }
    if (k == 5) { float t = 0., tone = .5; for (int i = 0; i < 3; i++) { float n = i == 0 ? 22. : i == 1 ? 52. : 120.; cells(u + .006*vec2(fbm(u, O*30., 2, 22.), fbm(u, O*30., 2, 23.)), n, 24. + float(i), .95, F1, F2, id, to); float chip = step(id.x, i == 0 ? .3 : .42)*smoothstep(.03, .1, F2 - F1); if (chip > .02) { t = mix(t, .25 + .75*id.y, chip); tone = mix(tone, id.z, chip); } } return vec3(0., t*step(.0, t), tone); }
    if (k == 6) { float n = 56.; vec2 p = u*n, c = floor(p), f = p - c; float a = h3(vec2(mod(c.x, n), 0.), 25.).x, b = h3(vec2(mod(c.y, n), 1.), 26.).x, over = mod(c.x + c.y, 2.), sx = sin(3.14159*f.x), sy = sin(3.14159*f.y), hx = sx*(.55 + .45*sy)*(.8 + .4*a), hy = sy*(.55 + .45*sx)*(.8 + .4*b), h = mix(hx, hy, over)*(.75 + .5*vn(p*vec2(over > .5 ? .5 : 2., over > .5 ? 2. : .5), over > .5 ? vec2(n*.5, n*2.) : vec2(n*2., n*.5), 27.)); return vec3(h*.006, clamp(1.05 - h*1.15, 0., 1.), mix(a, b, over)); }
    if (k == 7) { vec2 w = vec2(fbm(u, O*24., 3, 28.), fbm(u, O*24., 3, 29.)) - .5; cells(u + .03*w, 26., 30., .9, F1, F2, id, to); float nub = sqrt(max(0., 1. - F1*F1*1.5)), l = fbm(u, O*110., 3, 31.); return vec3(nub*.018 + l*.004, clamp(1.1 - nub*1.05 + (l - .5)*.7, 0., 1.), id.z); }
    if (k == 8) { cells(u + .01*vec2(fbm(u, O*20., 2, 32.), fbm(u, O*20., 2, 33.)), 56., 34., .9, F1, F2, id, to); float cr = 1. - smoothstep(0., .22, F2 - F1), l = fbm(u, O*5., 5, 35.); return vec3(-cr*.0016 + l*.006, clamp(cr*.5 + l*.9 - .3, 0., 1.), id.z); }
    if (k == 9) { float a = fbm(u, O*150., 2, 36.), b = fbm(u, O*46., 3, 37.), l = fbm(u, O*4., 4, 38.); return vec3(a*.006 + b*.006, clamp(.9 - a*.9 + (l - .5)*.8 + (b - .5)*.5, 0., 1.), l); }
    if (k == 10) { vec2 w = vec2(fbm(u, O*30., 2, 39.), fbm(u, O*30., 2, 40.)) - .5; cells(u + .012*w, 30., 41., .92, F1, F2, id, to); float e = F2 - F1, s = smoothstep(.02, .3, e), dome = sqrt(clamp(1. - F1*F1*1.9, 0., 1.)); return vec3((dome*.75 + id.x*.35)*s*.026, clamp(1. - s*1.15 + (id.y - .5)*.35*s, 0., 1.), id.z); }
    if (k == 11) { float best = 0., tone = .5; for (int L = 0; L < 4; L++) { float n = 34. + float(L)*7.; vec2 p = u*n, c = floor(p); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = c + vec2(x, y); vec3 h = h3(mod(g, n), 42. + float(L)), j = h3(mod(g, n), 52. + float(L)); float a = h.z*PI2; vec2 d = p - g - h.xy, q = vec2(d.x*cos(a) + d.y*sin(a), -d.x*sin(a) + d.y*cos(a)); float ln = 1.1 + .8*j.x, t = clamp(q.x/ln, 0., 1.), wd = .12*(1. - t*.85), m = smoothstep(wd, wd*.4, abs(q.y + .12*t*t))*step(0., q.x)*step(q.x, ln)*(.35 + .65*t)*(.55 + .45*j.y); if (m > best) { best = m; tone = j.z; } } } return vec3(best*.02, clamp(1.05 - best*1.25, 0., 1.), tone); }
    if (k == 12) { vec2 w = vec2(fbm(u, O*4., 5, 60.), fbm(u, O*4., 5, 61.)) - .5; cells(u + .16*w, 5., 62., .95, F1, F2, id, to); float r = 1. - abs(2.*fbm(u + .05*w, O*6., 6, 63.) - 1.), g = fbm(u, O*60., 4, 64.); return vec3(F1*.05*.6 + (1. - r)*.03 + g*.006, clamp(pow(r, 6.)*.7 + (1. - smoothstep(0., .1, F2 - F1))*.35 + g*.5 - .15, 0., 1.), id.z); }
    if (k == 13) { float w = fbm(u, vec2(4, 3), 3, 65.) - .5, r = 1. - abs(2.*fbm(vec2(u.x + .06*w, u.y), vec2(9, 2), 5, 66.) - 1.), g = fbm(u, vec2(60, 24), 3, 67.); return vec3((1. - pow(r, 3.))*.03 + g*.006, clamp(pow(r, 3.)*.9 + g*.4 - .15, 0., 1.), g); }
    if (k == 14) { float a = fbm(u, vec2(3, 300), 3, 68.); return vec3(a*.0006, a, .5); }
    if (k == 15) { float h = 0.; for (int i = 0; i < 22; i++) { vec3 r = h3(vec2(i, 3), 69.), q = h3(vec2(i, 4), 70.); vec2 f = floor((r.xy - .5)*(i < 9 ? 9. : 26.) + .5); if (dot(f, f) < .5) f = vec2(2, 1); h += sin(PI2*(dot(f, u) + r.z))/(length(f)*(2. + q.x*2.)); } return vec3(h*.06, .5 + .5*h, .5); }
    { // travertine: fine level layers, with small long pores here and there along them
      float w = fbm(u, vec2(2, 3), 4, 71.) - .5, y = u.y + .06*w, b = fbm(vec2(u.x, fract(y)), vec2(1, 9), 5, 72.)*.5 + fbm(vec2(u.x, fract(y)), vec2(2, 46), 4, 75.)*.28 + fbm(u, vec2(3, 4), 4, 79.)*.22, where = smoothstep(.52, .74, fbm(vec2(u.x, fract(y)), vec2(4, 40), 3, 74.)), p = vn(vec2(u.x*150., fract(y)*540.), vec2(150, 540), 73.), pit = smoothstep(.7, .88, p)*where; return vec3(-pit*.0022 - b*.0005, clamp((b - .5)*1.7 + .36 + pit*.34, 0., 1.), b); } }`;

  const QUAD = 'in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', HEAD = 'precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;\n';
  const quadGeo = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };
  // a one-off pass over the whole of a picture
  class Pass { constructor(frag, uniforms, o = {}) { this.u = uniforms; this.mat = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: HEAD + (o.vert || QUAD), fragmentShader: HEAD + frag, uniforms, depthTest: false, depthWrite: false, ...o.mat }); this.mesh = new T.Mesh(Pass.geo ||= quadGeo(), this.mat); this.mesh.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.mesh); this.cam ||= new T.Camera(); } run(r, target = null, layer = 0) { const old = r.getRenderTarget(); r.setRenderTarget(target, layer); r.render(this.scene, this.cam); r.setRenderTarget(old); } }

  function textures(r, size) {
    const n = Styles.TEX.length, rt = new T.WebGLArrayRenderTarget(size, size, n, { type: T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }); rt.texture.wrapS = rt.texture.wrapT = T.RepeatWrapping; rt.texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); rt.texture.colorSpace = T.NoColorSpace;
    const p = new Pass(NOISE + PATTERNS + 'in vec2 vUv; out vec4 o; uniform int uK; uniform float uE; void main(){ vec2 e = vec2(uE, 0.); vec3 a = pat(uK, vUv); vec2 s = vec2(pat(uK, fract(vUv + e.xy)).x - pat(uK, fract(vUv - e.xy + 1.)).x, pat(uK, fract(vUv + e.yx)).x - pat(uK, fract(vUv - e.yx + 1.)).x)/(2.*uE); s = -s/sqrt(1. + dot(s, s)); o = vec4(s*.5 + .5, a.y, a.z); }', { uK: { value: 0 }, uE: { value: 1 / size } });
    return { n, mat: p.mat, step(i) { p.u.uK.value = i; p.run(r, rt, i); }, done() { p.mat.dispose();
    // averaged versions for surfaces seen from far away
    const gl = r.getContext(), t = r.properties.get(rt.texture).__webglTexture; r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, 1000); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture(); return rt.texture; } };
  }

  // ---------- what a surface is made of, at one point ----------
  const SURFACE = `
  uniform sampler2D uMat; uniform sampler2DArray uTex;
  struct Surf { vec3 c; float r, m, e, sheen, thin; vec2 s; };
  float h1(vec2 p);
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
  float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
  // unevenness with detail at every size that nowhere repeats, as a picture laid edge to edge would; px is the size of a pixel on it
  float patchy(vec2 p, float px){ float s = 0., a = .5, w = 0.; for (int i = 0; i < 4; i++) { s += a*mix(vn(p), .5, smoothstep(.3, .9, px)); w += a; a *= .52; p = mat2(1.62, 1.21, -1.21, 1.62)*p + 7.3; px *= 2.02; } return clamp(s/w*1.6 - .3, 0., 1.); }
  float seamOf(float d, float w, float px){ return clamp((w - d)/px + .5, 0., 1.)*min(1., 2.*w/px); }
  #ifdef FLATTEX
  vec4 tx(float k, vec2 p, vec2 a, vec2 b){ return textureLod(uTex, vec3(p, k), log2(max(1e-5, max(length(a), length(b)))*float(textureSize(uTex, 0).x))); }
  #else
  vec4 tx(float k, vec2 p, vec2 a, vec2 b){ return textureGrad(uTex, vec3(p, k), a, b); }
  #endif
  /*pictures*/
  Surf surface(int id, int set, vec2 p, vec2 dx, vec2 dy, vec3 tint){
    #ifdef PAINTED
    PICTURE
    #endif
    #ifndef PAINTED
    int R = set*6; vec4 A = texelFetch(uMat, ivec2(id, R), 0), B = texelFetch(uMat, ivec2(id, R + 1), 0), Q = texelFetch(uMat, ivec2(id, R + 2), 0), L = texelFetch(uMat, ivec2(id, R + 3), 0), J = texelFetch(uMat, ivec2(id, R + 4), 0), X = texelFetch(uMat, ivec2(id, R + 5), 0);
    bool turn = J.w > .5; if (turn) { p = p.yx; dx = dx.yx; dy = dy.yx; } float px = max(1e-4, .7*(length(dx) + length(dy))), seam = 0., tone = .5, dark = 0.; vec2 off = vec2(0), sl = vec2(0), f, U = L.yz; int lay = int(L.x + .5); bool across = false;
    if (lay == 1 || lay == 2 || lay == 3 || lay == 7) { float row = floor(p.y/U.y), o = lay == 1 || lay == 7 ? h1(vec2(row, 7.))*U.x : lay == 3 ? mod(row, 2.)*.5*U.x : 0., col = floor((p.x + o)/U.x); f = vec2(p.x + o - col*U.x, p.y - row*U.y); vec2 id2 = vec2(col, row); tone = h1(id2 + 3.); if (lay == 7) tone = mix(h1(vec2(row, 3.)), tone, .3); off = vec2(h1(id2 + 11.), h1(id2 + 23.))*9.; if (X.w < -.5) { float pair = floor(col*.5); off = vec2(h1(vec2(pair, row) + 11.), h1(vec2(pair, row) + 23.))*9.; p = vec2(col - pair*2. > .5 ? U.x - f.x : f.x, f.y); } }
    else if (lay == 4) { float k = floor(U.x/U.y + .5), i = floor(p.x/U.y), j = floor(p.y/U.y), m = mod(i - j, 2.*k); vec2 id2; if (m < k) { f = vec2(p.x - (i - m)*U.y, p.y - j*U.y); id2 = vec2(i - m, j); } else { float n = 2.*k - 1. - m; f = vec2(p.y - (j - n)*U.y, p.x - i*U.y); id2 = vec2(i + 311., j - n); across = true; } U.x = k*U.y; tone = h1(id2 + 3.); off = vec2(h1(id2 + 11.), h1(id2 + 23.))*9.; }
    if (lay == 9) { // six-sided tiles: the nearest of two grids of middles
      vec2 r = vec2(U.x, U.x*1.7320508), a = mod(p, r) - r*.5, b = mod(p + r*.5, r) - r*.5, g = dot(a, a) < dot(b, b) ? a : b, i = floor((p - g)/r*2. + .5), q = abs(g); float d = U.x*.5 - max(q.x, q.x*.5 + q.y*.8660254); tone = h1(i + 3.); off = vec2(h1(i + 11.), h1(i + 23.))*9.; seam = seamOf(d, L.w*.5, px); sl += (1. - smoothstep(L.w*.5, L.w*.5 + .003, d))*normalize(g + 1e-5)*.4*min(1., .003/px); }
    if (X.w > 1.5) sl += (vec2(h1(vec2(tone*91., 2.)), h1(vec2(tone*57., 7.))) - .5)*.075; // laid by hand: no two tiles quite in one plane
    if (lay >= 1 && lay <= 4 || lay == 7) { vec2 e = min(f, U - f); float w = L.w*.5, sx = seamOf(e.x, w, px), sy = seamOf(e.y, w, px); seam = max(sx, sy); float bv = max(.0025, L.w*.6); vec2 g = (1. - smoothstep(vec2(w), vec2(w + bv), e))*sign(f - U*.5)*min(1., bv/px); sl += g*(lay == 7 ? .25 : .55); }
    if (lay == 5) { float row = floor(p.y/U.y), y = p.y - row*U.y; tone = h1(vec2(row, 5.)); off = vec2(h1(vec2(row, 9.))*9., row*.37); if (U.y < .3) { float k = y/U.y, hw = .36, q = (k - .5)/hw, vis = clamp(U.y/px*.5 - .5, 0., 1.); float gap = smoothstep(.98, 1.06, abs(q)); seam = mix(.26, gap, vis); sl.y += (abs(q) < 1. ? q*abs(q)*1.1 : 0.)*vis; dark = (1. - gap)*smoothstep(.6, 1., abs(q))*.35*vis; } else { float d = min(y, U.y - y); sl.y += (1. - smoothstep(.006, .016, d))*sign(y - U.y*.5)*.9*min(1., .02/px); dark = seamOf(d, .004, px)*.3; } }
    if (lay == 6) { float col = floor(p.x/U.y), x = p.x/U.y - col - .5, row = floor(p.y/U.x), y = p.y/U.x - row, vis = clamp(U.y/px*.5 - .5, 0., 1.); tone = h1(vec2(col, row)); off = vec2(tone*3., col); bool top = abs(x) < .24; sl.x += (top ? x/.24*1.2 : -(x - sign(x)*.5)/.26*.9)*vis; float lip = seamOf(y*U.x, .012, px); dark = max(lip*.65, (smoothstep(.17, .24, abs(x)) - smoothstep(.24, .4, abs(x)))*.75*vis); if (!top) dark = max(dark, .3*vis); sl.y -= .12; seam = 0.; }
    if (lay == 8) { // growing things: no two patches alike, and broad changes of tone across a field
      vec2 r = mat2(.8, -.6, .6, .8)*p + 3.7, rx = mat2(.8, -.6, .6, .8)*dx, ry = mat2(.8, -.6, .6, .8)*dy; 
      // one picture of grass laid edge to edge shows from above as a quilt, so the broad layer keeps changing place across the field, and the fine one goes with distance
      float b2 = B.w*.37, at = vn(p*.13 + 5.)*6., i0 = floor(at); vec4 k1 = tx(A.w, p*B.w, dx*B.w, dy*B.w), k2 = mix(tx(A.w, r*b2 + vec2(h1(vec2(i0, 3.)), h1(vec2(i0, 8.))), rx*b2, ry*b2), tx(A.w, r*b2 + vec2(h1(vec2(i0 + 1., 3.)), h1(vec2(i0 + 1., 8.))), rx*b2, ry*b2), smoothstep(.3, .7, at - i0)); float n1 = vn(p/U.x), n2 = vn(r/U.y + 9.), n3 = vn(r/U.x*3.1 + 21.), w = smoothstep(.3, .7, n3); vec4 k = mix(k1, k2, mix(w*.6 + .2, 1., smoothstep(.01, .03, px))); float big = (n1 - .5)*.55 + (n2 - .5)*.75;
      vec3 c = mix(A.rgb, B.rgb, clamp(k.b*.72 + .16 + big*L.w, 0., 1.)); c = mix(c, c*vec3(1.16, 1.06, .74), smoothstep(.56, .86, n2)*.5*L.w); c *= 1. + Q.w*(k.a - .5)*.7;
      // tufts within it, and on a lawn the faint bands a mower leaves
      float f1 = 1. - smoothstep(.12, .4, px), f2 = 1. - smoothstep(.03, .12, px), t = 0.; if (f1 > 0.) t += (vn(p*2.9 + 40.) - .5)*.36*f1; if (f2 > 0.) t += (vn(r*8.7 + 3.) - .5)*.44*f2; if (J.x > .9) t += (smoothstep(.4, .6, abs(fract(p.x/1.16) - .5)*2.) - .5)*.13*f1; c *= 1. + t; Surf s; s.c = c*tint; s.r = Q.x; s.m = 0.; s.e = 0.; s.sheen = X.y; s.thin = X.z; s.s = (k.rg*2. - 1.)*Q.z; return s; }
    vec2 q = (across ? p.yx : p) + off, gx = across ? dx.yx : dx, gy = across ? dy.yx : dy; vec4 k = tx(A.w, q*B.w, gx*B.w, gy*B.w); vec2 n = (k.rg*2. - 1.)*Q.z;
    if (lay == 7) { vec4 g = tx(2., (p + off)*vec2(.55, 1.4), dx*vec2(.55, 1.4), dy*vec2(.55, 1.4)); n += (g.rg*2. - 1.)*.8; k.b = clamp(k.b + (g.b - .3)*.24 + (tone - .5)*.16, 0., 1.); vec2 h = vec2(mod(p.x, 1.2) - .6, mod(p.y, .87) - .435); float hd = length(h), ho = seamOf(hd, .011, px); seam = max(seam*.6, ho); sl += ho < .5 ? vec2(0) : vec2(0); }
    if (across) n = n.yx; sl += n; vec3 c = mix(A.rgb, B.rgb, k.b); c *= 1. + Q.w*(tone - .5)*1.3 + Q.w*(k.a - .5)*.7; if (lay == 1 || lay == 4 || lay == 3) c = mix(c, B.rgb, max(0., tone - .72)*Q.w*1.6); c = mix(c, J.rgb, seam); c *= 1. - dark; c *= tint; if (turn) sl = sl.yx; if (lay == 4 && across) {} 
    Surf s; s.c = max(c, vec3(.0)); s.r = clamp(Q.x + (k.b - .4)*.12*(1. - Q.y) + seam*.3, .015, 1.); s.m = Q.y*(1. - seam); s.e = X.x; s.sheen = X.y; s.thin = X.z; s.s = sl; return s;
    #endif
  }`;
  // the same, for pictures (see hang.js). They have a program of their own, so that the one everything else is drawn with stays small
  const painted = src => '#define PAINTED\n' + src.replace('/*pictures*/', Hang.PAINT).replace('PICTURE', Hang.LOOK), mixed = src => painted(src).replace('#ifndef PAINTED', '#if 1');

  // a spray of leaves drawn on one small card: how much of a pixel it covers, how each leaf tilts, and its own tone
  const LEAVES = `
  float sprig = 0.; vec2 grain = vec2(.03); // which spray this is, so that no two are alike, and how large a pixel is on it each way
  vec4 spray(int k, vec2 q, float px){ float d = 1., tilt = 0., id = 0., t, far = smoothstep(.011, .036, px); vec2 p = q;
    if (far >= 1.) {} // too small to make out a single leaf
    else if (k == 1 || k == 2) { float n = k == 1 ? 4. : 6., asp = k == 1 ? .8 : .55, co = k == 1 ? .6 : .79, si = k == 1 ? .8 : .61, L0 = k == 1 ? .43 : .37, W0 = k == 1 ? .098 : .042; p.y *= asp; float s = p.y < 0. ? -1. : 1., y = abs(p.y), xb = p.x - y*co/si, o = s > 0. ? .15 : k == 1 ? .62 : .3, i = clamp(floor(xb*n - o + .5), 0., n - 1.), x0 = (i + o)/n*.86, r = fract(sin((i + s*7.)*12.9898)*43758.5453), L = L0*(1.08 - .45*x0)*(.8 + .35*r), a = (p.x - x0)*co + y*si, c = -(p.x - x0)*si + y*co; t = clamp(a/L, 0., 1.); d = abs(c) - W0*(1. - t)*sqrt(t)*2.6*(.85 + .3*r); if (a < 0. || a > L) d = max(d, max(-a, a - L)); tilt = s*(.55 + .5*r); id = r; float e = p.x - .7, te = clamp(e/.3, 0., 1.), dd = y - W0*(1. - te)*sqrt(te)*2.6; if (e < 0.) dd = max(dd, -e); if (dd < d) { d = dd; tilt = .1; id = .5; } float st = y - .009*(1.2 - p.x); if (st < d) { d = st; id = -1.; } }
    else if (k == 3) { vec2 g = vec2(q.x, q.y + .5)*2., c = floor(clamp(g, vec2(0), vec2(1.99))); float r = fract(sin(dot(c, vec2(127.1, 311.7)))*43758.5453), a = (r - .5)*2.6 + (c.y > .5 ? .5 : -.5); vec2 e = (g - c - .5)*mat2(cos(a), sin(a), -sin(a), cos(a)) + vec2(.33, 0.); float R = length(e), th = atan(e.y, e.x), m = clamp(floor(th/.6 + .5), -3., 3.), l = .84*(1. - .085*m*m), u = clamp(R/l, 0., 1.); d = R*abs(sin(clamp(th - m*.6, -1.5, 1.5))) - .105*(1. - u)*sqrt(u)*2.6; d = min(max(d, R - l), R - .13); d *= .5; tilt = m*.16 + (r - .5); id = r; }
    else if (k == 4) { float R = length(q*vec2(1, 1.1)), th = atan(q.y*1.1, q.x), m = clamp(floor(th/.105 + .5), -11., 11.), r = fract(sin(m*91.7)*437.5), l = .72 + .28*r; d = R*abs(sin(clamp(th - m*.105 + (r - .5)*.03, -1.5, 1.5))) - .0105*(1. - .6*R); d = max(d, R - l); tilt = m*.06; id = r; }
    else if (k == 5) { float R = length(q*vec2(1, .8)), th = atan(q.y*.8, q.x), m = clamp(floor(th/.3 + .5), -1., 1.), r = fract(sin((m + 3.)*51.3)*437.5), l = .7 + .3*r, u = clamp(R/l, 0., 1.); d = R*abs(sin(clamp(th - m*.3, -1.5, 1.5))) - .052*(1. - u)*sqrt(u)*2.6; d = max(d, R - l); tilt = m*.5; id = r; }
    else { vec2 g = vec2(q.x, q.y + .5)*5., c = floor(g); d = 1.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 h = c + vec2(x, y); if (h.x < 0. || h.y < 0. || h.x > 4. || h.y > 4.) continue; float r = fract(sin(dot(h, vec2(127.1, 311.7)))*43758.5453), a = r*6.28; vec2 e = (g - h - .5 - (vec2(r, fract(r*17.)) - .5)*.7)*mat2(cos(a), sin(a), -sin(a), cos(a)); float z = (length(e*vec2(1, 1.8)) - .62)*.2; if (z < d) { d = z; id = r; tilt = (r - .5)*1.4; } } }
    // once single leaves are smaller than a pixel, clusters of them two or three pixels wide take their place, each with its own tone and turn
    float cv = clamp(.5 - d/px, 0., 1.); if (far > 0.) { vec2 n = exp2(floor(log2(max(.46/grain, vec2(1.5))) + .4)), g = (q + vec2(0., .5))*n, c = floor(g), e = g - c - .5; vec3 h = fract(vec3(c.xyx + sprig*61.7 + n.x)*vec3(.1031, .1030, .0973)); h += dot(h, h.yxz + 33.33); h = fract((h.xxy + h.yzz)*h.zyx); float rim = length(((c + .5)/n - .5)*vec2(2., 2.1)), full = (1. - smoothstep(.3, 1.02, rim))*(k == 6 ? 1.15 : .98); e -= (h.xy - .5)*.62; float ra = h.x*6.283, co = cos(ra), si = sin(ra); e = mat2(co, si, -si, co)*e; float s = step(h.z, full)*(1. - smoothstep(.38, .7, length(e*vec2(.9, 1.45)))); cv = mix(cv, max(s, .1*full), far)*(1. - .85*smoothstep(.3, .7, max(grain.x, grain.y))); if (far > .5 || id < 0.) { id = h.x*.86 + .07; tilt = (h.y - .5)*1.5; } }
    return vec4(cv, tilt, id, 0.); }`;

  // ---------- the sky, the haze and the hills far away ----------
  const SKY = `
  uniform vec3 uZen, uHor, uGnd, uGlow, uSunD; uniform float uHills, uStars, uBand; uniform vec4 uDew;
  float r1(float x){ x = fract(x*.1031); x *= x + 33.33; x *= x + x; return fract(x); }
  float n1(float x, float per){ float i = floor(x), f = x - i; f = f*f*(3. - 2.*f); return mix(r1(mod(i, per)), r1(mod(i + 1., per)), f); }
  float ridge(float a, float k, float s){ float per = k*8.; float x = (a/6.2831853 + .5)*per; return n1(x + s*0., per)*.55 + n1(x*2.7 + 13.*s, per*2.7)*.27 + n1(x*7. + 31.*s, per*7.)*.12 + n1(x*19. + 7.*s, per*19.)*.06; }
  vec3 dome(vec3 d, float blur){ float h = d.y, k = 1. - exp(-max(0., h)*(uBand - uBand*.57*blur)); vec3 c = mix(uHor, uZen, k); float s = max(0., dot(d, uSunD)), near = exp(-abs(h)*5.); c += uGlow*(pow(s, 5.)*.22*(.35 + near) + pow(s, 48.)*.6*(1. - blur)); c = mix(c, uGnd, smoothstep(.02 + blur*.5, -.12 - blur*.5, h)); return c; }
  // the haze things fade into with distance: the sky just above the horizon, the way someone looks, worked out with as little as possible
  vec4 mist(vec3 V, float x){ float s = max(0., dot(vec3(-V.x, .02, -V.z), uSunD)), s2 = s*s, s4 = s2*s2, s8 = s4*s4, s16 = s8*s8; float up = clamp(-V.y, .02, .4), near = exp(-up*5.); vec3 c = mix(uHor, uZen, 1. - exp(-up*(uBand - uBand*.171))) + uGlow*(s4*s*.22*(.35 + near) + s16*s16*s16*.42); float g = exp(-x*.75); return vec4(mix(mix(c, uZen, .46*g), uGnd, .12*g)*2.1, 1. - exp(-x*sqrt(sqrt(x)))); }
  // mist that lies over the ground: how much, from which height, how quickly it thins out upwards, and from how far away
  float dew(vec3 p, float D){ return uDew.x <= 0. ? 0. : uDew.x*exp(-max(0., p.y - uDew.y)*uDew.z)*smoothstep(uDew.w*.4, uDew.w*4., D); }
  vec3 sky(vec3 d, float blur, bool hills){ vec3 c = dome(d, blur); if (hills && uHills > 0. && blur < .5 && d.y < .22) { float a = atan(d.z, d.x); for (int i = 0; i < 4; i++) { float fi = float(i), top = (.088 - fi*.018)*(.3 + .95*ridge(a, 1.6 + fi*1.3, 3.7 + fi*9.1)) - .008, e = .0012 + blur*.03, m = smoothstep(top + e, top - e, d.y); vec3 far = dome(vec3(d.x, max(.02, d.y), d.z), 0.); vec3 tone = mix(far, uZen*.62 + uGnd*.1, .1 + fi*.13); tone = mix(tone, far, max(smoothstep(top, top - .1, d.y)*.75, smoothstep(max(top*.75, .01), .0, d.y))); c = mix(c, tone, m*uHills); } }
    return c; }`;
  // the sky itself, with drifting cloud by day and stars by night
  const DOME = SKY + `
  in vec3 d; out vec4 o; uniform vec3 uSunC, uSkyE; uniform vec2 uWind;
  float h2(vec2 p){ p = fract(p*vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x*p.y*7.13); }
  float v2(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a*v2(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 7.1; a *= .5; } return s; }
  void main(){ vec3 n = normalize(d), c = sky(n, 0., true); if (n.y > .015) { vec2 p = n.xz/(n.y + .16)*vec2(1.15, .75) + vec2(3.7, 1.9) + uWind.x*.0011; float w = fb(p*.9 + 2.3), f = fb(p*1.5 + vec2(w*2.1, w*1.2)), m = smoothstep(.45, .8, f)*smoothstep(.02, .17, n.y)*smoothstep(1.2, .5, n.y); float s = max(0., dot(n, uSunD)); float day = clamp(uSunC.r*1.6, 0., 1.); vec3 lit = uSkyE*mix(.3, .95, day) + uHor*.35 + uSunC*(.1 + .22*pow(s, 3.)) + uGlow*(.25 + .5*s); c = mix(c, lit, m*(.62 - .3*uStars)*mix(.8, 1., day)); }
    if (uStars > .01 && n.y > .04) { vec2 q = vec2(atan(n.z, n.x)*70., asin(n.y)*70.), i = floor(q), f = q - i - .5; float r = h2(i + 11.); if (r > .82) { vec2 e = (vec2(h2(i + 3.), h2(i + 5.)) - .5)*.8; float px = max(length(fwidth(q)), .012), b = pow(fract(r*57.3), 5.)*1.6 + .12; c += vec3(.9, .95, 1.1)*uStars*b*smoothstep(px*.95, px*.2, length(f - e))*smoothstep(.04, .3, n.y); } }
    o = vec4(c*mix(2.1, 1., smoothstep(.0, .06, -n.y)), .5); }`;
  return { NOISE, DOME, SURFACE, painted, mixed, LEAVES, SKY, HEAD, QUAD, Pass, textures, quadGeo };
})();
