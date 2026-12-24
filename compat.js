/* compat.js: helps older phones along. It fills in a few newer browser features, and works out the
   panel colours itself where the browser cannot mix them. On a current browser it does nothing.
   Written in plain older JavaScript on purpose. */
(function () {
  if (!self.structuredClone) self.structuredClone = function (v) {        // copies binary data too, which the PDF reader relies on
    var seen = new Map(), copy = function (o) {
      if (o === null || typeof o !== 'object') return o; if (seen.has(o)) return seen.get(o); var r, k = Object.prototype.toString.call(o).slice(8, -1);
      if (k === 'ArrayBuffer') r = o.slice(0); else if (ArrayBuffer.isView(o)) { var b = o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength); r = k === 'DataView' ? new DataView(b) : new o.constructor(b); } else if (k === 'Date') r = new Date(+o); else if (k === 'RegExp') r = new RegExp(o.source, o.flags); else if (o instanceof Error) { r = new Error(o.message); r.name = o.name; } else if (k === 'Blob' || k === 'File' || k === 'ImageBitmap' || k === 'ImageData') r = o;
      if (r) { seen.set(o, r); return r; }
      if (k === 'Map') { r = new Map(); seen.set(o, r); o.forEach(function (x, y) { r.set(copy(y), copy(x)); }); return r; } if (k === 'Set') { r = new Set(); seen.set(o, r); o.forEach(function (x) { r.add(copy(x)); }); return r; }
      r = Array.isArray(o) ? new Array(o.length) : {}; seen.set(o, r); Object.keys(o).forEach(function (q) { r[q] = copy(o[q]); }); return r;
    }; return copy(v);
  };
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  [Array, String].forEach(function (T) { if (!T.prototype.at) Object.defineProperty(T.prototype, 'at', { value: function (n) { n = Math.trunc(n) || 0; return this[n < 0 ? this.length + n : n]; }, writable: true, configurable: true }); });
  var can = function (v) { return !!(self.CSS && CSS.supports && CSS.supports('color', v)); };
  if (can('light-dark(red,red)') && can('color-mix(in oklab,red,red)')) return;
  var root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)'), last = '';
  var rgb = function (h) { h = h.trim().replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16) || 0; }); };
  var mix = function (a, part, b) { a = rgb(a); b = rgb(b); return '#' + a.map(function (v, i) { return ('0' + Math.round(v * part + b[i] * (1 - part)).toString(16)).slice(-2); }).join(''); };
  var paint = function () {
    var t = root.getAttribute('data-theme'), dark = t ? t === 'dark' : night.matches, css = getComputedStyle(root), stage = css.getPropertyValue('--stage'), accent = css.getPropertyValue('--accent'), key = stage + accent + dark; if (key === last) return; last = key;
    var base = dark ? '#141114' : '#ffffff', ink = dark ? '#f6f1f2' : '#1c1519', panel = mix(stage, .13, base), act = dark ? mix(accent, .7, '#ffffff') : mix(accent, .82, '#000000');
    var all = { base: base, ink: ink, panel: panel, field: mix(ink, .08, panel), line: mix(ink, .16, panel), soft: mix(ink, .68, panel), act: act, 'act-over': mix(act, .88, ink) }; for (var k in all) root.style.setProperty('--' + k, all[k]);
  };
  paint(); new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['style', 'data-theme'] }); if (night.addEventListener) night.addEventListener('change', paint); else if (night.addListener) night.addListener(paint);
})();

// ---------- what an iPhone or iPad does differently ----------
(() => {
  const ua = navigator.userAgent; if (!/iP(hone|ad|od)/.test(ua) && !(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return;
  // two fingers move the house, never the page: an enlarged page could not be brought back from the picture
  document.addEventListener('gesturestart', e => e.preventDefault());
  // the keyboard pushes the page up, and now and then leaves it there
  document.addEventListener('focusout', () => setTimeout(() => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) scrollTo(0, parseFloat(document.documentElement.style.getPropertyValue('--up')) || 0); }, 320));
  // a slider moves only when the finger lands on its knob. Here it comes to the finger, wherever that lands
  let on = null; const num = (v, d) => v === '' || isNaN(v) ? d : +v, span = i => [num(i.min, 0), num(i.max, 100)];
  const to = (i, x) => { const r = i.getBoundingClientRect(), [a, b] = span(i), k = Math.max(0, Math.min(1, (x - r.left - 13) / Math.max(1, r.width - 26))), was = i.value, st = i.step === 'any' ? 0 : num(i.step, 1), v = a + k * (b - a); i.value = st ? a + Math.round((v - a) / st) * st : v; if (i.value !== was) i.dispatchEvent(new Event('input', { bubbles: true })); };
  addEventListener('touchstart', e => { const i = e.target, p = e.touches[0]; on = null; if (e.touches.length > 1 || i?.type !== 'range' || i.disabled || i.offsetWidth < i.offsetHeight) return; const r = i.getBoundingClientRect(), [a, b] = span(i), knob = r.left + 13 + (i.value - a) / (b - a || 1) * (r.width - 26); if (Math.abs(p.clientX - knob) > 23) on = { i, x: p.clientX, y: p.clientY, go: false }; }, { passive: true });
  addEventListener('touchmove', e => { if (!on) return; const p = e.touches[0], dx = Math.abs(p.clientX - on.x), dy = Math.abs(p.clientY - on.y); if (!on.go) { if (dy > 9 && dy > dx) { on = null; return; } if (dx < 5) return; on.go = true; } if (e.cancelable) e.preventDefault(); to(on.i, p.clientX); }, { passive: false });
  addEventListener('touchend', e => { if (!on) return; const { i, go, x } = on; on = null; if (!go) to(i, x); i.dispatchEvent(new Event('change', { bubbles: true })); }); addEventListener('touchcancel', () => { on = null; });
})();
