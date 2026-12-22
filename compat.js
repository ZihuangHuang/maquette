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
