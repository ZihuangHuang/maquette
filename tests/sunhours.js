/* sunhours.js: checks the hours of sun against small houses whose answer can be worked out by hand. node tests/sunhours.js */
const { SunHours, Sun } = require('./load.js')(['sun.js', 'works.js', 'sunhours.js'], ['SunHours', 'Sun'], { self: { location: { search: '' } }, document: {}, MessageChannel, setTimeout, clearTimeout, Viewer: {}, Words: { zh: {}, t: t => t, on() {} }, Place: { Stage: class {}, daylight: () => ({}) } });
let wrong = 0; const near = (name, got, want, by) => { const ok = Math.abs(got - want) <= by; if (!ok) wrong++; console.log(ok ? 'ok   ' : 'WRONG', name.padEnd(74), got.toFixed(2), 'h, by hand', want.toFixed(2)); };
const D = Math.PI / 180, LAT = 30, equinox = { lat: LAT, lon: 120, zone: '', off: 8, m: 3, d: 20 }, winter = { ...equinox, m: 12, d: 22 }, summer = { ...equinox, m: 6, d: 21 };
// a room of 6 by 6 metres; the window is 3 wide, from 0.5 to 2.5 above the floor, in the middle of one wall. plates: [x0, y0, z0, x1, z1] flat, or upright walls [x0, y0, z0, x1, y1, z1]
const W = { south: { a: [1.5, 6], b: [4.5, 6] }, north: { a: [1.5, 0], b: [4.5, 0] }, east: { a: [6, 1.5], b: [6, 4.5] }, west: { a: [0, 1.5], b: [0, 4.5] } };
function box(sides, plates = []) { const P = [], I = [], quad = (a, b, c, d) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...d); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }; quad([0, 3, 0], [6, 3, 0], [6, 3, 6], [0, 3, 6]); for (const q of plates) if (q.length === 5) quad([q[0], q[1], q[2]], [q[3], q[1], q[2]], [q[3], q[1], q[4]], [q[0], q[1], q[4]]); else quad([q[0], q[1], q[2]], [q[3], q[1], q[5]], [q[3], q[4], q[5]], [q[0], q[4], q[2]]);
  const A = new Uint8Array(P.length / 3 * 4); for (let i = 0; i < A.length; i += 4) { A[i + 1] = 255; A[i + 3] = 1; } return { rooms: [{ id: 0, kinds: ['living'], storey: 0, m2: 36, p: [[[0, 0], [6, 0], [6, 6], [0, 6]]] }], wins: sides.map(s => ({ ...W[s], t: .24, y0: .5, y1: 2.5, room: { id: 0 }, ext: true, kind: 'win' })), storeys: [{ k: 0, solid: { P: Float32Array.from(P), I: Uint32Array.from(I), A, k: I.length } }] }; }
const run = (H, s, north = 0) => { const g = SunHours.measure(H, s, north); let q; do q = g.next(); while (!q.done); return q.value; }, hours = (...a) => run(...a).rows[0].hours;
// how long the sun stands more than 5 degrees in front of a wall that looks to the given side, without any shade: summed in one minute steps
const open = (s, front) => { const q = Sun.day(s); let n = 0; for (let t = q.rise; t < q.set; t += 1 / 60) { const p = Sun.at(s.lat, s.lon, q.start + t * 36e5); if (Math.cos(p.el) * Math.cos(p.az - front) > .09) n++; } return n / 60; };
// 1. At the equinox the sun rises in the east and sets in the west: its height over a south wall is sin(30) cos(H), over 5 degrees while |H| < 79.6
near('south window, equinox: twice 79.6 degrees of the clock', hours(box(['south']), equinox), 2 * Math.acos(.09 / Math.sin(LAT * D)) / D / 15, .2);
near('east window, equinox: from sunrise until 5 degrees before noon', hours(box(['east']), equinox), (90 - Math.asin(.09) / D) / 15, .2);
near('west window, equinox: the same after noon', hours(box(['west']), equinox), (90 - Math.asin(.09) / D) / 15, .2);
near('north window, equinox: none', hours(box(['north']), equinox), 0, 0); near('north window, winter: none', hours(box(['north']), winter), 0, 0);
near('north window, summer: early and late', hours(box(['north']), summer), open(summer, Math.PI), .34);
near('south window, winter: the whole day', hours(box(['south']), winter), Sun.day(winter).long, .5);
near('east and west windows together: the day but the time around noon', hours(box(['east', 'west']), equinox), 2 * (90 - Math.asin(.09) / D) / 15, .35);
// 2. A long roof over the south window at the height of its head. At the equinox the sun stands at 90 - 30 = 60 degrees in the plane across the wall all day, so 1 m of roof shades 1.73 m of wall
near('roof of 1.45 m at the equinox: 2.5 m in shade, no sun at all', hours(box(['south'], [[-300, 2.5, 6, 306, 7.45]]), equinox), 0, 0);
near('roof of 0.80 m at the equinox: the lowest row stays in the sun', hours(box(['south'], [[-300, 2.5, 6, 306, 6.8]]), equinox), 2 * Math.acos(.09 / Math.sin(LAT * D)) / D / 15, .2);
near('roof of 1.45 m in winter: the low sun shines in under it', hours(box(['south'], [[-300, 2.5, 6, 306, 7.45]]), winter), Sun.day(winter).long, .6);
near('roof of 1.45 m in summer: none', hours(box(['south'], [[-300, 2.5, 6, 306, 7.45]]), summer), 0, 0);
// 3. A high wall to the west of the south window, at right angles to it: no sun in the afternoon
near('high wall on the west side: only until noon', hours(box(['south'], [[-.2, 0, 6, -.2, 90, 300]]), equinox), Math.acos(.09 / Math.sin(LAT * D)) / D / 15, .45);
// 4. Turning north: with north to the right of the sheet, east is at the bottom
near('north to the right: the bottom window behaves like an east window', hours(box(['south']), equinox, 90 * D) - hours(box(['east']), equinox), 0, .01);
near('north to the left: like a west window', hours(box(['south']), equinox, -90 * D) - hours(box(['west']), equinox), 0, .01);
// 5. Far north: no sun in December, all day long in June
const far = { lat: 78.22, lon: 15.63, zone: '', off: 1, m: 12, d: 21 }; near('Longyearbyen in December', hours(box(['south']), far), 0, 0); near('Longyearbyen in June, windows all round', hours(box(['south', 'north', 'east', 'west']), { ...far, m: 6 }), 24, .01);
console.log(wrong ? wrong + ' wrong' : 'all right'); process.exit(wrong ? 1 : 0);
