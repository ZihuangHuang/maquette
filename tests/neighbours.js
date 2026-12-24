/* neighbours.js: a change never jumps to a neighbour of the same kind. node tests/neighbours.js [folder of the app]
   Somebody takes one picture, curtain or blind away and then corrects the plan: only that one may be missing afterwards */
const path = require('path'), root = path.resolve(process.argv[2] || path.join(__dirname, '..')), c = require('./lib.js')(root), plans = require('./plans.js')(c), E = c.Edit.plan, cp = v => JSON.parse(JSON.stringify(v));
let good = 0, bad = 0; const check = (name, ok, more) => { ok ? good++ : bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '   ' + more)); };
const at = p => p.item ? [p.item.x, p.item.y] : [p.x, p.z], spot = p => p.kind + ' ' + at(p).map(v => v.toFixed(2)).join(','), raise = (D, parts = {}) => c.raise(D, 'quiet', { parts, faces: {} }, .35, false);
const seen = (H, k, kinds) => H.parts.filter(p => p.storey === k && kinds.includes(p.kind) && (p.item || p.x !== undefined)).map(spot).sort();
async function only(name, D, D2, k, kinds, L) { // what stands there without any change, less the one taken away
  const plain = seen(await raise(D2), k, kinds);
  for (const p of L) { const now = seen(await raise(D2, { [p.key]: { none: 1 } }), k, kinds), was = spot(p), want = plain.filter(s => s !== was); check(`${name}: ${was}`, JSON.stringify(now) === JSON.stringify(want), `missing ${plain.filter(s => !now.includes(s)).join(' and ') || 'nothing'}`); }
}
(async () => {
  const D = cp(c.Homes[0].D); c.Ids.give(D); const H = await raise(D), pics = H.parts.filter(p => p.kind === 'pic' && p.storey === 1 && Math.abs(at(p)[0] - 15.1) < .15 && at(p)[1] > 7.9 && at(p)[1] < 10).sort((a, b) => at(a)[1] - at(b)[1]);
  check('the hall upstairs has its row of pictures', pics.length >= 3, pics.length + ' found');
  const cut = cp(D); E.raze(cut.floors[1], E.wallAt(cut.floors[1], [14.4, 12.1], .3)); c.Ids.give(cut); await only('a wall is taken away, picture', D, cut, 1, ['pic'], pics);
  const more = cp(D); E.build(more.floors[1], E.snap(more.floors[1], [7.881, 8.388], [18.781, 8.388])); c.Ids.give(more); await only('a wall is drawn, picture', D, more, 1, ['pic'], pics);
  for (const [name, D0] of [['house', D], ['flat', plans.flat()]]) { const B = cp(D0); c.Ids.give(B); const G = await raise(B), cloth = ['curtain', 'blind'], L = G.parts.filter(p => p.item && cloth.includes(p.kind)), two = L.filter(p => L.some(q => q !== p && q.kind === p.kind && q.storey === p.storey && q.room === p.room)); let n = 0;
    for (const p of two) { const S = cp(B), f = S.floors[p.storey], o = E.openAt(f, at(p), .5); if (!o || o.of !== 'wins' || n >= 3) continue; n++; E.shut(f, o); c.Ids.give(S); await only(`${name}, its window is closed`, B, S, p.storey, cloth, [p]); }
    check(`${name}: windows to try`, n > 0, 'none'); }
  console.log(`\n${good} right, ${bad} wrong`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
