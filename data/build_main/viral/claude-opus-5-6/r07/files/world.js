// The place itself. World units are 1600 x 900; the horizon is at 500.
let g; // 2D context, set by main.js
const HZ = 500;
const blob = (x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const line = (w, col, ...pts) => {
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
};
const poly = (col, ...pts) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); };
function glow(x, y, r, col, a) {
  if (a <= .004) return;
  const k = g.createRadialGradient(x, y, 0, x, y, r);
  k.addColorStop(0, css(col, a)); k.addColorStop(.4, css(col, a * .35)); k.addColorStop(1, css(col, 0));
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}

// ---------- sky ----------
const R1 = rng(7);
const STARS = Array.from({ length: 620 }, () => ({ a: R1() * TAU, d: Math.sqrt(R1()) * 1250, r: .85 + R1() ** 4 * 1.9, tw: R1() * TAU }));
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({
  x: i * 250 + R1() * 120, y: 235 + R1() * 165, s: .5 + R1() * .8, v: 9 + R1() * 9,
  puffs: Array.from({ length: 6 }, (_, j) => [(j - 2.5) * 34 + R1() * 14, -R1() * 14 - (2.5 - Math.abs(j - 2.5)) * 11, 20 + R1() * 16]),
}));

function skyBody(h, rise, set, height) {
  const p = (h - rise) / (set - rise);
  return { x: lerp(430, 1010, p), y: HZ + 22 - Math.sin(Math.PI * p) * height, up: p > -.03 && p < 1.03, p };
}
const sunAt = h => skyBody(h, 5.75, 19.15, 400);
const moonAt = h => skyBody(h < 12 ? h + 24 : h, 19.4, 30.2, 350);

function drawCloud(x, y, s, p, a) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  g.fillStyle = css(mix(p.cloud, p.low, .1)); g.beginPath();
  g.roundRect(-112, -16, 224, 30, 15);
  for (const [px, py, r] of CLOUDS[0].puffs) { g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); }
  g.fill(); g.restore();
}

function drawSky(p, h, T, t, x0, x1, y0) {
  const k = g.createLinearGradient(0, Math.max(y0, -200), 0, HZ);
  k.addColorStop(0, css(p.top)); k.addColorStop(.58, css(p.mid)); k.addColorStop(1, css(p.low));
  g.fillStyle = k; g.fillRect(x0, y0, x1 - x0, HZ - y0 + 4);

  if (p.night > .02) for (const s of STARS) { // turn about a fixed pole, 15 degrees an hour, as they should
    const a = s.a - h * TAU / 24, x = 560 + Math.cos(a) * s.d, y = 150 + Math.sin(a) * s.d;
    if (y > HZ - 8 || y < y0 || x < x0 || x > x1) continue;
    g.fillStyle = css([255, 244, 220], p.night * clamp((HZ - y) / 160) * (.7 + .3 * Math.sin(t * 1.6 + s.tw)));
    blob(x, y, s.r);
  }
  const m = moonAt(h);
  if (m.up && p.night > .02) {
    glow(m.x, m.y, 170, [170, 185, 235], .34 * p.night);
    g.fillStyle = css([252, 243, 218], p.night);
    g.save(); g.translate(m.x, m.y); g.rotate(-.5);
    g.beginPath(); g.arc(0, 0, 25, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, 9, 25, 0, Math.PI / 2, -Math.PI / 2, true); g.fill(); g.restore();
  }
  const s = sunAt(h);
  if (s.up) {
    const low = 1 - clamp((HZ - s.y) / 300);
    glow(s.x, s.y, 330 + low * 170, mix([255, 238, 190], [255, 150, 80], low), .55);
    g.fillStyle = css(mix([255, 250, 226], [255, 248, 208], low)); blob(s.x, s.y, 34 + low * 9);
  }
  for (const c of CLOUDS) {
    const x = ((c.x + T * c.v * 4) % 2300) - 350;
    g.save(); g.translate(x, c.y); g.scale(c.s, c.s); g.globalAlpha = lerp(.85, .4, p.night);
    g.fillStyle = css(p.cloud); g.beginPath(); g.roundRect(-118, -18, 236, 32, 16);
    for (const [px, py, r] of c.puffs) { g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); }
    g.fill(); g.restore();
  }
}

function drawIslands(p, x0, x1) {
  const ridge = (base, amp, f, ph, col) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(x0, HZ + 3);
    for (let x = x0; x <= x1 + 12; x += 12) {
      const gap = Math.max(ss(560, 250, x), ss(880, 1180, x)); // leave open water for the sun
      g.lineTo(x, HZ + 3 - gap * (base + amp * (Math.sin(x * f + ph) + .5 * Math.sin(x * f * 2.3 + ph * 2))));
    }
    g.lineTo(x1 + 12, HZ + 3); g.fill();
  };
  ridge(74, 24, .008, 1, p.lit('#7fa3ad', .62));
  ridge(38, 16, .013, 4, p.lit('#5d8f8c', .38));
}

// ---------- sea ----------
const R2 = rng(21);
const GLINTS = Array.from({ length: 330 }, () => { const d = R2() ** 1.5; return { x: R2() * 2200 - 300, y: HZ + 5 + d * 330, d, ph: R2() * TAU, w: 7 + R2() * 20 }; });

function drawSea(p, h, t, x0, x1) {
  const k = g.createLinearGradient(0, HZ, 0, 830);
  k.addColorStop(0, css(p.far)); k.addColorStop(.35, css(mix(p.far, p.near, .62))); k.addColorStop(1, css(p.near));
  g.fillStyle = k; g.fillRect(x0, HZ, x1 - x0, 420);
  for (const q of GLINTS) {
    const x = q.x + Math.sin(t * .35 + q.ph) * 14 * (1 + q.d), a = .5 + .5 * Math.sin(t * .8 + q.ph * 3);
    g.fillStyle = css(mix(p.far, [255, 255, 255], .3), a * .42);
    const w = q.w * (.5 + q.d * 1.9);
    blob(x, q.y, w, .8 + q.d * 1.5);
  }
  // Broken path of light under whichever body is up
  const s = sunAt(h), m = moonAt(h);
  const path = (b, col, a) => {
    for (let i = 0; i < 46; i++) {
      const d = i / 46, y = HZ + 3 + d ** 1.4 * 270, wob = Math.sin(i * 2.4 + t * 1.3) * (4 + d * 26);
      g.fillStyle = css(col, a * (1 - d * .75) * (.6 + .4 * Math.sin(t * 1.9 + i * 1.7)));
      blob(b.x + wob, y, (15 + d * 46) * (.55 + .45 * Math.sin(i * 5.1 + t * .9)), 1.3 + d * 2.4);
    }
  };
  if (s.up) path(s, [255, 232, 176], .3 + .5 * (1 - clamp((HZ - s.y) / 260)));
  if (m.up) path(m, [214, 222, 250], .55 * p.night);
}

function drawSail(x, y, s, p, hull, sail) {
  g.save(); g.translate(x, y); g.scale(s, s);
  poly(p.lit(sail, .12), [2, -4], [2, -46], [26, -6]);
  poly(p.lit(sail, .25), [-2, -4], [-2, -38], [-17, -6]);
  poly(p.lit(hull, .15), [-24, -3], [28, -3], [18, 6], [-17, 6]);
  g.restore();
}

// ---------- town ----------
const townY = x => 512 - 172 * ss(1040, 1520, x) - 26 * ss(1500, 1750, x);
const R3 = rng(99);
const WALLS = ['#f4e3c4', '#e8b45f', '#d9775a', '#f7f0e2', '#8fb7bd', '#e79d86', '#cfd6b0'];
const ROOFS = ['#a8483a', '#8c3f3a', '#b85f43', '#54606f'];
const HOUSES = [];
for (let row = 0; row < 5; row++) for (let x = 1120 + row * 6 + R3() * 20; x < 1900; x += 40 + R3() * 15) {
  const y = lerp(townY(x) + 14, 520, row / 4);
  if (row < 4 && 520 - y < (4 - row) * 9) { R3(); continue; }
  const w = 30 + R3() * 12, tall = 26 + R3() * 15;
  HOUSES.push({ x, y, w, tall, roof: 9 + R3() * 7, wall: WALLS[R3() * 7 | 0], tile: ROOFS[R3() * 4 | 0], on: 18.4 + R3() * 1.9, off: 21 + R3() * 3.6, early: R3() < .3 ? 5 + R3() : 0, n: w > 36 ? 3 : 2, flip: 0 });
}
const houseLit = (o, h) => ((h > o.on && h < o.off) || h < o.off - 24 || (o.early && h > o.early && h < 6.7)) ? !o.flip : !!o.flip;

function drawTown(p, h, t, x1) {
  g.fillStyle = p.lit('#6f9a5e', .16); g.beginPath(); g.moveTo(1030, 520);
  for (let x = 1030; x <= x1 + 10; x += 10) g.lineTo(x, townY(x) - 6 * Math.sin(x * .03));
  g.lineTo(x1 + 10, 520); g.fill();
  // trees along the ridge
  for (let i = 0; i < 13; i++) { const x = 1150 + i * 41 + (i * 37 % 23); g.fillStyle = p.lit(i % 2 ? '#3f7352' : '#4e8258', .14); blob(x, townY(x) - 9, 13 + i * 5 % 7, 17 + i * 3 % 8); }

  const tower = () => {
    const x = 1318, y = 420;
    poly(p.lit('#efe0c0', .05), [x - 15, y + 60], [x - 15, y - 112], [x + 15, y - 112], [x + 15, y + 60]);
    poly(p.lit('#cdb994', .05), [x + 9, y + 60], [x + 9, y - 112], [x + 15, y - 112], [x + 15, y + 60]);
    poly(p.lit('#54606f', .05), [x - 19, y - 111], [x, y - 154], [x + 19, y - 111]);
    line(1.6, p.lit('#54606f'), [x, y - 154], [x, y - 166]);
    if (p.night > .3) glow(x, y - 93, 40, [255, 214, 140], .4 * p.night);
    g.fillStyle = css(mix(hex('#fffaf0').map((v, i) => v * p.amb[i]), [255, 236, 190], p.night)); blob(x, y - 93, 10.5);
    const hand = (a, l, w) => line(w, '#28304a', [x, y - 93], [x + Math.sin(a) * l, y - 93 - Math.cos(a) * l]);
    hand(h / 12 * TAU, 5.2, 1.9); hand(h % 1 * TAU, 8, 1.2); // it keeps the right time
  };
  let placed = false;
  for (const o of HOUSES) {
    if (!placed && o.y > 462 && o.x < 1250) { tower(); placed = true; }
    const { x, y, w, tall } = o, haze = clamp((520 - y) / 900), l = x - w / 2, r = x + w / 2, top = y - tall;
    g.fillStyle = p.lit(o.wall, haze); g.fillRect(l, top, w, tall + 6);
    g.fillStyle = css([20, 20, 50], .13); g.fillRect(l, top, w, 3.5);
    poly(p.lit(o.tile, haze), [l - 3, top + 1], [l + 6, top - o.roof], [r - 6, top - o.roof], [r + 3, top + 1]);
    const lit = houseLit(o, h);
    for (let i = 0; i < o.n; i++) {
      const wx = l + (i + .5) * w / o.n;
      g.fillStyle = lit ? '#ffd77f' : p.lit('#4c5b70', haze); g.fillRect(wx - 3, top + 8, 6, 8);
      if (tall > 33) g.fillRect(wx - 3, top + 22, 6, 7);
    }
    if (lit) glow(x, top + 14, 30, [255, 180, 80], .3 * p.night);
  }
  // quay, then lit windows spilling into the harbour
  g.fillStyle = p.lit('#b7a78d', .1); g.beginPath(); g.moveTo(1048, 527); g.lineTo(1060, 516); g.lineTo(x1 + 10, 516); g.lineTo(x1 + 10, 527); g.fill();
  if (p.night > .05) for (const o of HOUSES) if (o.y > 505 && houseLit(o, h)) for (let i = 0; i < 6; i++) {
    g.fillStyle = css([255, 200, 110], p.night * .5 * (1 - i / 6));
    blob(o.x + Math.sin(t * 1.4 + i * 1.9 + o.x) * (2 + i), 532 + i * 8, 7 - i * .4, 1.5);
  }
}

// ---------- lighthouse ----------
const LAMP = [300, 334];
function drawLighthouse(p, t) {
  poly(p.lit('#75705f', .12), [176, 546], [205, 520], [240, 516], [262, 500], [330, 498], [352, 514], [392, 524], [428, 546]);
  poly(p.lit('#5a5a55', .1), [176, 546], [220, 534], [300, 538], [360, 530], [428, 546]);
  const wd = y => lerp(13, 21, (y - 356) / 146);
  poly(p.lit('#f8f0df', .04), [300 - 13, 356], [313, 356], [321, 502], [279, 502]);
  for (const y of [384, 440]) poly(p.lit('#cf4a38', .04), [300 - wd(y), y], [300 + wd(y), y], [300 + wd(y + 28), y + 28], [300 - wd(y + 28), y + 28]);
  poly(css([20, 20, 50], .14), [305, 356], [313, 356], [321, 502], [308, 502]);
  g.fillStyle = p.lit('#39445a'); g.fillRect(281, 350, 38, 6); g.fillRect(289, 322, 22, 28);
  poly(p.lit('#cf4a38'), [285, 323], [300, 307], [315, 323]);
  const n = ss(.25, .8, p.night);
  g.fillStyle = css(mix(hex('#9fc4cc').map((v, i) => v * p.amb[i]), [255, 240, 180], n)); g.fillRect(292, 326, 16, 21);
  if (n > .01) {
    const a = t * .55, cos = Math.cos(a), len = 1300 * cos, toward = Math.max(0, Math.sin(a)) ** 8;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const d of [1, -1]) {
      const k = g.createLinearGradient(LAMP[0], 0, LAMP[0] + len * d, 0);
      k.addColorStop(0, css([255, 236, 170], .42 * n)); k.addColorStop(1, css([255, 236, 170], 0));
      g.fillStyle = k; g.beginPath(); g.moveTo(LAMP[0], LAMP[1] - 4);
      g.lineTo(LAMP[0] + len * d, LAMP[1] - 78); g.lineTo(LAMP[0] + len * d, LAMP[1] + 78); g.lineTo(LAMP[0], LAMP[1] + 4); g.fill();
    }
    g.restore();
    glow(...LAMP, 60 + toward * 150, [255, 230, 160], n * (.5 + toward * .5));
  }
}

// ---------- shore ----------
const SHORE = [[-400, 684], [0, 690], [170, 698], [430, 712], [640, 735], [820, 760], [960, 784], [1100, 806], [1300, 836], [1700, 862], [2100, 872]];
function groundY(x) {
  let i = 0; while (i < SHORE.length - 2 && SHORE[i + 1][0] <= x) i++;
  const [ax, ay] = SHORE[i], [bx, by] = SHORE[i + 1];
  return lerp(ay, by, clamp((x - ax) / (bx - ax)));
}
const R4 = rng(5);
const TUFTS = Array.from({ length: 330 }, () => { const x = R4() * 1150 - 330, d = R4() ** 2; return { x, d, h: 7 + R4() * 10 + d * 9, ph: x * .02 + R4(), shade: R4(), bloom: R4() }; });
const PEBBLES = Array.from({ length: 70 }, () => ({ x: 830 + R4() * 900, d: R4(), r: 1.5 + R4() * 3 }));

function drawGround(p, t, x0, x1) {
  const shape = (off, a, b) => { g.beginPath(); g.moveTo(a, 1000); for (let x = a; x <= b; x += 16) g.lineTo(x, groundY(x) + off(x)); g.lineTo(b, 1000); g.fill(); };
  // foam creeping up the sand
  g.fillStyle = css(mix(p.near, [255, 255, 255], .55 - p.night * .25), .75); shape(x => -5 - 3 * Math.sin(t * .7 + x * .012) - 2 * Math.sin(x * .05 + t), 800, x1 + 20);
  g.fillStyle = p.lit('#ead09a'); shape(() => 0, 700, x1 + 20);
  g.fillStyle = p.lit('#dcbb82'); shape(x => 34 + 6 * Math.sin(x * .013), 700, x1 + 20);
  for (const q of PEBBLES) { g.fillStyle = p.lit(q.r > 3 ? '#b59b78' : '#c9a873'); blob(q.x, groundY(q.x) + 10 + q.d * 60, q.r * 1.5, q.r); }
  const edge = (a, b, off, slope) => { g.beginPath(); g.moveTo(a, 1000); for (let x = a; x < b; x += 14) g.lineTo(x, groundY(x) + off + slope(x)); g.quadraticCurveTo(b + 24, groundY(b) + off + slope(b), b + 60, 1000); g.fill(); };
  g.fillStyle = p.lit('#7fae58'); edge(x0 - 20, 800, 0, x => 26 * ss(690, 800, x));
  g.fillStyle = p.lit('#699a4e'); edge(x0 - 20, 740, 40, x => 9 * Math.sin(x * .009) + 24 * ss(600, 740, x));
  g.fillStyle = p.lit('#548546'); edge(x0 - 20, 660, 92, x => 9 * Math.sin(x * .011 + 2) + 24 * ss(500, 660, x));
}
function drawTufts(p, t, front) {
  for (const q of TUFTS) {
    const near = q.d > .12; if (near !== front) continue;
    const limit = 770 - q.d * 160; if (q.x > limit) continue;
    const y = groundY(q.x) + 3 + q.d * 150 + 26 * ss(690, 800, q.x), sway = Math.sin(t * 1.1 + q.ph * 3) * 3 + 2;
    const col = p.lit(q.shade < .4 ? '#5f9149' : q.shade < .8 ? '#8dbb62' : '#a9c972');
    g.lineWidth = 2; g.strokeStyle = col; g.lineCap = 'round'; g.beginPath();
    for (const k of [-4, 0, 4]) { g.moveTo(q.x + k * .4, y); g.quadraticCurveTo(q.x + k * .7, y - q.h * .6, q.x + k + sway, y - q.h * (k ? .8 : 1)); }
    g.stroke();
    if (q.bloom > .8) { g.fillStyle = p.lit(q.bloom > .93 ? '#f2784b' : '#fff1c9'); blob(q.x + sway, y - q.h - 1, 2.9); }
  }
}

function drawJetty(p, front) {
  if (!front) {
    for (let x = 930; x <= 1250; x += 52) line(6, p.lit('#6b4b3a'), [x, 764], [x, groundY(x) + 6]);
    return;
  }
  poly(p.lit('#b98a5f'), [884, 762], [1254, 762], [1254, 771], [884, 771]);
  poly(p.lit('#80583f'), [884, 768], [1254, 768], [1254, 773], [884, 773]);
  for (let x = 900; x < 1250; x += 15) line(1.2, p.lit('#80583f'), [x, 763], [x, 768]);
  line(7, p.lit('#7b563f'), [1247, 742], [1247, 800]);
}

const R5 = rng(12);
const LEAVES = Array.from({ length: 34 }, (_, i) => { const a = R5() * TAU, d = Math.sqrt(R5()); return { x: Math.cos(a) * d * 82, y: Math.sin(a) * d * 48, r: 22 + R5() * 17, ph: R5() * TAU }; }).sort((a, b) => b.y - a.y);
function drawTree(p, t) {
  const x = 430, y = groundY(430) + 5;
  g.fillStyle = p.lit('#6e4c3a'); g.beginPath(); g.moveTo(x - 15, y); g.quadraticCurveTo(x - 7, y - 40, x - 12, y - 96);
  g.lineTo(x + 10, y - 96); g.quadraticCurveTo(x + 6, y - 40, x + 17, y); g.fill();
  line(7, p.lit('#6e4c3a'), [x, y - 62], [x + 34, y - 102]);
  for (const [dx, dy, dr, col] of [[4, 9, 3, '#3d7350'], [0, 0, 0, '#55925a'], [-7, -10, -11, '#7db164']])
    for (const l of LEAVES) { g.fillStyle = p.lit(col); const s = Math.sin(t * .8 + l.ph) * 2.2; blob(x + l.x + dx + s, y - 142 + l.y + dy, l.r + dr); }
}

function drawHut(p, h, t) {
  const y = groundY(160) + 6, lamp = (h > 4.65 && h < 5.3) || (h > 23.35 && h < 23.93) || (h > 19.6 && h < 19.61);
  if ((h > 4.7 && h < 7.5) || h > 23.4) for (let i = 0; i < 7; i++) { // kettle on
    const k = (t * .13 + i / 7) % 1; g.fillStyle = css(mix(p.cloud, p.mid, .3), .4 * (1 - k)); blob(131 + k * 46 + Math.sin(k * 7 + i) * 5, y - 112 - k * 88, 5 + k * 14);
  }
  g.fillStyle = p.lit('#8c5a4a'); g.fillRect(124, y - 112, 15, 40);
  g.fillStyle = p.lit('#4f8f98'); g.fillRect(104, y - 64, 116, 68);
  for (let x = 114; x < 220; x += 11) line(1.2, p.lit('#3f7a85'), [x, y - 62], [x, y + 3]);
  poly(p.lit('#d9694a'), [90, y - 60], [112, y - 98], [212, y - 98], [234, y - 60]);
  poly(p.lit('#b9523b'), [90, y - 60], [94, y - 67], [230, y - 67], [234, y - 60]);
  g.fillStyle = p.lit('#f6e6c8'); g.fillRect(178, y - 48, 28, 52); g.fillRect(122, y - 48, 36, 30);
  g.fillStyle = p.lit('#c98d4d'); g.fillRect(181, y - 45, 22, 49);
  g.fillStyle = p.lit('#40302c'); blob(199, y - 20, 1.7);
  g.fillStyle = lamp ? '#ffdc8a' : p.lit('#5b7d8c'); g.fillRect(125, y - 45, 30, 24);
  line(2, p.lit('#f6e6c8'), [140, y - 45], [140, y - 21]);
  if (lamp) glow(140, y - 33, 120, [255, 180, 80], .6);
}
function drawBench(p) {
  const y = groundY(640), w = p.lit('#a86e48'), d = p.lit('#7a4c36');
  line(4, d, [622, y - 17], [619, y + 2]); line(4, d, [662, y - 17], [665, y + 4]);
  line(5, w, [614, y - 17], [670, y - 17]); line(5, w, [616, y - 36], [667, y - 36]); line(4, d, [622, y - 36], [622, y - 17]); line(4, d, [661, y - 36], [661, y - 17]);
}
