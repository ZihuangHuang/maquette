/* sun.js: where the sun really stands. From a place on earth, a date, the time on the clock there and the way the house faces come
   the height and direction of the sun, and with them the light on the house. This part is small, because a house that is kept with
   its real sunlight needs it for its very first picture. What people press and see for it is in sunlight.js. */
const Sun = (() => {
  const { sin, cos, tan, asin, acos, atan2, abs, floor, round, min, max, PI } = Math, D = PI / 180, HOUR = 36e5, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = a => atan2(sin(a), cos(a));

  Object.assign(Words.zh, { 'Sunlight': '日照', 'The true sun, for a place, a date and the way the house faces.': '按地点、日期和房子朝向，呈现真实的太阳。' });

  // ---------- the sky's clockwork ----------
  // How far north of the equator the sun stands, and how many minutes a sundial is ahead of the clock (Meeus, as NOAA uses it)
  function solar(ms) {
    const t = (ms / 864e5 + 2440587.5 - 2451545) / 36525, l0 = (280.46646 + t * (36000.76983 + t * .0003032)) * D, m = (357.52911 + t * (35999.05029 - .0001537 * t)) * D, e = .016708634 - t * (.000042037 + .0000001267 * t);
    const c = (sin(m) * (1.914602 - t * (.004817 + .000014 * t)) + sin(2 * m) * (.019993 - .000101 * t) + sin(3 * m) * .000289) * D, om = (125.04 - 1934.136 * t) * D, lam = l0 + c - (.00569 + .00478 * sin(om)) * D, eps = (23.4392911 - .0130042 * t + .00256 * cos(om)) * D, y = tan(eps / 2) ** 2;
    return { lam, dec: asin(sin(eps) * sin(lam)), eqt: 4 / D * (y * sin(2 * l0) - 2 * e * sin(m) + 4 * e * y * sin(m) * cos(2 * l0) - .5 * y * y * sin(4 * l0) - 1.25 * e * e * sin(2 * m)) };
  }
  // the air lifts a low sun: by half a degree at the horizon
  const bent = el => { const h = el / D; return h > 85 ? 0 : (h > 5 ? 58.1 / tan(el) - .07 / tan(el) ** 3 + .000086 / tan(el) ** 5 : h > -.575 ? 1735 + h * (-518.2 + h * (103.4 + h * (-12.79 + h * .711))) : -20.772 / tan(el)) / 3600 * D; };
  // el: height, as it is seen, flat: the same without the air. az: from the south, towards the west. All in radians
  function at(lat, lon, ms) {
    const { dec, eqt } = solar(ms), h = ((((ms / 6e4 % 1440 + eqt + 4 * lon) % 1440 + 1440) % 1440) / 4 - 180) * D, a = lat * D, flat = asin(clamp(sin(a) * sin(dec) + cos(a) * cos(dec) * cos(h), -1, 1)); return { el: flat + bent(flat), flat, az: atan2(sin(h), cos(h) * sin(a) - tan(dec) * cos(a)) };
  }

  // ---------- the clock on the wall ----------
  // Hours that a zone is ahead of Greenwich at a moment, with summer time where it is kept. A browser that does not know the zone gets `off`
  const clocks = {}; function ahead(zone, off, ms) {
    let f = clocks[zone]; if (f === undefined) { try { f = zone ? new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }) : null; } catch { f = null; } clocks[zone] = f; }
    if (!f) return off ?? 0; const p = {}; for (const q of f.formatToParts(ms)) p[q.type] = +q.value; return round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - floor(ms / 1000) * 1000) / 6e4) / 60;
  }
  // The moment at which the clock there shows an hour of a day
  const moment = (s, m, d, h) => { const t = Date.UTC(Sun.year, m - 1, d) + h * HOUR, a = t - ahead(s.zone, s.off, t - (s.off || 0) * HOUR) * HOUR; return t - ahead(s.zone, s.off, a) * HOUR; };

  // ---------- a day ----------
  // Hours on the clock there: rise and set may lie before 0 or after 24. always: 1 when the sun stays up, -1 when it stays down
  const RIM = -.833 * D, days = new Map();
  function day(s, m = s.m, d = s.d) {
    const key = [s.lat, s.lon, s.zone, s.off, m, d, Sun.year].join(); let q = days.get(key); if (q) return q;
    const t0 = moment(s, m, d, 12), z = ahead(s.zone, s.off, t0), eq = solar(t0).eqt; let noon = 12 - eq / 60 - s.lon / 15 + z; noon += noon < 0 ? 24 : noon >= 24 ? -24 : 0; const n = t0 + (noon - 12) * HOUR, up = h => at(s.lat, s.lon, n + h * HOUR).flat, edge = way => { let a = 0; for (let h = way / 6; abs(h) <= 12.01; h += way / 6) { if (up(h) < RIM !== up(a) < RIM) { let lo = a, hi = h; for (let i = 0; i < 18; i++) { const x = (lo + hi) / 2; if (up(x) < RIM === up(a) < RIM) lo = x; else hi = x; } return (lo + hi) / 2; } a = h; } return null; };
    const top = up(0), a = edge(-1), b = edge(1), always = a === null || b === null ? top > RIM ? 1 : -1 : top < RIM ? -1 : 0; q = { noon, rise: always ? null : noon + a, set: always ? null : noon + b, long: always ? always > 0 ? 24 : 0 : b - a, top: at(s.lat, s.lon, n).el, always, start: n - noon * HOUR };
    if (days.size > 900) days.clear(); days.set(key, q); return q;
  }
  const now = (s, h, m = s.m, d = s.d) => at(s.lat, s.lon, day(s, m, d).start + h * HOUR);
  // What the slider under the picture runs through: from before sunrise until after sunset, in whole quarters
  const span = (s, dates = [[s.m, s.d]]) => { let a = 24, b = 0; for (const [m, d] of dates) { const q = day(s, m, d); if (q.always > 0) return [0, 23.75]; a = min(a, q.noon - 3, q.always ? 24 : q.rise - .6); b = max(b, q.noon + 3, q.always ? 0 : q.set + .6); } return [clamp(floor(a * 4) / 4, 0, 20), clamp(Math.ceil(b * 4) / 4, 4, 23.75)]; };

  // ---------- a house and its sun ----------
  // P.sun: { on, name: [English, Mandarin] of the place or nothing, lat, lon, zone, off, m, d, north in degrees or nothing, was: the preview's own hour }
  const N = (v, a, b) => typeof v === 'number' && v >= a && v <= b, MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], word = t => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f<>"\u2028-\u202e\u2066-\u2069]+/g, '').slice(0, 40) : '';
  // Takes only what makes sense, from whatever a file says; nothing otherwise
  function check(q) {
    if (!q || typeof q !== 'object' || !N(q.lat, -90, 90) || !N(q.lon, -180, 180) || !N(q.m, 1, 12) || !N(q.d, 1, 31) || q.m % 1 || q.d % 1 || q.d > MONTH[q.m - 1]) return null; const r = { on: q.on === true, lat: round(q.lat * 100) / 100, lon: round(q.lon * 100) / 100, zone: typeof q.zone === 'string' && /^[A-Za-z][\w+-]{1,20}(\/[\w+-]{1,24}){0,2}$/.test(q.zone) ? q.zone : '', off: N(q.off, -12, 14) ? q.off : round(q.lon / 15), m: q.m, d: q.d };
    const n = Array.isArray(q.name) ? [word(q.name[0]), word(q.name[1])] : null; if (n?.[0]) r.name = [n[0], n[1] || n[0]]; if (N(q.north, -360, 720)) r.north = ((q.north % 360) + 360) % 360; if (q.was && typeof q.was === 'object') r.was = { hour: N(q.was.hour, 0, 24) ? q.was.hour : null, set: q.was.set === true }; return r;
  }
  const real = P => !!(P && P.sun && P.sun.on), given = P => ((P?.D?.site?.north || 0) / D % 360 + 360) % 360, north = P => (P?.sun?.north ?? given(P));
  // What the sky is asked for: the light at an hour, or nothing when the house is shown in its own chosen light. The sun glides from
  // where it stood to where it should be, so that shadows sweep over the ground instead of jumping
  let from = null; const aim = (P, h, dated) => { const s = P.sun, [m, d] = dated || [s.m, s.d], q = now(s, h, m, d); return { el: q.el, az: q.az + north(P) * D, d: day(s, m, d) }; };
  // the hour the same light has in the preview, for the few things that go by the clock, like the mist of the early morning
  const alike = (q, h) => q.always ? 12 : h < q.noon ? 12.1 - 6.1 * (q.noon - h) / max(.5, q.noon - q.rise) : 12.1 + 6.1 * (h - q.noon) / max(.5, q.set - q.noon);
  const light = (P, h, dated, glide) => { let q = aim(P, h, dated); const d = q.d; if (glide) { const g = glide.at; if (g) q = g; } const o = Place.sky(q.az, q.el); o.like = alike(d, h); o.az = q.az; return o; };
  Place.Stage.prototype.real = function (h) { const P = typeof Home !== 'undefined' ? Home.state : null; if (!real(P)) { this.alone = false; return null; } this.alone = true; return light(P, h, this.dated, this.glide ||= {}); };

  // ---------- in the app ----------
  let host = null, part = null, button = null; const more = () => part ||= typeof Sunlight !== 'undefined' ? (Sunlight.attach(host), Sunlight) : null;
  // lets the sun glide from where it is now
  function soften() { const S = host?.S; if (!S?.day || host.calm()) return; const o = S.glide ||= {}, v = S.day.dir; o.at ||= { az: atan2(-v[0], v[2]), el: S.day.el * D }; const W = S.twin; if (W?.k.dated && W.k.day) { const w = W.k.glide ||= {}; w.at ||= { az: atan2(-W.k.day.dir[0], W.k.day.dir[2]), el: W.k.day.el * D }; } host.wake(500); }
  // the sky, the clock and the light as they now have to be. now: at once, without gliding
  function turn(at) { const S = host.S, P = host.P, W = S.twin; if (at) { S.glide = null; if (W?.k.dated) W.k.glide = {}; } S.setHour(P.hour); S.stale = true; if (W?.k.dated) S.within(W, () => { S.setHour(P.hour); S.stale = true; }); if (host.L?.ready && (at || !S.glide?.at)) host.L.start('sun'); host.clock(); host.wake(700); }
  let paid = 0; function tick(dt, t) {
    const S = host?.S, P = host?.P; if (!S || !host.H || !real(P)) return !!part?.tick?.(dt, t); let moved = false; const k = 1 - Math.exp(-dt * 13), ease = (g, dated) => { if (!g?.at) return; const to = aim(P, P.hour, dated), a = wrap(to.az - g.at.az), e = to.el - g.at.el; moved = true; if (abs(a) + abs(e) < .0012) g.at = null; else { g.at.az += a * k; g.at.el += e * k; } };
    ease(S.glide, S.dated); if (S.twin?.k.dated) ease(S.twin.k.glide, S.twin.k.dated); if (moved) { S.setHour(P.hour); S.stale = true; if (S.twin?.k.dated) S.within(S.twin, () => { S.setHour(P.hour); S.stale = true; }); if (!S.glide?.at || t - paid > 420) { paid = t; if (host.L?.ready) host.L.start('sun'); } host.wake(300); } return !!part?.tick?.(dt, t) || moved;
  }
  const hhmm = h => { const m = round(((h % 24) + 24) % 24 * 60) % 1440; return `${floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  // The slider under the picture: its reach and its colours are those of the day. In the preview it is left as it was
  const INKS = [[-14, '#1d2748'], [-7, '#3a3d74'], [-3, '#8a6a97'], [0, '#e9a58b'], [5, '#f6d3a0'], [14, '#c9deea'], [30, '#9ccbe8'], [60, '#8fc1e6']], hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), tint = el => { let i = 0; while (i < INKS.length - 2 && el > INKS[i + 1][0]) i++; const [a, b] = [INKS[i], INKS[i + 1]], t = clamp((el - a[0]) / (b[0] - a[0])), x = hex(a[1]), y = hex(b[1]); return `rgb(${x.map((v, j) => round(v + (y[j] - v) * t)).join()})`; };
  let shown = ''; function clock(ui, P) {
    const r = real(P), e = ui.hour; if (!r) { if (shown) { shown = ''; delete ui.root.dataset.sun; e.min = 5; e.max = 21; e.step = .05; e.value = P.hour; e.style.removeProperty('--day'); } return; }
    const L = part?.dates?.() || [[P.sun.m, P.sun.d]], [a, b] = span(P.sun, L), key = [a, b, P.sun.lat, P.sun.lon, L].join(); if (key !== shown) { shown = key; ui.root.dataset.sun = 'on'; e.min = a; e.max = b; e.step = .25; const [m, d] = L[0]; e.style.setProperty('--day', `linear-gradient(90deg,${Array.from({ length: 25 }, (_, i) => `${tint(now(P.sun, a + (b - a) * i / 24, m, d).el / D)} ${(i / .24).toFixed(1)}%`).join()})`); }
    e.value = P.hour; e.style.setProperty('--p', (P.hour - a) / (b - a));
  }
  function attach(h) { host = h; button = Viewer.el('button', { type: 'button', class: 'h-sun', onclick: () => { if (more()) part.press(); else h.say('One moment, this part is still arriving…', 1); } }); h.ui.time.after(button); h.ui.time.addEventListener('input', () => { if (real(h.P)) soften(); }, true); h.ui.time.addEventListener('input', () => { if (real(h.P) && h.calm()) turn(true); }); }
  const ICON = '<path d="M3 18.500h18M6.500 18.500a5.500 5.500 0 0 1 11 0"/><path d="M12 6V9M4.800 9.800l1.900 1.900M19.200 9.800l-1.900 1.900"/>';
  function chrome(sheet) { if (!button) return; const tr = Words.t, on = real(host.P); button.replaceChildren(Viewer.el('span', { svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON}</svg>` }), Viewer.el('b', { text: tr('Sunlight') })); button.title = tr('The true sun, for a place, a date and the way the house faces.'); button.setAttribute('aria-expanded', sheet === 'sun'); button.classList.toggle('on', on); button.disabled = !host.H; more()?.chrome(sheet); }
  const sheet = () => more() ? part.sheet() : [], follow = t => { part?.follow(t); };
  return { solar, at, ahead, moment, day, now, span, check, real, given, north, light, tint, hhmm, soften, turn, tick, clock, attach, chrome, sheet, follow, ICON, D, MONTH, year: new Date().getFullYear() };
})();
