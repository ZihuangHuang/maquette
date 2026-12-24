/* views.js: every name of a room leads to a view of that room. Nobody arrives in a wall, inside a sofa or behind an open door, and what the
   place is about is in the middle of the picture. node tests/views.js [folder of the app], with MORE=a.json,b.json for plans of one's own */
const path = require('path'), root = path.resolve(process.argv[2] || path.join(__dirname, '..')), lib = process.env.LIB || './lib.js';
module.exports = async (c, say = console.log, more = []) => {
  const { Walk, House } = c, deg = Math.PI / 180, bad = []; let views = 0, starred = 0, far = 0;
  for (const h of [...c.Homes, ...more]) for (const style of h.styles || ['quiet', 'cream']) {
    const H = await c.raise(h.D, style), G = Walk.survey(H);
    for (const r of H.rooms) { if (r.storey < 0 || r.m2 < 1.6 || r.kinds.includes('lift') || r.yard && r.storey) continue;
      for (const w of [null, ...Walk.places(r)]) for (const [name, fov] of [['upright', 45 * deg], ['sideways', 96 * deg]]) {
        const v = Walk.view(H, G, r, w, fov), who = `${h.id} floor ${r.storey + 1} ${w ? w.t || w.k || 'room' : 'room'} (${r.m2.toFixed(1)} m2) ${name}`; views++; if (!v) { bad.push(who + ': no view'); continue; }
        const g = G[r.storey], at = [v.x, v.y], free = g.c[Walk.cell(g, at)], door = Walk.gates(H, r).some(e => Math.hypot(e.m[0] - v.x, e.m[1] - v.y) < .35); if (free < .24 && !door) bad.push(`${who}: stands ${free.toFixed(2)} m from the nearest thing`); if (!House.within(at, r.p) && !door) bad.push(who + ': stands outside the room');
        const q = w && Walk.star(H, r, w); if (!q) continue; starred++; const d = Math.hypot(q.x - v.x, q.y - v.y), to = Math.atan2(q.x - v.x, q.y - v.y), e = Math.abs(Math.atan2(Math.sin(to - v.a), Math.cos(to - v.a)));
        if (!v.star) { far++; if (r.m2 > 12) bad.push(who + `: the ${q.k} is not what the view is about`); continue; } if (e > fov * .43) bad.push(`${who}: the ${q.k} is out of the picture`); if (v.give < 2 && Walk.ajar(Walk.wings(H, r.storey), at).some(l => Walk.crosses(at, [q.x, q.y], l[0], l[1]))) bad.push(`${who}: an open door hides the ${q.k}`); if (d < .9) bad.push(`${who}: ${d.toFixed(2)} m from the ${q.k}`);
      } }
  }
  say(`${views} views, ${starred} of them of one piece, ${far} rooms too tight for that`); return bad;
};
if (require.main === module) (async () => { const c = require(lib)(root), more = (process.env.MORE || '').split(',').filter(Boolean).map(f => ({ id: path.basename(f, '.json'), D: JSON.parse(require('fs').readFileSync(f)), styles: ['quiet'] })), bad = await module.exports(c, console.log, more); bad.forEach(b => console.log('  ' + b)); console.log(bad.length ? bad.length + ' faults' : 'all good'); process.exit(bad.length ? 1 : 0); })();
