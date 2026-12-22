/* compat.js: helps older phones along. It fills in a few newer browser features, and works out the
   panel colours itself where the browser cannot mix them. On a current browser it does nothing.
   Written in plain older JavaScript on purpose. */
(function () {
  if (!self.structuredClone) self.structuredClone = function (v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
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
