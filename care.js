/* care.js: how gently this device has to be treated. A phone shuts its 3D graphics down when a page asks too much of them. This
   remembers how far a device could go, so that the next start is a step gentler, and says what to do when nothing helps. */
const Care = (() => {
  const KEY = 'maquette.care', REV = 22, DAY = 864e5, tr = (t, o) => Words.t(t, o);
  const hand = () => Math.min(screen.width, screen.height) < 820 || matchMedia('(pointer: coarse)').matches, wechat = () => /MicroMessenger/i.test(navigator.userAgent);
  // 0: everything. 1: every phone: the light is worked out by the processor, not by the graphics chip. 2: a smaller picture with
  // fewer details. 3: the least a house can be shown with.
  let rec = null; try { const q = JSON.parse(localStorage.getItem(KEY)); if (q?.rev === REV && Date.now() - q.at < 30 * DAY) rec = q; } catch { }
  const level = () => Math.min(3, Math.max(hand() ? 1 : 0, rec?.n || 0));
  // `what` was going on when it stopped. A phone that only took the graphics back while the page was out of sight has no complaint
  function cut(what) { const l = level(), n = what === 'back' ? rec?.n || 0 : Math.min(3, l + 1); rec = { rev: REV, at: Date.now(), n, log: [...(rec?.log || []), what + l].slice(-6) }; try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch { } }
  // a line that says what happened on a device nobody else can look at
  const code = () => { const u = navigator.userAgent, w = u.match(/MicroMessenger\/([\d.]+)/), o = u.match(/(?:iPhone|CPU) OS ([\d_]+)/) || u.match(/Android ([\d.]+)/) || u.match(/Mac OS X ([\d_]+)/), b = u.match(/(?:Version|Chrome|CriOS)\/(\d+)/); return [REV, level(), ...(rec?.log || []), o && (/iPhone|iPad/.test(u) ? 'iOS ' : /Android/.test(u) ? 'Android ' : 'Mac ') + o[1].replace(/_/g, '.'), w ? 'WeChat ' + w[1] : b && b[0].replace('/', ' '), Math.round(screen.width) + 'x' + Math.round(screen.height) + '@' + devicePixelRatio].filter(v => v != null && v !== '').join(', '); };
  // what is said when the graphics do not come back
  function notice() { const { el } = Viewer, say = wechat() ? ['Close WeChat completely: swipe up from the bottom of the screen, pause, then flick WeChat away.', 'Open the link to Maquette again.', 'If it happens again, press ··· at the top right and open the page in your browser.'] : ['Close this browser completely, then open Maquette again.', 'If it happens again, restart the device.'];
    return el('div', { class: 'h-gone', role: 'alert' }, el('h2', { text: tr('This device has switched its 3D graphics off') }), el('ol', {}, say.map(t => el('li', { text: tr(t) }))), el('button', { type: 'button', class: 'h-again', text: tr('Try again'), onclick: () => location.reload() }), el('small', { text: tr('If you ask for help, send this line: {code}', { code: code() }) })); }
  // A tour, a film or a long piece of reading gives nobody a reason to touch the screen, so the phone would go dark in the middle.
  const why = new Set(); let lamp = null, asking = false;
  async function stay(k, on) { if (k) on ? why.add(k) : why.delete(k); if (asking || !navigator.wakeLock) return; asking = true; try { if (why.size && !document.hidden && (!lamp || lamp.released)) lamp = await navigator.wakeLock.request('screen'); if (!why.size && lamp) { const l = lamp; lamp = null; await l.release(); } } catch { lamp = null; } asking = false; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && why.size) stay(); });
  // Saves a file. An iPhone opens whatever it can show, a PDF or a page, in place of the app instead of saving it. There the file goes out as plain data; its name says what it is
  const apple = () => { const u = navigator.userAgent; return /iP(hone|ad|od)/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1; };
  // the installed app on an iPhone and WeChat's browser cannot download: there a file is kept from the sheet that sends it
  const sheet = () => apple() && !!navigator.standalone || wechat();
  function save(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(apple() ? new Blob([blob], { type: 'application/octet-stream' }) : blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e5); } // a phone asks first, and people take their time
  return { rev: REV, hand, stay, apple, save, sheet, wechat, cut, code, notice, get level() { return level(); }, get log() { return rec?.log || []; } };
})();
