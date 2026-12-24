/* start.js: goes into the page itself, so that something is there from the first moment. It fetches the app in small pieces, keeps
   each one on the device as soon as it is complete, and never fetches a piece twice. A piece that stops half way goes on from
   there, over a new connection. From the second opening on, the app starts from what is kept; a newer version is fetched beside it.
   tools/pack.py puts the list of pieces in place of SET, and the sample's drawing in place of PLAN. */
(function () {
  'use strict';
  var SET = /*SET*/null, PLAN = /*PLAN*/null, doc = document, now = function () { return Date.now(); }, t0 = now(), $ = function (q) { return doc.querySelector(q); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, zh = /^zh/i.test(get('maquette.lang') || navigator.language || ''), say = function (en, cn) { return (self.Words ? Words.lang === 'zh' : zh) ? cn : en; };
  var hand = Math.min(screen.width, screen.height) < 820 || !!(self.matchMedia && matchMedia('(pointer: coarse)').matches), calm = !!(self.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- on an iPhone's home screen ----------
  // Both of these are taken along at the moment somebody adds Maquette there. From iOS 27 on the clock's colour follows what lies
  // beneath it, so the picture may fill the whole screen; before that it would be white on white paper
  var ua = navigator.userAgent, touch = 'standalone' in navigator && 'ontouchend' in doc && /Safari\//.test(ua); if (touch && +(/Version\/(\d+)/.exec(ua) || [])[1] > 26) $('meta[name="apple-mobile-web-app-status-bar-style"]').content = 'black-translucent';
  // the picture that stands there while the installed app starts: the logo on the same paper as the first screen
  function cover() {
    if (!touch || navigator.standalone || cover.done) return; cover.done = true; var im = new Image(), k = self.devicePixelRatio || 2, s = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)]; im.onload = function () {
      (s[0] > 700 ? [0, 1] : [0]).forEach(function (i) { try { var c = doc.createElement('canvas'), x = c.getContext('2d'), a = 104 * k, r = a * .23, l = doc.createElement('link'); c.width = Math.round(s[i] * k); c.height = Math.round(s[1 - i] * k); x.fillStyle = '#efeeeb'; x.fillRect(0, 0, c.width, c.height); x.translate((c.width - a) / 2, (c.height - a) / 2);
        x.beginPath(); x.moveTo(r, 0); x.arcTo(a, 0, a, a, r); x.arcTo(a, a, 0, a, r); x.arcTo(0, a, 0, 0, r); x.arcTo(0, 0, a, 0, r); x.closePath(); x.shadowColor = 'rgba(110,30,60,.28)'; x.shadowBlur = 34 * k; x.shadowOffsetY = 12 * k; x.fillStyle = '#ee5a72'; x.fill(); x.shadowColor = 'transparent'; x.clip(); x.drawImage(im, -a * 100 / 824, -a * 100 / 824, a * 1024 / 824, a * 1024 / 824); // the drawing has a margin of 100 all round
        l.rel = 'apple-touch-startup-image'; l.media = '(device-width: ' + s[0] + 'px) and (device-height: ' + s[1] + 'px) and (-webkit-device-pixel-ratio: ' + k + ') and (orientation: ' + (i ? 'landscape' : 'portrait') + ')'; l.href = c.toDataURL('image/png'); c.width = c.height = 1; doc.head.appendChild(l); } catch (e) { } });
    }; im.src = 'icons/logo.svg';
  }

  // ---------- the drawing ----------
  // The plan of the house that is about to stand there. It lies on the sheet in pencil and is inked in as the app arrives.
  var first = $('#first'), svg = first.querySelector('svg'), note = first.querySelector('p'), box = PLAN.box, at = 0, goal = 0, gone = false, fly = null, ink = 0;
  (function own() {        // somebody's own house: its drawing is on this device
    var raw = get('maquette.home.v1'), P, f, i; if (!raw || /"sample":"garden"/.test(raw)) return; try {
      P = JSON.parse(raw); f = P.D.floors.filter(function (q) { return q.rank === 0; })[0] || P.D.floors[0]; var X = [], Y = [], walls = '', pens = [], ring = function (r) { return r.map(function (p, i) { return (i ? 'L' : 'M') + Math.round(p[0] * 50) + ' ' + Math.round(p[1] * 50); }).join('') + 'z'; };
      f.foot.concat((f.terr || []).map(function (t) { return t.p; })).forEach(function (s) { s[0].forEach(function (p) { X.push(p[0]); Y.push(p[1]); }); }); f.walls.forEach(function (s) { s.forEach(function (r) { walls += ring(r); }); });
      (f.ink || []).forEach(function (s) { var t = atob(s), b = new Uint8Array(t.length), o = ''; for (i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); b = new Int16Array(b.buffer); for (i = 0; i + 3 < b.length; i += 4) o += 'M' + Math.round(b[i] / 2) + ' ' + Math.round(b[i + 1] / 2) + 'L' + Math.round(b[i + 2] / 2) + ' ' + Math.round(b[i + 3] / 2); pens.push(o); });
      if (X.length && walls) { PLAN = { walls: walls, pens: pens }; box = [Math.min.apply(0, X), Math.min.apply(0, Y), Math.max.apply(0, X), Math.max.apply(0, Y)]; }
    } catch (e) { }
  })();
  var W = (box[2] - box[0]) * 50, H = (box[3] - box[1]) * 50, X0 = box[0] * 50, Y0 = box[1] * 50, sheet = '<path class="w" d="' + PLAN.walls + '"/>' + PLAN.pens.map(function (d, i) { return '<path class="p' + i + '" d="' + d + '"/>'; }).join('');
  svg.innerHTML = '<defs><clipPath id="wet"><path/></clipPath></defs><g class="plan"><g class="pencil">' + sheet + '</g><g class="ink" clip-path="url(#wet)">' + sheet + '</g></g><g class="dim"><path class="a"/><path class="b"/><text></text></g>';
  var plan = svg.querySelector('.plan'), wet = svg.querySelector('#wet path'), da = svg.querySelector('.dim .a'), db = svg.querySelector('.dim .b'), num = svg.querySelector('text');
  // where the app will draw the same plan: clear of the title above and the bar below
  function rest() { var w = innerWidth, h = innerHeight, wide = w > 860, top = Math.min(.3, (wide ? 90 : 150) / h) * h, low = h - Math.min(.44, (wide ? 200 : 300) / h) * h, k = Math.min(w * .82 / W, (low - top) * .86 / H); return [w / 2 - W * k / 2, (top + low) / 2 - H * k / 2, w / 2 + W * k / 2, (top + low) / 2 + H * k / 2]; }
  function paint() {
    var r = rest(), t, e; if (fly) { t = Math.min(1, (now() - fly.t) / (calm ? 1 : 420)); e = t * t * (3 - 2 * t); r = r.map(function (v, i) { return v + (fly.r[i] - v) * e; }); if (t === 1 && !fly.done) { fly.done = true; leave(); } }
    var kx = (r[2] - r[0]) / W, ky = (r[3] - r[1]) / H; plan.setAttribute('transform', 'translate(' + r[0].toFixed(2) + ' ' + r[1].toFixed(2) + ') scale(' + kx.toFixed(5) + ' ' + ky.toFixed(5) + ') translate(' + -X0 + ' ' + -Y0 + ')');
    var s = X0 + Y0 - 90 + (W + H + 260) * ink, y = r[3] + 26, x = r[0] + (r[2] - r[0]) * ink; wet.setAttribute('d', 'M' + (s + 900) + ' -900L-900 ' + (s + 900) + 'L-900 -900z');
    da.setAttribute('d', 'M' + r[0] + ' ' + (y - 9) + 'v18M' + r[2] + ' ' + (y - 9) + 'v18M' + r[0] + ' ' + y + 'H' + r[2]); db.setAttribute('d', 'M' + r[0] + ' ' + y + 'H' + x + 'm-4 4l8 -8M' + (r[0] - 4) + ' ' + (y + 4) + 'l8 -8'); num.setAttribute('x', (r[0] + r[2]) / 2); num.setAttribute('y', y + 23); num.textContent = Math.round(W * 2 * ink) * 10; note.style.top = Math.round(y + 38) + 'px';
  }
  (function step() { if (gone) return; goal += (.985 - goal) * .0006; at = Math.max(at, Math.min(1, goal)); var d = at - ink; ink = Math.min(1, fly ? ink + Math.max(.03, d * .16) : ink + Math.max(Math.min(d, .002), d * .07)); paint(); first.setAttribute('aria-valuenow', Math.round(ink * 100)); requestAnimationFrame(step); })();
  function leave() { first.className = 'first gone'; setTimeout(function () { gone = true; if (first.parentNode) first.parentNode.removeChild(first); }, 520); }
  // The app calls this once its own sheet lies there, and says where the plan is on it. The drawing moves to that place and gives way.
  // A link to one house shows another plan than the one drawn here, so there the drawing only fades
  self.maquetteReady = function (r) { if (self.maquetteUp) return; self.maquetteUp = true; tell(''); at = goal = 1; if (r && !calm && ink > .02 && !/[?&]house=/.test(location.search)) { fly = { r: r, t: now() }; } else { ink = 1; leave(); } };
  self.maquetteDrawn = function () { return !gone && !self.maquetteUp && ink > .02; };

  // what is said, and only when there is something to say
  var said = '', tell = function (t) { if (said !== t) { said = t; note.textContent = t; note.className = t ? 'on' : ''; } };
  function talk() {
    if (self.maquetteUp || dead) return; var still = now() - last, sw = 'serviceWorker' in navigator;
    if (navigator.onLine === false && !whole) tell(say('There is no connection at the moment. It carries on by itself.', '现在没有网络，恢复后会自动继续。'));
    else if (still > 40000 && !whole) tell(say('Still waiting for the network. Switching between Wi-Fi and mobile data often helps.', '还在等待网络。切换一下 Wi-Fi 和手机流量，通常会有帮助。'));
    else if (still > 9000 && !whole) tell(say('Waiting for the network. What has arrived is kept.', '正在等待网络，已经收到的部分不会丢失。'));
    else if (now() - t0 > 4500 && fresh) tell(sw ? say('Only the first opening takes this long. After that it opens at once, even offline.', '只有第一次打开需要等一会儿，以后会马上打开，没有网络也能用。') : say('Only the first opening takes this long. After that it opens much faster.', '只有第一次打开需要等一会儿，以后会快很多。')); else tell('');
  }
  var dead = false, leaving = false, fresh = true, whole = false; setInterval(talk, 700);
  // nothing more can be done by itself
  function stop(en, cn, again) { if (dead || leaving) return; dead = true; tell(''); note.className = 'on box'; note.textContent = say(en, cn); if (again) { var b = doc.createElement('button'); b.type = 'button'; b.textContent = say('Try again', '再试一次'); b.onclick = again; note.appendChild(b); } }

  // ---------- what is kept on this device ----------
  var DB = null, keys = {}, held = {}, saves = [];
  function openDB() { return new Promise(function (ok) { var r, over = false, end = function (v) { if (!over) { over = true; ok(v); } }; try { r = indexedDB.open('maquette-app', 1); } catch (e) { return end(null); } if (!r) return end(null); r.onupgradeneeded = function () { r.result.createObjectStore('bits'); r.result.createObjectStore('sets'); }; r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); DB = null; }; end(r.result); }; r.onerror = r.onblocked = function () { end(null); }; setTimeout(function () { end(null); }, 2000); }); }
  function tx(store, mode, f) { return new Promise(function (ok) { if (!DB) return ok(null); try { var t = DB.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = function () { ok(r ? r.result : true); }; t.onerror = t.onabort = function () { ok(null); }; } catch (e) { ok(null); } }); }
  // a piece is a name made from what is in it, and a length; a pack is several pieces that are opened together
  // the furniture of the newer styles is only fetched early for a house that is furnished with it
  var newer = /"style":"(?!quiet"|court"|grove"|cast"|kiln"|noir")/.test(get('maquette.home.v1') || '');
  var packs = function (set, k) { return set.packs.filter(function (p) { var w = p.k === 'sets' && newer ? 1 : p.when; return k === 1 ? w === 1 || w === 3 && !hand : k === 2 ? (w === 2 || w === 3 && hand) && !p.late : k === 4 ? !!p.late : true; }); }, bits = function (L) { return [].concat.apply([], L.map(function (p) { return p.bits; })); }, has = function (L) { return bits(L).every(function (b) { return keys[b[0]]; }); };

  // ---------- fetching ----------
  var queue = [], live = [], naps = [], most = 6, last = now(), sum = 0, total = 1, lost = null;
  function fetchBit(b) { if (held[b[0]]) return held[b[0]]; return held[b[0]] = new Promise(function (ok, no) { queue.push({ n: b[0], z: b[1], got: [], have: 0, tries: 0, ok: ok, no: no }); pump(); }); }
  function pump() { while (live.length < most && queue.length) load(queue.shift()); }
  function add(j, a) { if (!a.length) return; j.got.push(a); j.have += a.length; j.began = true; if (j.counts) { sum += a.length; goal = Math.max(goal, .04 + .94 * Math.min(1, sum / total)); } last = j.at = now(); }
  function load(j) {
    var ctl = self.AbortController ? new AbortController() : null, o = { credentials: j.tries % 2 ? 'omit' : 'same-origin' }, over = false; if (ctl) o.signal = ctl.signal; if (j.tries) o.cache = 'no-store'; if (j.have) o.headers = { Range: 'bytes=' + j.have + '-' };
    j.at = now(); j.began = false; j.cut = function () { if (over) return; if (ctl) ctl.abort(); fail(new Error('stalled')); }; live.push(j);
    var end = function () { over = true; live.splice(live.indexOf(j), 1); };
    // the next attempt asks over another connection, at first almost at once, then less and less often
    var fail = function (e) { if (over) return; end(); j.tries++; if (e && e.gone) { j.no(e); pump(); return; } if (j.tries > 2) most = 3; var nap = { go: function () { if (nap.done) return; nap.done = true; naps.splice(naps.indexOf(nap), 1); queue.unshift(j); pump(); } }; naps.push(nap); setTimeout(nap.go, Math.min(6000, 250 * Math.pow(1.9, j.tries))); pump(); };
    fetch('packs/' + j.n, o).then(function (r) {
      if (over) return; if (r.status === 404 || r.status === 410) { var e = new Error('gone'); e.gone = true; throw e; } if (r.status === 416 || j.have && r.status !== 206) { if (j.counts) sum -= j.have; j.got = []; j.have = 0; } if (!r.ok) throw new Error(r.status);
      if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function (b) { if (!over) add(j, new Uint8Array(b)); }); var rd = r.body.getReader(); return (function step() { return rd.read().then(function (q) { if (over || q.done) return; add(j, q.value); return step(); }); })();
    }).then(function () { if (over) return; if (j.have > j.z) { if (j.counts) sum -= j.have; j.got = []; j.have = 0; } if (j.have !== j.z) throw new Error('short'); end(); var a = new Uint8Array(j.z), i = 0; j.got.forEach(function (g) { a.set(g, i); i += g.length; }); j.got = null; most = Math.min(6, most + 1); saves.push(tx('bits', 'readwrite', function (s) { return s.put(a.buffer, j.n); }).then(function (r) { if (r) keys[j.n] = 1; })); j.ok(a); pump(); }).catch(fail);
  }
  // A piece that had begun and stops while others still flow is stuck. One that has not begun may only be waiting for its turn
  setInterval(function () { var t = now(), flows = t - last < 1500; live.slice().forEach(function (j) { if (t - j.at > (j.began ? flows ? 3000 : 4500 : flows ? 12000 : 7000 + Math.min(j.tries, 4) * 2000)) j.cut(); }); }, 600);
  var wake = function () { naps.slice().forEach(function (n) { n.go(); }); }; addEventListener('online', wake); doc.addEventListener('visibilitychange', function () { if (!doc.hidden) wake(); });
  function piece(b) { if (held[b[0]]) return held[b[0]]; if (!keys[b[0]]) return fetchBit(b); return tx('bits', 'readonly', function (s) { return s.get(b[0]); }).then(function (r) { if (r && r.byteLength === b[1]) return new Uint8Array(r); delete keys[b[0]]; return fetchBit(b); }); }
  // counts towards the drawing: everything that has to be there before the first picture
  function count(L) { total = 0; sum = 0; bits(L).forEach(function (b) { total += b[1]; if (keys[b[0]]) sum += b[1]; }); goal = Math.max(goal, .04 + .94 * sum / Math.max(1, total)); }
  var mark = function () { queue.concat(live).forEach(function (j) { j.counts = true; }); };

  // ---------- opening a pack ----------
  /*LZMA*/
  function files(p) { return Promise.all(p.bits.map(piece)).then(function (L) { var n = 0, i = 0, a; L.forEach(function (q) { n += q.length; }); a = new Uint8Array(n); L.forEach(function (q) { a.set(q, i); i += q.length; }); var out, x = 1, y = 0; try { out = unlzma(a, p.size); } catch (e) { out = new Uint8Array(1); } for (i = 0; i < out.length;) { var e = Math.min(i + 3800, out.length); for (; i < e; i++) { x += out[i]; y += x; } x %= 65521; y %= 65521; } if ((y * 65536 + x) !== p.sum) { var bad = new Error('damaged'); bad.pack = p; throw bad; } var z = out.indexOf(10), T = new TextDecoder(), head = JSON.parse(T.decode(out.subarray(0, z))), o = z + 1; return head.map(function (h) { var t = T.decode(out.subarray(o, o + h[1])); o += h[1]; return [h[0], t]; }); }); }
  // a pack that arrived damaged is thrown away and fetched once more
  function safe(p) { return files(p).catch(function (e) { if (!e.pack || p.again) throw e; p.again = true; p.bits.forEach(function (b) { delete keys[b[0]]; delete held[b[0]]; }); return tx('bits', 'readwrite', function (s) { p.bits.forEach(function (b) { s.delete(b[0]); }); }).then(function () { return files(p); }); }); }
  var fault = null, placed = false; addEventListener('error', function (e) { if (!fault) fault = e.message || 'error'; });
  function put(L) { fault = null; placed = true; L.forEach(function (f) { if (fault) return; var js = /\.js$/.test(f[0]), s = doc.createElement(js ? 'script' : 'style'); if (/\.html$/.test(f[0])) { var d = doc.createElement('div'); d.innerHTML = f[1]; while (d.firstChild) doc.body.insertBefore(d.firstChild, first); return; } s.setAttribute('data-file', f[0]); s.textContent = f[1] + (js ? '\n//# sourceURL=' + f[0] : ''); (js ? doc.body : doc.head).appendChild(s); }); if (fault) throw new Error(fault); }
  // the rest is put in place file by file, with a breath in between
  function slowly(L) { return L.reduce(function (chain, f) { return chain.then(function () { put([f]); return new Promise(function (ok) { setTimeout(ok, 0); }); }); }, Promise.resolve()); }

  // ---------- starting ----------
  var ran = null, laid = {}, lay = function (p, how) { return laid[p.k] = laid[p.k] || safe(p).then(how); };
  // a part that is needed now is put in place out of turn
  self.maquetteWant = function (k) { var p = ran && ran.packs.filter(function (q) { return q.k === k; })[0]; return p ? lay(p, put) : Promise.resolve(); };
  function run(set) {
    ran = set; var one = packs(set, 1), two = packs(set, 2), k = 0; self.maquetteVersion = set.v; count(one); var got = one.map(safe); got.forEach(function (q) { q.catch(function () { }); }); mark();
    return got.reduce(function (chain, g) { return chain.then(function () { return g; }).then(put); }, Promise.resolve()).then(function () {
      whole = true; lazy(true); var begun = Begin.go(), L = Promise.all(bits(two).map(piece)); L.catch(function () { });
      // the rest of the app is put in place when the first picture has come to rest, or at once if it is needed
      return L.then(function () { return begun ? Begin.rest() : null; }).then(function () { return two.reduce(function (chain, p) { return chain.then(function () { return lay(p, begun ? slowly : put); }); }, Promise.resolve()); });
    // what is only needed once somebody brings a picture of a drawing comes last
    }).then(function () { setTimeout(cover, 2500); return packs(set, 4).reduce(function (chain, p) { return chain.then(function () { return lay(p, put); }); }, Promise.resolve()); }).then(function () { keep(set); });
  }
  // the set is complete: note that, and let go of what only older ones needed
  function keep(set) { return Promise.all(saves.splice(0)).then(function () { return has(set.packs) && tx('sets', 'readwrite', function (s) { return s.put(set, set.n); }); }).then(function (ok) { if (!ok) return false; return Promise.all([tx('sets', 'readonly', function (s) { return s.getAll(); }), tx('bits', 'readonly', function (s) { return s.getAllKeys(); })]).then(function (r) { var L = (r[0] || []).sort(function (a, b) { return b.n - a.n; }), use = {}; L.slice(0, 1).concat(ran ? [ran] : []).forEach(function (q) { bits(q.packs).forEach(function (b) { use[b[0]] = 1; }); }); tx('sets', 'readwrite', function (s) { L.slice(1).forEach(function (q) { s.delete(q.n); }); }); tx('bits', 'readwrite', function (s) { (r[1] || []).forEach(function (k) { if (!use[k]) s.delete(k); }); }); return true; }); }); }
  // is there a newer version? It is fetched quietly and used from the next opening on, or as soon as the person says so
  var newest = function () { return fetch('version.json?' + now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  function update(set) { if (!set || set.n <= ran.n) return; Promise.all(bits(set.packs).filter(function (b) { return !keys[b[0]]; }).map(fetchBit)).then(function () { return keep(set); }).then(function (ok) { if (ok) news(); }).catch(function () { }); }
  function news(what) { var b = doc.createElement('div'); b.className = 'news'; b.setAttribute('role', 'status'); b.innerHTML = '<span></span><button type="button"></button><button type="button" class="x"></button>'; b.firstChild.textContent = what || say('A new version of Maquette is ready.', 'Maquette 有新版本了。'); b.children[1].textContent = what ? say('Reload', '重新打开') : say('Reload', '更新'); b.children[2].textContent = '×'; b.children[2].setAttribute('aria-label', say('Later', '以后再说')); b.children[1].onclick = function () { location.reload(); }; b.children[2].onclick = function () { b.parentNode.removeChild(b); }; doc.body.appendChild(b); }

  var OLD = ['This browser is too old for Maquette. Open the link in an up-to-date Safari, Chrome or Edge.', '这个浏览器版本太旧，打不开 Maquette。请用新版的 Safari、Chrome 或 Edge 打开。']; if (!self.Promise || !self.fetch || !self.TextDecoder || !self.WebGL2RenderingContext) { stop(OLD[0], OLD[1]); return; }
  try { var use = JSON.parse(sessionStorage.getItem('maquette.use')); sessionStorage.removeItem('maquette.use'); if (use && use.n > SET.n) SET = use; } catch (e) { }
  openDB().then(function (db) { DB = db; return Promise.all([tx('bits', 'readonly', function (s) { return s.getAllKeys(); }), tx('sets', 'readonly', function (s) { return s.getAll(); })]); }).then(function (r) {
    (r[0] || []).forEach(function (k) { keys[k] = 1; }); var old = (r[1] || []).filter(function (s) { return has(s.packs); }).sort(function (a, b) { return b.n - a.n; })[0]; fresh = !old; last = now();
    if (old && old.n >= SET.n || has(SET.packs)) return go(old && old.n >= SET.n ? old : SET, true);
    if (!old) return go(SET);
    // Something is kept, but the page is newer: the new version has three seconds to arrive, then the kept one opens
    var L = bits(packs(SET, 1)).filter(function (b) { return !keys[b[0]]; }), late = false; count(packs(SET, 1)); var all = Promise.all(L.map(fetchBit)).then(function () { return true; }, function () { return false; }); mark(); return Promise.race([all, new Promise(function (ok) { setTimeout(ok, 3000); })]).then(function (ok) { return go(ok ? SET : old, !ok); });
  });
  // `check`: this version was on the device already, so there may be a newer one
  function go(set, check) {
    return run(set).then(function () { if (set.n < SET.n) update(SET); else if (check) setTimeout(function () { newest().then(update).catch(function () { }); }, 1500); lazy(); }).catch(function (e) {
      if (self.console) console.error(e); if (self.maquetteUp && placed && ran === set && whole) { news(say('Part of Maquette did not start.', 'Maquette 有一部分没有启动。')); return; }
      // This page is older than what is on the server, or its version does not start here: the newest one is used instead, once
      var end = function () { /unexpected|syntax|parse/i.test(e.message) ? stop(OLD[0], OLD[1]) : stop('Maquette could not start on this device.', '这台设备没能启动 Maquette。', clean); }; if (lost) return end(); lost = e;
      newest().then(function (s) { if (s.n <= set.n) throw e; if (!placed) { goal = at = 0; return go(s); } leaving = true; sessionStorage.setItem('maquette.use', JSON.stringify(s)); location.reload(); }).catch(end);
    });
  }
  function clean() { try { DB && DB.close(); indexedDB.deleteDatabase('maquette-app'); } catch (e) { } setTimeout(function () { location.reload(); }, 200); }
  // The installed copy works without a connection, from the first picture on. What is seldom needed is fetched for it once everything else is there
  function lazy(early) { if (self.top !== self || location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1' || !navigator.serviceWorker) return; navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) { if (!early) setTimeout(function () { r.active && r.active.postMessage('shelf'); }, 4000); }).catch(function () { }); }
})();
