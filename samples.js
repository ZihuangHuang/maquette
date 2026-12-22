/* samples.js: five original drawings, each with the settings that suit it. */
const Samples = (() => {
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}"/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, P = (d, f, s = '') => `<path d="${d}" fill="${f}" ${s}/>`;

  function casa() {
    const c = { sky: '#9fd2ec', dark: '#43205a', sun: '#ffcf5c', pool: '#1c86b0', rip: '#a9e4e6', lilac: '#b7a0e6', pink: '#e8467f', orange: '#f6803c', cream: '#fff0dc', green: '#2c7a57' };
    let st = 'M340 1230', x = 340, y = 1230; for (let i = 0; i < 7; i++) { y -= 56; st += `L${x} ${y}`; x += 62; st += `L${x} ${y}`; } st += `L${x} 1230Z`;
    const wave = (x, y, n, a, t) => { let d = `M${x} ${y}`; for (let i = 0; i < n; i++) d += `q${a / 2} ${i % 2 ? 22 : -22} ${a} 0`; return `<path d="${d}" fill="none" stroke="${c.rip}" stroke-width="${t}" stroke-linecap="round"/>`; };
    return svg(1200, 1500, R(0, 0, 1200, 1500, c.sky) + C(850, 330, 196, c.sun)
      + P('M90 1240V300h330v940Z', c.lilac) + P('M172 392h36v128h-36ZM240 392h36v128h-36ZM308 392h36v128h-36Z', c.dark)
      + P('M330 1240V600h800v640Z', c.pink) + P('M880 1236V900a92 92 0 0 1 184 0v336Z', c.dark) + C(502, 752, 60, c.dark) + P(st, c.orange)
      + P('M640 660h150v96H640Z', c.dark) + P('M640 700h150v16H640ZM707 660h16v96h-16Z', c.pink)
      + R(0, 1230, 1200, 64, c.cream) + R(0, 1294, 1200, 206, c.pool) + wave(110, 1372, 5, 74, 15) + wave(650, 1356, 6, 74, 15) + wave(330, 1436, 6, 74, 15) + wave(930, 1440, 2, 74, 15)
      + `<g stroke="${c.green}" stroke-width="54" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M190 1204V860"/><path d="M190 1090h-88V990" stroke-width="42"/><path d="M190 1030h82V944" stroke-width="42"/></g><g stroke="${c.green}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M1130 1208V1010"/><path d="M1130 1130h-58V1072" stroke-width="32"/></g>`);
  }

  function house() {
    const K = '#17171a', M = []; const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="#3b3b40" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`; let th = '';
    const wall = (d, f, a, b, t, gaps = []) => { let s = a; for (const g of [...gaps, [b, b]]) { if (g[0] > s) M.push(d === 'h' ? R(s, f - t / 2, g[0] - s, t, K) : R(f - t / 2, s, t, g[0] - s, K)); if (g[2] === 'w') th += d === 'h' ? line(`M${g[0]} ${f - 5}H${g[1]}M${g[0]} ${f + 5}H${g[1]}`) : line(`M${f - 5} ${g[0]}V${g[1]}M${f + 5} ${g[0]}V${g[1]}`); s = g[1]; } };
    const door = (x, y, r, a, sweep) => { const p = [[r, 0], [0, r], [-r, 0], [0, -r]], q = p[a], e = p[(a + (sweep ? 1 : 3)) % 4]; th += line(`M${x} ${y}l${q[0]} ${q[1]}A${r} ${r} 0 0 ${sweep ? 1 : 0} ${x + e[0]} ${y + e[1]}`, 2.6); };
    const T = 26, t = 15;
    wall('h', 160, 147, 1453, T, [[270, 490, 'w'], [750, 930, 'w'], [1110, 1330, 'w']]); wall('h', 960, 147, 1453, T, [[240, 600, 'w'], [800, 880], [1090, 1340, 'w']]); wall('v', 160, 147, 973, T, [[260, 420, 'w'], [590, 860, 'w']]); wall('v', 1440, 147, 973, T, [[230, 400, 'w'], [730, 880, 'w']]);
    wall('v', 680, 160, 960, t, [[230, 302], [440, 660, 'w'], [780, 876]]); wall('v', 1000, 160, 960, t, [[300, 372], [740, 812]]); wall('h', 500, 160, 680, t, [[340, 600]]); wall('h', 400, 680, 1000, t, [[720, 960, 'w']]); wall('h', 700, 680, 1000, t, [[720, 960, 'w']]);
    wall('h', 480, 1000, 1440, t, [[1290, 1362]]); wall('h', 640, 1000, 1440, t, [[1040, 1112]]); wall('v', 1200, 480, 640, t);
    door(688, 230, 72, 0, 1); door(1008, 300, 72, 0, 1); door(1008, 740, 72, 0, 1); door(800, 946, 80, 3, 1); door(1290, 488, 72, 1, 0); door(1040, 648, 72, 1, 0);
    th += line('M186 200h70v232M256 200h230v0M186 270h70M186 340h70M206 218h30v34h-30Z'); // counter
    th += line('M380 300h180v96H380Z') + [400, 458, 516].map(x => line(`M${x} 270h30v22h-30ZM${x} 404h30v22h-30Z`)).join('');
    th += line('M206 610h86v230h-86ZM206 610h22v230M250 640h36M250 725h36M250 810h36') + line('M372 660h130v130H372Z') + line('M330 590h290v270H330Z', 2) + line('M560 640h70v70h-70ZM560 750h70v70h-70Z') ;
    th += line('M720 190h170v56H720ZM776 262h50v44h-50Z') + line('M960 200v130M930 200v130M930 200h30M930 330h30M930 243h30M930 286h30', 2.4);
    th += line('M1150 190h176v206h-176ZM1150 250h176M1164 200h66v38h-66ZM1246 200h66v38h-66Z') + line('M1096 196h40v40h-40ZM1340 196h40v40h-40Z');
    th += line('M1216 500h64v120h-64ZM1216 560h64M1384 500h40v124h-40Z', 2.4) + line('M1016 500h60v124h-60ZM1026 512a20 20 0 0 1 40 0v90a20 20 0 0 1-40 0Z') + line('M1130 498h50v36h-50ZM1140 584a18 22 0 1 0 36 0a18 22 0 1 0-36 0M1136 606h44v18h-44Z');
    th += line('M1160 730h206v176h-206ZM1306 730v176M1316 744h40v66h-40ZM1316 826h40v66h-40Z') + line('M1024 880h110v60h-110Z');
    let tree = 'M'; for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.2832, r = 78 + 9 * Math.sin(a * 9); tree += `${i ? 'L' : ''}${(850 + r * Math.cos(a)).toFixed(1)} ${(556 + r * Math.sin(a)).toFixed(1)}`; } th += line(tree + 'Z', 2.6) + `<circle cx="850" cy="556" r="9" fill="${K}"/>`; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; th += line(`M850 556L${850 + 56 * Math.cos(a)} ${556 + 56 * Math.sin(a)}`, 2); }
    th += line('M700 430h44v44h-44ZM700 640h44v44h-44ZM944 430h40v44h-40ZM944 640h40v44h-40Z', 2) + line('M720 760h240M720 900h60M900 900h60', 2);
    return svg(1600, 1120, R(0, 0, 1600, 1120, '#ffffff') + th + M.join('')).replace('width="1600" height="1120" viewBox="0 0 1600 1120"', 'width="1440" height="960" viewBox="80 80 1440 960"');
  }

  function fjord() {
    const W = 1500, H = 1100, col = ['#f7d9b5', '#f2a65e', '#c98a63', '#a5674f', '#7c4a44', '#533239', '#2e1f28'], ridge = (base, amp, f, s, sharp) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += 6) { const u = x / W * f + s; let y = 0, a = 1, q = 1; for (let o = 0; o < 4; o++) { const v = Math.sin(u * q * 6.28 + s * 7 * o + o * o); y += a * (sharp ? 1 - Math.abs(v) * 1.6 : v); a *= .46; q *= 2.13; } d += `L${x} ${(base - y * amp).toFixed(1)}`; } return d + `L${W} ${H}Z`; };
    let pines = ''; for (let i = 0; i < 17; i++) { const x = 30 + i * 91 + 26 * Math.sin(i * 5.1), h = 150 + 74 * Math.sin(i * 2.7) + 34 * Math.sin(i * 7.7), y = 1050 - 22 * Math.sin(i * .8), w = h * .24; pines += P(`M${x} ${y - h}L${x + w * .55} ${y - h * .62}H${x + w * .26}L${x + w * .8} ${y - h * .32}H${x + w * .34}L${x + w} ${y}H${x - w}L${x - w * .34} ${y - h * .32}H${x - w * .8}L${x - w * .26} ${y - h * .62}H${x - w * .55}Z`, col[6]); }
    return svg(W, H, R(0, 0, W, H, col[0]) + C(1010, 330, 138, col[1]) + P(ridge(500, 96, .92, .31, 1), col[2]) + P(ridge(640, 82, 1.2, .72, 1), col[3]) + P(ridge(772, 58, 1.1, .15, 0), col[4]) + P(ridge(900, 42, 1.5, .5, 0), col[5]) + P(ridge(1040, 16, 1.2, .9, 0), col[6]) + pines);
  }

  function shapes() {
    const c = { bg: '#f7bfd8', red: '#ef3b36', blue: '#2f56f0', yel: '#ffc52b', gre: '#0aa36a', wht: '#fff8f0' }; let fl = 'M', s4 = '';
    for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.2832, r = 112 + 34 * Math.cos(a * 7); fl += `${i ? 'L' : ''}${(240 + r * Math.cos(a)).toFixed(1)} ${(240 + r * Math.sin(a)).toFixed(1)}`; }
    s4 = 'M600 96Q622 218 744 240Q622 262 600 384Q578 262 456 240Q578 218 600 96Z';
    return svg(1200, 1200, R(0, 0, 1200, 1200, c.bg) + P(fl + 'Z', c.red) + C(240, 240, 44, c.yel) + `<path d="${s4}" fill="${c.blue}" stroke="${c.blue}" stroke-width="26" stroke-linejoin="round"/>` + P('M824 376V236a140 140 0 0 1 280 0v140h-84V236a56 56 0 0 0-112 0v140Z', c.gre)
      + `<path d="M116 520c70-60 62 90 128 34s66 88 120 32M116 640c70-60 62 90 128 34s66 88 120 32" fill="none" stroke="${c.yel}" stroke-width="58" stroke-linecap="round"/>` + `<path d="M600 724C420 610 474 470 552 482c34 5 48 36 48 52c0-16 14-47 48-52c78-12 132 128-48 242Z" fill="${c.red}" stroke="${c.red}" stroke-width="20" stroke-linejoin="round"/>` + `<circle cx="964" cy="600" r="98" fill="none" stroke="${c.wht}" stroke-width="74"/>`
      + P('M110 826h120a130 130 0 0 1 130 130v130H240a130 130 0 0 1-130-130Z', c.blue) + C(236, 956, 48, c.wht) + `<g fill="none" stroke="${c.gre}" stroke-width="76" stroke-linecap="round"><path d="M508 1044L692 860M508 860L692 1044"/></g>` + P('M826 960a138 138 0 0 1 276 0Z', c.yel) + P('M826 990a138 138 0 0 0 276 0Z', c.red));
  }

  function pear() {
    return svg(1000, 1200, `<defs><radialGradient id="b" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#2f6fb8"/><stop offset="1" stop-color="#173a78"/></radialGradient><radialGradient id="p" cx=".36" cy=".6" r=".68"><stop offset="0" stop-color="#fff6a8"/><stop offset=".28" stop-color="#f8dc4a"/><stop offset=".62" stop-color="#d9ab22"/><stop offset=".86" stop-color="#a5661c"/><stop offset="1" stop-color="#6d3a18"/></radialGradient><radialGradient id="r" cx=".74" cy=".62" r=".34"><stop offset="0" stop-color="#ee6a3a" stop-opacity=".5"/><stop offset=".45" stop-color="#ee6a3a" stop-opacity=".26"/><stop offset=".75" stop-color="#ee6a3a" stop-opacity=".08"/><stop offset="1" stop-color="#ee6a3a" stop-opacity="0"/></radialGradient><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9e07a"/><stop offset="1" stop-color="#2d7a3c"/></linearGradient><radialGradient id="s"><stop offset="0" stop-color="#0a1c42"/><stop offset="1" stop-color="#0a1c42" stop-opacity="0"/></radialGradient></defs>` + R(0, 0, 1000, 1200, 'url(#b)') + `<ellipse cx="540" cy="1035" rx="390" ry="86" fill="url(#s)"/>` + P('M500 300c84 0 112 74 124 158c14 96 176 170 176 344c0 168-132 262-300 262S200 970 200 802c0-174 162-248 176-344C388 374 416 300 500 300Z', 'url(#p)') + P('M500 300c84 0 112 74 124 158c14 96 176 170 176 344c0 168-132 262-300 262S200 970 200 802c0-174 162-248 176-344C388 374 416 300 500 300Z', 'url(#r)') + `<path d="M500 318C498 250 512 204 548 160" fill="none" stroke="#4d2c17" stroke-width="30" stroke-linecap="round"/>` + P('M530 236c64-110 190-116 262-76c-40 84-160 142-262 76Z', 'url(#l)'));
  }

  return {
    list: [
      { id: 'casa', name: 'Casa poster', draw: casa, title: 'Casa', set: { build: 'stack', finish: 'card', colours: 10, thick: .2, backdrop: '#f3b7a4', sun: { az: -2.15, alt: .74 }, view: [.42, .82], order: ['#9fd2ec', '#43205a', '#ffcf5c', '#1c86b0', '#a9e4e6', '#b7a0e6', '#e8467f', '#f6803c', '#fff0dc', '#2c7a57'] } },
      { id: 'house', name: 'House plan', draw: house, title: 'Courtyard house', set: { build: 'plan', finish: 'card', metres: 18, wallH: 2.7, backdrop: '#b9c3bd', sun: { az: -2.3, alt: .7 }, view: [.5, .78] } },
      { id: 'fjord', name: 'Fjord', draw: fjord, title: 'Fjord at dusk', set: { build: 'stack', finish: 'timber', colours: 7, thick: .26, backdrop: '#7d8a80', sun: { az: 2.35, alt: .52 }, view: [-.4, .8], order: ['#f7d9b5', '#f2a65e', '#c98a63', '#a5674f', '#7c4a44', '#533239', '#2e1f28'] } },
      { id: 'shapes', name: 'Nine shapes', draw: shapes, title: 'Nine shapes', set: { build: 'soft', finish: 'glaze', colours: 7, puff: 1, backdrop: '#e9a9c6', sun: { az: -.8, alt: .85 }, view: [.36, .86], order: ['#f7bfd8'] } },
      { id: 'pear', name: 'Shaded pear', draw: pear, title: 'Pear', set: { build: 'pins', finish: 'card', colours: 8, pins: 92, pinH: 2.3, pinBy: 'light', backdrop: '#8fb0d8', sun: { az: -1.5, alt: .6 }, view: [.55, .74] } },
    ],
  };
})();
