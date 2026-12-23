/* roam.js: getting about on a phone. A stick for one thumb to walk with, looking round by moving the phone itself, tips that
   are said once, and small touches the hand can feel. */
const Roam = (() => {
  const { el } = Viewer, tr = Words.t, PI = Math.PI, hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const TIPS = 'maquette.tips', svg = (d, w = 1.7) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const PHONE = '<rect x="7.500" y="4" width="9" height="16" rx="2"/><path d="M11 17.300h2M4.500 9 2.700 12l1.800 3M19.500 9l1.800 3-1.800 3"/>', WAY = '<path d="m8.500 14 3.500-3.500 3.500 3.500"/>';
  let h = null, pad = null, knob = null, look = null, finger = null, none = false, gyro = null, told = ''; const push = { f: 0, s: 0 };
  const thumbs = () => matchMedia('(pointer: coarse)').matches;
  // a tick in the hand, on phones that have one
  const tick = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {} };
  // a tip is said the first time it helps, and never again on that device
  function tip(key, text, secs = 6) { let old = ''; try { old = localStorage.getItem(TIPS) || ''; } catch {} if (old.split(' ').includes(key)) return false; try { localStorage.setItem(TIPS, (old + ' ' + key).trim()); } catch {} h.say(text); told = text; setTimeout(hush, secs * 1000); return true; }
  const hush = () => { if (told && h.said() === tr(told)) h.say(''); told = ''; };
  function attach(host) {
    h = host; knob = el('i', { svg: svg('<circle cx="12" cy="4.600" r="1.700"/><path d="M12 8.500 9 11M12 8.500v5l-3 6.500M12 13.500l2.600 2.600.9 3.900M12 8.500l2.700 2.700 2.300.6"/>') }); pad = el('div', { class: 'r-pad', 'aria-hidden': 'true' }, ...['0', '90', '180', '270'].map(a => el('b', { svg: svg(WAY), style: `transform:rotate(${a}deg)` })), knob);
    look = el('button', { type: 'button', class: 'r-look', hidden: true, onclick: () => motion(!gyro) }); h.ui.root.append(pad, look);
    const move = e => { const b = pad.getBoundingClientRect(), R = b.width / 2, x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R, l = hyp(x, y), m = Math.min(1, l), k = l > 1 ? 1 / l : 1; knob.style.transform = `translate(${x * k * R * .62}px,${y * k * R * .62}px)`; const p = m < .14 ? 0 : (m - .14) / .86; push.f = l ? -y / l * p : 0; push.s = l ? x / l * p : 0; h.wake(); };
    const drop = e => { if (finger !== e.pointerId) return; finger = null; push.f = push.s = 0; knob.style.transform = ''; pad.classList.remove('on'); h.wake(); };
    pad.addEventListener('pointerdown', e => { if (finger !== null) return; e.preventDefault(); finger = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch {} pad.classList.add('on'); tick(); move(e); }); pad.addEventListener('pointermove', e => { if (finger === e.pointerId) move(e); }); pad.addEventListener('pointerup', drop); pad.addEventListener('pointercancel', drop); pad.addEventListener('lostpointercapture', drop); pad.addEventListener('contextmenu', e => e.preventDefault());
    Words.on(draw); draw();
  }
  function draw() { if (!look) return; const t = tr('Look by moving the phone'); look.replaceChildren(el('span', { svg: svg(PHONE) }), el('b', { text: tr('Move to look') })); look.setAttribute('aria-label', t); look.title = t; look.setAttribute('aria-pressed', !!gyro); look.hidden = none || !thumbs() || !('DeviceOrientationEvent' in window); }
  // Where the back of the phone points, from the three angles it reports: how far round, and how far up.
  function aimed(e) { if (e.alpha == null || e.beta == null || e.gamma == null) return null; const k = PI / 180, a = e.alpha * k, b = e.beta * k, g = e.gamma * k, x = -Math.sin(g) * Math.cos(a) - Math.cos(g) * Math.sin(b) * Math.sin(a), y = -Math.sin(g) * Math.sin(a) + Math.cos(g) * Math.sin(b) * Math.cos(a), z = -Math.cos(g) * Math.cos(b); return { a: hyp(x, y) > .2 ? Math.atan2(x, y) : null, e: Math.asin(clamp(z, -1, 1)) }; }
  function turned(e) { const q = aimed(e); if (!q || !gyro) return; if (q.a !== null) gyro.a = q.a; gyro.e = q.e; }
  async function motion(on) {
    if (!on) { removeEventListener('deviceorientation', turned); gyro = null; draw(); return false; }
    const D = window.DeviceOrientationEvent; let ok = !!D; if (D?.requestPermission) try { ok = await D.requestPermission() === 'granted'; } catch { ok = false; }
    if (!ok) { h.say('Your phone did not allow this. You can still drag to look around.'); setTimeout(() => h.say(''), 4200); return false; }
    gyro = { a: null, e: 0 }; addEventListener('deviceorientation', turned); draw(); tick(); const mine = gyro;
    setTimeout(() => { if (gyro === mine && gyro.a === null) { motion(false); none = true; draw(); h.say('This phone does not share its movement here. You can still drag to look around.'); setTimeout(() => h.say(''), 4200); } }, 1600); return true;
  }
  // The view follows the phone from wherever it was looking, so nothing jumps, and a finger can still turn it as well.
  function step(dt, me) {
    if (!gyro || gyro.a === null) return false; const g = gyro; if (g.me !== me) { g.me = me; g.az = me.az; g.el = me.el; g.ba = me.az + g.a; g.be = me.el - g.e; }
    g.ba += wrap(me.az - g.az); g.be += me.el - g.el; const da = wrap(g.ba - g.a - me.az), de = g.be + g.e - me.el, far = Math.abs(da) + Math.abs(de); let any = false;
    if (far > (g.going ? .0012 : .004)) { const k = 1 - Math.exp(-dt * 14), to = me.el + de * k; me.az += da * k; me.el = clamp(to, -1.2, 1.1); if (me.el !== to) g.be = me.el - g.e; any = g.going = true; } else g.going = false; g.az = me.az; g.el = me.el; return any;
  }
  return { attach, push, step, tick, tip, hush, thumbs, motion, aimed, get moving() { return !!(push.f || push.s); }, get gyro() { return !!gyro; } };
})();
