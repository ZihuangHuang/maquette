/* plans.js: opens files, and PDFs in particular. It says plainly why a file cannot be read, draws any page,
   finds the plan on a sheet with a title block, and reads the scale and the name written on the drawing. */
const Plans = (() => {
  const READER = 'vendor/pdf-4.7.76.js', LETTERS = 'vendor/pdf-letters-4.7.76.js', brought = {};
  const fault = (why, e) => Object.assign(new Error(why), { why, cause: e });
  // Large parts are fetched only when needed. In the single-file version they are already in the page, asleep.
  const bring = f => brought[f] ||= new Promise((ok, no) => { const s = document.createElement('script'), here = document.querySelector(`[data-file="${f}"]`); if (here) { s.textContent = here.textContent; document.head.append(s); ok(); return; } s.src = f; s.onload = ok; s.onerror = () => { delete brought[f]; s.remove(); no(fault('reader')); }; document.head.append(s); });
  class Letters { async fetch({ name }) { await bring(LETTERS); const t = self.pdfLetters[name]; if (!t) throw new Error('No table for ' + name); return { cMapData: Uint8Array.from(atob(t), c => c.charCodeAt(0)), compressionType: 1 }; } }

  // The system may let a person pick a file and still keep the browser from reading it. WeChat's own folder on a Mac is like that.
  // Each of these reads by a different road, so one may get through where another is refused.
  const ROADS = [f => f.arrayBuffer(), f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsArrayBuffer(f); }), f => new Response(f.stream()).arrayBuffer(), async f => { const u = URL.createObjectURL(f); try { return await (await fetch(u)).arrayBuffer(); } finally { URL.revokeObjectURL(u); } }];
  async function bytes(file) {
    let b = null, last; for (const rest of [0, 350, 900]) { if (rest) await new Promise(r => setTimeout(r, rest)); for (const go of ROADS) { try { b = await go(file); } catch (e) { last ||= e; } if (b) break; } if (b) break; }
    if (!b) throw fault('blocked', last); if (!b.byteLength) throw fault('damaged'); return b;
  }

  // Drawing programs often store lettering one character at a time, some as look-alike symbols. Put each line back together.
  function joined(items) {
    const out = []; let last = null;
    for (const i of items) {
      if (!i.str) continue; const [a, b, , , x, y] = i.transform, h = i.height || Math.hypot(a, b), s = i.str.normalize('NFKC'), flat = Math.abs(b) < Math.abs(a) * .1;
      if (last && !s.trim()) { if (x - last.end < last.h) last.s += ' '; continue; }
      if (last && flat && last.flat && Math.abs(y - last.y) < last.h * .3 && Math.abs(h - last.h) < last.h * .35 && x - last.end > -last.h * .3 && x - last.end < last.h * .9) { last.s += s; last.end = x + i.width; continue; }
      if (s.trim()) out.push(last = { s, h, y, flat, end: x + i.width });
    }
    return out;
  }

  async function open(file) {
    const data = await bytes(file); await bring(READER); let doc;
    try { doc = await self.pdfjsLib.getDocument({ data: new Uint8Array(data), CMapReaderFactory: Letters, useWorkerFetch: false, isEvalSupported: false, verbosity: 0 }).promise; } catch (e) { throw fault(e.name === 'PasswordException' ? 'locked' : 'damaged', e); }
    const texts = {}, text = n => texts[n] ||= doc.getPage(n).then(p => p.getTextContent()).then(t => joined(t.items)).catch(() => []);
    return {
      name: file.name, count: doc.numPages,
      // box is the part to draw, as fractions of the page
      // bare leaves the lettering off, so that a plan can be read without words lying over the furniture
      async draw(n, long, box = [0, 0, 1, 1], bare = false) {
        try {
          const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), w = box[2] * v.width, h = box[3] * v.height, k = long / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k));
          const x = c.getContext('2d', { willReadFrequently: true }); if (bare) x.fillText = x.strokeText = () => {};
          // Drawn as for print, because drawing for the screen stops while the page is in the background.
          await p.render({ canvasContext: x, viewport: p.getViewport({ scale: k, offsetX: -box[0] * v.width * k, offsetY: -box[1] * v.height * k }), intent: 'print', background: '#fff' }).promise; return c;
        } catch (e) { throw fault('page', e); }
      },
      // every line on the page exactly as drawn, in metres at a scale of 1:by, with its layer
      lines: (n, by) => Cad.lines(doc, n, by, self.pdfjsLib.OPS),
      // The name written under the drawing, such as 一层平面图 or Ground floor plan
      async title(n) { const t = (await text(n)).map(i => ({ s: i.s.trim().replace(/\s*1\s*[:∶]\s*\d+\s*$/, ''), h: i.h })).filter(i => i.s.length < 32 && /[平立剖]面图?$|平面布置图|[^\s]图$|\b(plan|elevation|section)s?\b/i.test(i.s)).sort((a, b) => b.h - a.h)[0]; return t ? t.s : ''; },
      // How wide the page is in reality, from the scale written most often on it
      async scale(n) {
        const seen = new Map(); for (const i of await text(n)) for (const m of i.s.matchAll(/(?:^|[^\d.])1\s*[:：∶]\s*(\d{2,4})(?![\d.])/g)) if (+m[1] >= 20 && +m[1] <= 1000) seen.set(+m[1], (seen.get(+m[1]) || 0) + 1);
        if (!seen.size) return null; const by = [...seen].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0], p = await doc.getPage(n), v = p.getViewport({ scale: 1 }); return { by, metres: v.width * (p.userUnit || 1) / 72 * .0254 * by };
      },
      close() { doc.destroy().catch(() => {}); },
    };
  }

  // Where the plan sits on its sheet: the largest group of walls, without the frame and the title block. Null when the sheet is best left whole.
  function find(img, metres = 40) {
    const { width: w, height: h } = img, solid = Trace.plan(img, { metres }), two = solid.rooms.length < 2 && Trace.plan(img, { metres, hollow: true }), m = (two && two.rooms.length > solid.rooms.length ? two : solid).wallMask, p = Trace.pieces(m, w, h), box = p.list.map(() => [w, h, -1, -1]);
    for (let i = 0; i < w * h; i++) if (m[i]) { const b = box[p.id[i]], x = i % w, y = (i / w) | 0; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
    let parts = box.map((b, k) => ({ b, area: b[2] < 0 ? 0 : p.list[k].area })).filter(o => o.area).filter(({ b, area }) => { const W = b[2] - b[0] + 1, H = b[3] - b[1] + 1; return !(W > w * .5 && H > h * .5 && area < W * H * .035) && !(Math.max(W, H) > Math.max(w, h) * .6 && Math.min(W, H) < 8); });
    const groups = [], near = Math.max(w, h) * .045, meet = (a, b) => a[0] - near <= b[2] && b[0] - near <= a[2] && a[1] - near <= b[3] && b[1] - near <= a[3];
    while (parts.length) { const g = parts.pop(); let more = true; while (more) { more = false; parts = parts.filter(o => { if (!meet(g.b, o.b)) return true; g.b = [Math.min(g.b[0], o.b[0]), Math.min(g.b[1], o.b[1]), Math.max(g.b[2], o.b[2]), Math.max(g.b[3], o.b[3])]; g.area += o.area; more = true; return false; }); } groups.push(g); }
    groups.sort((a, b) => b.area - a.area); const g = groups[0]; if (!g || groups[1] && groups[1].area > g.area * .45) return null;
    const pad = Math.max(g.b[2] - g.b[0], g.b[3] - g.b[1]) * .07, x0 = Math.max(0, g.b[0] - pad), y0 = Math.max(0, g.b[1] - pad), W = Math.min(w, g.b[2] + pad) - x0, H = Math.min(h, g.b[3] + pad) - y0;
    return W > w * .86 && H > h * .8 || W < w * .1 || H < h * .1 ? null : [x0 / w, y0 / h, W / w, H / h];
  }
  const dark = ({ data }) => { let n = 0, d = 0; for (let i = 0; i < data.length; i += 68) { n++; if (data[i] + data[i + 1] + data[i + 2] < 240) d++; } return d > n * .6; };
  const turn = c => { const x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.restore(); return c; };
  return { bytes, open, find, dark, turn, bring };
})();
