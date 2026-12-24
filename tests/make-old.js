/* make-old.js: writes tests/old/saved.json, a house as Maquette 20 kept it, with the choices named by coordinates.
   It was run once, with the files of version 20: node tests/make-old.js FOLDER. Do not run it with a newer version */
const fs = require('fs'), path = require('path');
(async () => {
  const c = require('./lib.js')(path.resolve(process.argv[2])), plans = require('./plans.js')(c), out = {};
  for (const [name, style] of [['flat', 'quiet'], ['twins', 'kiln']]) {
    const D = plans[name](), H = await c.raise(D, style), L = H.parts.filter(p => p.key && !p.key.endsWith('/chair')), mine = { parts: {}, faces: {} }, now = [], at = (k, i, n = 0) => L.filter(p => p.kind === k && (i === null ? !(p.room >= 0) : p.room === i))[n], tell = (p, what) => now.push({ kind: p.kind, storey: p.storey, room: p.room, x: p.x, y: p.z, up: p.item?.up, ...what });
    const form = (p, f, st) => { mine.parts[p.key] = { form: f, ...st }; tell(p, { form: f }); }, none = (p, st) => { mine.parts[p.key] = { none: 1, ...st }; tell(p, { none: 1 }); }, face = (p, s, f) => { mine.faces[s + '#' + p.key] = f; tell(p, { slot: s, face: f }); }, room = (i, s, f) => { mine.faces[s + '@' + c.Mine.roomKey(H.rooms[i])] = f; now.push({ kind: 'room', room: i, slot: s, face: f }); }, st = { st: style };
    if (name === 'flat') {
      form(at('sofa', 0), 'retro'); none(at('plant', 0)); face(at('coffee', 0), 'wood', 'w.walnut'); none(at('stand', 1, 1)); face(at('bed', 4), 'linen', 'c.sage'); form(at('sofa', null), 'grove'); form(at('pic', 1), 'arc', st); none(at('pic', 2, 1), st); form(at('pic', 0, 3), 'arc', st);
      const t = at('table', 0); mine.parts[t.key + '/chair'] = { form: 'paris' }; now.push({ kind: 'chair', room: 0, form: 'paris' }); room(1, 'wall', 'p.sage'); room(2, 'floor.main', 'f.walnut'); mine.faces.ext = 'e.white';
    } else { form(at('bed', 3), 'noir'); none(at('stand', 2, 0)); face(at('wardrobe', 4), 'front', 'l.navy'); room(3, 'wall', 'p.clay'); none(at('pic', 1), st); }
    const pics = L.filter(p => p.kind === 'pic'); for (const k in mine.parts) if (mine.parts[k].form === 'arc') mine.parts[k].form = c.Hang.WORKS.find(w => w.f === 0 && !pics.some(p => p.item.work === w.key)).key; for (const q of now) if (q.form === 'arc') q.form = Object.values(mine.parts).find(v => v.st && v.form).form;
    const R = c.raise(D, style, mine); await R; const other = { style: 'grove', mine: { parts: { [Object.keys(mine.parts)[0]]: { form: 'cast' } }, faces: {} } };
    out[name] = { now, state: { title: 'Test', style, hour: 10, D, mine, kept: [other], given: { style, mine: null } }, code: await c.Choice.code({ style, mine }, D) };
  }
  // the same house after its true width was entered: the plan as first read is kept beside it
  const D = structuredClone(out.flat.state.D), first = structuredClone(D); c.Edit.plan.scale(D, 1.25); out.wider = { state: { title: 'Wider', style: 'quiet', hour: 10, D, first, mine: null }, code: out.flat.code };
  fs.mkdirSync(path.join(__dirname, 'old'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'old/saved.json'), JSON.stringify(out)); console.log(JSON.stringify(out.flat.now, null, 0), '\n', JSON.stringify(out.twins.state.mine), out.flat.code.length);
  process.exit(0);
})();
