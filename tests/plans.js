/* plans.js: made-up plans for the tests, put together with the editor's own tools */
module.exports = c => {
  const E = c.Edit.plan, box = (a, b, d, e) => [[a, b], [d, b], [d, e], [a, e]];
  // one floor: its outline, then walls drawn across it, doors, windows, and what each room is for
  function floor(rank, z, W, H, walls, open, uses, items = []) {
    const t = .24, f = { name: '', rank, z, h: 3, walls: [[box(0, 0, W, H), box(t, t, W - t, H - t)]], foot: [[box(0, 0, W, H)]], wins: [], doors: [], rooms: [{ p: [box(t, t, W - t, H - t)], m2: (W - 2 * t) * (H - 2 * t), names: [], kinds: [] }], terr: [], stairs: [], lifts: [], items: [], voids: [] };
    for (const [a, b] of walls) if (!E.build(f, E.snap(f, a, b))) throw new Error('wall');
    for (const [k, x, y] of open) { const w = E.wallAt(f, [x, y]); if (!w || !E.add(f, w, k)) throw new Error('opening ' + [k, x, y]); }
    for (const [x, y, ...k] of uses) E.use(f.rooms[E.roomAt(f, [x, y])], k);
    f.items = items.map(q => ({ a: 0, ...q, room: E.roomAt(f, [q.x, q.y]) })); return f;
  }
  // as it comes from a drawing: without the names that the editor gives (see ids.js)
  const plan = (...floors) => { for (const f of floors) { delete f.gone; for (const o of [...f.rooms, ...f.items]) { delete o.id; delete o.box0; } } return JSON.parse(JSON.stringify({ v: 1, from: 'cad', ground: -.3, floors, site: null })); }, PI = Math.PI;
  return {
    // living and dining in one, kitchen, two bedrooms, a bathroom and a hall; a dining table, a sofa and a plant are drawn
    flat: () => plan(floor(0, 0, 14, 10, [[[8, 0], [8, 10]], [[0, 6], [8, 6]], [[8, 4], [14, 4]], [[8, 7.2], [14, 7.2]], [[4.5, 6], [4.5, 10]]], [['door', 8.05, 2], ['door', 8.05, 5.4], ['door', 8.05, 8.5], ['door', 3, 6.05], ['door', 6.4, 6.05], ['slide', 3, .12], ['win', .12, 3], ['win', 13.88, 2], ['win', 13.88, 5.6], ['win', 13.88, 8.6], ['win', 2, 9.88], ['win', 6, 9.88], ['door', 7, .12]], [[4, 3, 'living', 'dining'], [11, 2, 'bed'], [11, 5.6, 'study'], [11, 8.6, 'bed'], [2, 8, 'kitchen'], [6, 8, 'bath']], [{ k: 'table', x: 6.2, y: 4.3, w: 1.8, d: .9, seats: [[5.7, 3.7, 0], [6.7, 3.7, 0], [5.7, 4.9, PI], [6.7, 4.9, PI]].map(([x, y, a]) => ({ x, y, a })) }, { k: 'plant', x: .7, y: 5.4, w: .5, d: .5 }])),
    // everything twice: the left half is the mirror image of the right, and all four bedrooms have the same size
    twins: () => plan(floor(0, 0, 12, 10, [[[4.5, 0], [4.5, 10]], [[7.5, 0], [7.5, 10]], [[0, 5], [4.5, 5]], [[7.5, 5], [12, 5]]], [['door', 4.55, 1.2], ['door', 4.55, 8.8], ['door', 7.45, 1.2], ['door', 7.45, 8.8], ['win', .12, 2.5], ['win', .12, 7.5], ['win', 11.88, 2.5], ['win', 11.88, 7.5], ['door', 6, .12], ['win', 6, 9.88]], [[2, 2, 'bed'], [2, 8, 'bed'], [10, 2, 'bed'], [10, 8, 'bed'], [6, 5, 'hall']])),
    // a garden with two small buildings of the same kind
    teas: () => { const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], D = plan(floor(0, 0, 9, 8, [[[5, 0], [5, 8]]], [['door', 5.05, 4], ['slide', 2.5, .12], ['win', 8.88, 4], ['door', 7, .12]], [[2, 4, 'living'], [7, 4, 'kitchen']])); D.site = { edge: rect(-7, -8, 16, 18), zones: [-5, 11].map(x => ({ k: 'tea', p: [rect(x, 12, x + 3.5, 15.5)], m2: 12.25, names: [], turn: 0 })), trees: [], rocks: [], gates: [], north: 0 }; return D; },
    // two storeys, one above the other
    tall: () => plan(floor(0, 0, 9, 8, [[[5, 0], [5, 8]]], [['door', 5.05, 4], ['slide', 2.5, .12], ['win', 8.88, 4], ['door', 7, .12]], [[2, 4, 'living'], [7, 4, 'kitchen']]), floor(1, 3, 9, 8, [[[5, 0], [5, 8]]], [['door', 5.05, 4], ['win', .12, 4], ['win', 8.88, 4]], [[2, 4, 'bed'], [7, 4, 'bed']])),
  };
};
