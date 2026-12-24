/* film.js: writes a film picture by picture. Each one is drawn in full before it is taken, so the film runs smoothly however fast the
   device is, starts with the house itself, and is as small as it was asked to be. The file is a plain MP4 that opens anywhere. Where a
   browser cannot do this, the screen is recorded instead (home.js). */
const Film = (() => {
  const within = (p, ms) => Promise.race([Promise.resolve(p), new Promise(r => setTimeout(r, ms, null))]), rest = ms => new Promise(r => setTimeout(r, ms));
  // High, main and baseline: the first one that really hands pictures over. Some browsers accept a kind, take a few pictures and then never
  // answer. That only shows with real pictures that move, so the trial is made with the house itself.
  const KINDS = ['avc1.640028', 'avc1.4d0028', 'avc1.420028']; let kind = null;
  const setup = (codec, w, h, fps, rate) => ({ codec, width: w, height: h, bitrate: rate, framerate: fps, bitrateMode: 'variable', latencyMode: 'quality', avc: { format: 'avc' } });
  async function works(q, look) {
    const s = await within(VideoEncoder.isConfigSupported(q), 1500); if (!s?.supported) return false; let got = 0, bad = false; const c = document.createElement('canvas'), x = c.getContext('2d'), N = 10, E = new VideoEncoder({ output: () => { got++; }, error: () => { bad = true; } }); c.width = q.width; c.height = q.height;
    try { E.configure(q); for (let i = 0; i < N; i++) { x.drawImage(look, -i * 6, -i * 3, q.width, q.height); const f = new VideoFrame(c, { timestamp: i * 33333, duration: 33333 }); E.encode(f, { keyFrame: !i }); f.close(); } await within(E.flush(), 1500); } catch { bad = true; } try { E.close(); } catch {} c.width = c.height = 1; return got === N && !bad;
  }
  async function open(w, h, look, fps = 30, rate = 8e6) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null; if (kind === null) { kind = ''; for (const k of KINDS) if (await works(setup(k, w, h, fps, rate), look).catch(() => false)) { kind = k; break; } } if (!kind) return null;
    const L = [], step = 1e6 / fps; let n = 0, head = null, bad = null;
    const E = new VideoEncoder({ output: (c, m) => { const a = new Uint8Array(c.byteLength); c.copyTo(a); L.push({ a, key: c.type === 'key', t: c.timestamp }); const d = m?.decoderConfig; if (d?.description && !head) { const q = d.description; head = { avcC: new Uint8Array((ArrayBuffer.isView(q) ? q.buffer : q).slice(q.byteOffset || 0, (q.byteOffset || 0) + q.byteLength)), color: d.colorSpace }; } }, error: e => { bad = e; } });
    E.configure(setup(kind, w, h, fps, rate));
    return {
      // to be called right after the picture was drawn
      async add(canvas) { if (bad) throw bad; const f = new VideoFrame(canvas, { timestamp: Math.round(n * step), duration: Math.round(step), alpha: 'discard' }); try { E.encode(f, { keyFrame: n % (fps * 2) === 0 }); } finally { f.close(); } n++; const t0 = performance.now(); while (E.encodeQueueSize > 3 && !bad) { if (performance.now() - t0 > 9000) throw new Error('the encoder stands still'); await rest(2); } if (bad) throw bad; },
      async end() { const ok = await within(E.flush().then(() => true), 20000); try { E.close(); } catch {} if (!ok || bad || !head || !L.length) throw bad || new Error('film'); return mp4(L, head, w, h, fps); },
      stop() { try { E.close(); } catch {} },
    };
  }

  // ---------- the file ----------
  const u16 = v => [v >> 8 & 255, v & 255], u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], str = s => [...s].map(c => c.charCodeAt(0)), zero = n => new Array(n).fill(0);
  const join = L => { let n = 0; for (const a of L) n += a.length; const o = new Uint8Array(n); n = 0; for (const a of L) { o.set(a, n); n += a.length; } return o; }, box = (name, ...L) => { const b = join(L); return join([u32(b.length + 8), str(name), b]); }, full = (name, v, flags, ...L) => box(name, [v, 0, 0, flags], ...L);
  const EYE = [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824].flatMap(u32), PRIM = { bt709: 1, bt470bg: 5, smpte170m: 6 }, CURVE = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 };
  function mp4(L, head, w, h, fps) {
    const each = 1000, scale = fps * each, all = L.length * each, day = u32(Math.floor(Date.now() / 1000) + 2082844800), run = fps, c = head.color, tint = c && PRIM[c.primaries] && PRIM[c.matrix] ? box('colr', str('nclx'), u16(PRIM[c.primaries]), u16(CURVE[c.transfer] || 1), u16(PRIM[c.matrix]), [c.fullRange ? 128 : 0]) : [];
    // pictures come in the order they are read; where they are shown in another order, the difference is noted
    const off = L.map((q, i) => Math.round(q.t * scale / 1e6) - i * each), late = Math.max(0, -Math.min(...off)), mixed = off.some(v => v !== off[0]);
    const moov = at => {
      const spots = []; let p = at; L.forEach((q, i) => { if (i % run === 0) spots.push(p); p += q.a.length; }); const tail = L.length % run, keys = L.flatMap((q, i) => q.key ? [i + 1] : []), runs = tail && spots.length > 1 ? [[1, run], [spots.length, tail]] : [[1, tail || run]];
      const look = box('avc1', zero(6), u16(1), zero(16), u16(w), u16(h), u32(4718592), u32(4718592), zero(4), u16(1), zero(32), u16(24), [255, 255], box('avcC', head.avcC), tint);
      const stbl = box('stbl', full('stsd', 0, 0, u32(1), look), full('stts', 0, 0, u32(1), u32(L.length), u32(each)), full('stss', 0, 0, u32(keys.length), ...keys.map(u32)), mixed ? full('ctts', 0, 0, u32(L.length), ...off.flatMap(v => [u32(1), u32(v + late)])) : [], full('stsc', 0, 0, u32(runs.length), ...runs.flatMap(r => [u32(r[0]), u32(r[1]), u32(1)])), full('stsz', 0, 0, u32(0), u32(L.length), ...L.map(q => u32(q.a.length))), full('stco', 0, 0, u32(spots.length), ...spots.map(u32)));
      const shift = mixed && late ? box('edts', full('elst', 0, 0, u32(1), u32(all), u32(late), u16(1), u16(0))) : [];
      return box('moov', full('mvhd', 0, 0, day, day, u32(scale), u32(all), u32(65536), u16(256), zero(10), EYE, zero(24), u32(2)), box('trak', full('tkhd', 0, 3, day, day, u32(1), zero(4), u32(all), zero(16), EYE, u32(w * 65536), u32(h * 65536)), shift, box('mdia', full('mdhd', 0, 0, day, day, u32(scale), u32(all), u16(21956), u16(0)), full('hdlr', 0, 0, zero(4), str('vide'), zero(12), str('Maquette'), [0]), box('minf', full('vmhd', 0, 1, zero(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl))));
    };
    const top = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), size = L.reduce((s, q) => s + q.a.length, 0), m = moov(top.length + moov(0).length + 8); return new Blob([top, m, new Uint8Array([...u32(size + 8), ...str('mdat')]), ...L.map(q => q.a)], { type: 'video/mp4' });
  }
  return { open, get kind() { return kind; } };
})();
