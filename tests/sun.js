/* sun.js: node tests/sun.js. Checks the sums of sun.js against printed values and against another, simpler way of working them out. */
const { Sun, Cities, Place } = require('./load')(['sun.js', 'cities.js'], ['Sun', 'Cities', 'Place'], { Place: { Stage: class {} } }), D = Math.PI / 180; Sun.year = 2025; let n = 0, bad = 0, worst = {};
const near = (what, is, want, by, kind) => { n++; const d = Math.abs(is - want); if (kind) worst[kind] = Math.max(worst[kind] || 0, d); if (!(d <= by)) { bad++; console.log('  WRONG', what, 'is', is, 'and should be', want); } }, yes = (what, ok) => { n++; if (!ok) { bad++; console.log('  WRONG', what); } };
const city = c => { const q = Cities.LIST.find(q => q.name[0] === c); return { lat: q.lat, lon: q.lon, zone: q.zone, off: q.off }; }, h = t => { const [a, b] = t.split(':'); return +a + b / 60; };

// 1. Two worked examples everyone in the trade uses: Meeus, Astronomical Algorithms (example 25.a and 28.b), and NREL's solar position report
{ const s = Sun.solar(Date.UTC(1992, 9, 13)); near('Meeus: declination', s.dec / D, -7.78507, .01); near('Meeus: equation of time', s.eqt, 13.71, .05); const q = Sun.at(39.742476, -105.1786, Date.UTC(2003, 9, 17, 19, 30, 30)); near('NREL: height', q.el / D, 90 - 50.11162, .03); near('NREL: direction', q.az / D, 194.34024 - 180, .03); }

// 2. The height at noon on the longest and the shortest day
for (const c of ['Shanghai', 'Beijing', 'London', 'New York', 'Cairo', 'Mohe', 'Hong Kong', 'Sydney', 'Cape Town', 'Santiago']) { const s = city(c), up = (m, d) => Sun.at(s.lat, s.lon, Sun.moment(s, m, d, Sun.day(s, m, d).noon)).flat / D, want = dec => { const e = 90 - Math.abs(s.lat - dec); return e; }; near(c + ' June', up(6, 21), want(23.44), .1, 'noon height, degrees'); near(c + ' December', up(12, 21), want(-23.44), .1, 'noon height, degrees'); }

// 3. Sunrise and sunset as almanacs print them (clock time there, summer time included)
for (const [c, m, d, a, b] of [['Shanghai', 6, 21, '4:51', '19:01'], ['Shanghai', 12, 21, '6:49', '16:56'], ['London', 6, 21, '4:43', '21:21'], ['London', 12, 21, '8:04', '15:53'], ['New York', 6, 21, '5:25', '20:31'], ['New York', 12, 21, '7:17', '16:32'], ['Sydney', 6, 21, '7:00', '16:54'], ['Sydney', 12, 21, '5:41', '20:05'], ['Reykjavik', 12, 21, '11:22', '15:30']]) { const q = Sun.day(city(c), m, d); near(`${c} ${m}/${d} rise`, q.rise, h(a), 3 / 60, 'rise and set, hours'); near(`${c} ${m}/${d} set`, q.set, h(b), 3 / 60, 'rise and set, hours'); }

// 4. Every city, every ten days, against Spencer's series of 1971 for the declination and the equation of time
for (const c of Cities.LIST) for (let k = 0; k < 36; k++) { const t = new Date(Date.UTC(2025, 0, 1 + k * 10)), m = t.getUTCMonth() + 1, d = t.getUTCDate(), q = Sun.day(c, m, d), g = 2 * Math.PI * (k * 10 + .5 - c.lon / 360) / 365, dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g), eqt = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), L = c.lat * D, x = (Math.sin(-.833 * D) - Math.sin(L) * Math.sin(dec)) / (Math.cos(L) * Math.cos(dec)), noon = 12 - eqt / 60 - c.lon / 15 + Sun.ahead(c.zone, c.off, Date.UTC(2025, m - 1, d, 4 - c.off + 8));
  near(`${c.name[0]} ${m}/${d} noon`, q.noon, noon, .03, 'noon against Spencer, hours'); if (Math.abs(x) > .985) continue; yes(`${c.name[0]} ${m}/${d} rises`, !q.always); near(`${c.name[0]} ${m}/${d} length`, q.long, 24 / Math.PI * Math.acos(x), Math.abs(c.lat) > 60 ? .35 : .09, Math.abs(c.lat) > 60 ? 'length of day beyond 60°, hours' : 'length of day, hours'); }

// 5. Summer time: London's clocks stand an hour ahead in July, Shanghai's never, Sydney's in January
const ahead = (c, m) => { const s = city(c); return Sun.ahead(s.zone, s.off, Date.UTC(2025, m - 1, 15, 12)); }; for (const [c, jan, jul] of [['London', 0, 1], ['New York', -5, -4], ['Shanghai', 8, 8], ['Sydney', 11, 10], ['Phoenix', -7, -7], ['Kathmandu', 5.75, 5.75], ['Adelaide', 10.5, 9.5]]) { near(c + ' January', ahead(c, 1), jan, 0); near(c + ' July', ahead(c, 7), jul, 0); }
near('London, noon in July by the clock', Sun.day(city('London'), 7, 15).noon, 13.11, .03); near('London, noon in January', Sun.day(city('London'), 1, 15).noon, 12.16, .03);
// a zone the browser does not know
near('unknown zone', Sun.ahead('Moon/Base', 8, Date.UTC(2025, 5, 1)), 8, 0); { const a = Sun.day({ lat: 31.23, lon: 121.47, zone: 'Moon/Base', off: 8 }, 6, 21), b = Sun.day(city('Shanghai'), 6, 21); near('and its sunrise', a.rise, b.rise, 1e-6); }

// 6. Inside the polar circle, and at the poles
{ const t = city('Tromsø'); near('Tromsø June', Sun.day(t, 6, 21).always, 1, 0); near('Tromsø December', Sun.day(t, 12, 21).always, -1, 0); near('Tromsø March', Sun.day(t, 3, 20).long, 12.3, .2); for (const [lat, m, a] of [[90, 6, 1], [90, 12, -1], [-90, 6, -1], [-90, 12, 1]]) { const s = { lat, lon: 0, zone: 'UTC', off: 0 }; near('pole ' + lat, Sun.day(s, m, 21).always, a, 0); yes('span', Sun.span({ ...s, m, d: 21 }).every(Number.isFinite)); } }

// 7. Directions: at noon in Shanghai the sun stands in the south, in Sydney in the north, in June it rises in the north-east
{ const s = city('Shanghai'), y = city('Sydney'), q = Sun.day(s, 12, 21), f = (c, h, m, d) => Sun.now(c, h, m, d); near('Shanghai noon', f(s, q.noon, 12, 21).az / D, 0, .1); near('Sydney noon', Math.abs(f(y, Sun.day(y, 6, 21).noon, 6, 21).az / D), 180, .1); const r = f(s, Sun.day(s, 6, 21).rise, 6, 21); near('Shanghai June sunrise from the south', r.az / D, -117.7, 1); near('height at sunrise, seen', r.el / D, -.43, .05); yes('afternoon is west', f(s, 15, 12, 21).az > 0); }

// 8. The slider: from before sunrise to after sunset, in quarters
for (const c of Cities.LIST) for (const [m, d] of [[6, 21], [12, 21], [3, 20]]) { const s = { ...c, m, d }, [a, b] = Sun.span(s), q = Sun.day(s); yes(`${c.name[0]} span ${a} ${b} ${q.rise} ${q.set}`, a >= 0 && b <= 23.75 && b - a >= 5 && a * 4 % 1 === 0 && b * 4 % 1 === 0 && (q.always || a <= Math.max(0, q.rise - .5) && b >= Math.min(23.75, q.set + .5))); }

// 9. What comes from a file is believed only as far as it makes sense
{ const ok = { on: true, lat: 31.234, lon: 121.47, zone: 'Asia/Shanghai', off: 8, m: 6, d: 21, name: ['Shanghai', '上海'], north: 370 }, q = Sun.check(ok); yes('kept', q.on && q.lat === 31.23 && q.north === 10 && q.name[1] === '上海'); for (const b of [null, 7, 'x', [], {}, { ...ok, lat: 91 }, { ...ok, lon: '1' }, { ...ok, m: 13 }, { ...ok, d: 31 }, { ...ok, d: 2.5 }, { ...ok, lat: NaN }]) yes('refused ' + JSON.stringify(b), Sun.check(b) === null); const e = Sun.check({ ...ok, zone: '<img src=x>', off: 99, name: ['<b>"x"</b>', 5], evil: '<script>', north: 'x', was: { hour: 'x', set: 1 } }); yes('cleaned', e.zone === '' && e.off === 8 && !/[<>"]/.test(e.name.join()) && !('evil' in e) && !('north' in e) && e.was.hour === null && e.was.set === false); yes('the day before leap day', Sun.check({ ...ok, m: 2, d: 29 }) !== null); }

for (const k in worst) console.log('  furthest off:', k, worst[k].toFixed(3)); console.log(n, 'checks,', bad, 'wrong'); process.exit(bad ? 1 : 0);
