// Things seen from the window. Each drawing gets the canvas, the point where it
// touches the ground, and E: { t, col (silhouette colour), day, pass (seconds since it was dead centre) }.
'use strict';

const TAU = Math.PI * 2;
const GLOW = {};
for (const [k, rgb] of Object.entries({ warm: '255,186,96', white: '226,234,255', red: '255,60,44', fire: '255,120,40', sun: '255,214,150', amber: '255,150,20' })) {
  const g = document.createElement('canvas'); g.width = g.height = 128;
  const x = g.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.12, `rgba(${rgb},.55)`);
  r.addColorStop(.4, `rgba(${rgb},.14)`); r.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = r; x.fillRect(0, 0, 128, 128); GLOW[k] = g;
}
function glow(c, x, y, r, kind = 'warm', a = 1) {
  const old = c.globalAlpha, op = c.globalCompositeOperation;
  c.globalAlpha = old * clamp(a); c.globalCompositeOperation = 'lighter';
  c.drawImage(GLOW[kind], x - r, y - r, r * 2, r * 2);
  c.globalAlpha = old; c.globalCompositeOperation = op;
}
const box = (c, x, y, w, h, f) => { if (f) c.fillStyle = f; c.fillRect(x, y, w, h); };
const disc = (c, x, y, r, f) => { if (f) c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const poly = (c, pts, f) => { if (f) c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
const line = (c, pts, w, s) => { if (s) c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };

// Trees append to the current path so a whole wood is one fill.
function addTree(c, kind, x, y, h) {
  if (kind === 0) {                                  // conifer
    for (let i = 0; i < 4; i++) {
      const b = y - h * (.1 + i * .2), w = h * (.23 - i * .045);
      c.moveTo(x - w, b); c.lineTo(x + w, b); c.lineTo(x, b - h * .32); c.closePath();
    }
    c.rect(x - h * .02, y - h * .12, h * .04, h * .16);
  } else if (kind === 1) {                           // broadleaf
    c.rect(x - h * .03, y - h * .42, h * .06, h * .46);
    for (const [dx, dy, r] of [[-.2, .5, .2], [.2, .52, .19], [0, .7, .25], [-.05, .5, .2]]) {
      c.moveTo(x + dx * h + r * h, y - dy * h); c.arc(x + dx * h, y - dy * h, r * h, 0, TAU);
    }
  } else {                                           // poplar
    c.moveTo(x + h * .11, y - h * .5); c.ellipse(x, y - h * .5, h * .11, h * .5, 0, 0, TAU);
  }
}
const trees = (c, col, list) => { c.fillStyle = col; c.beginPath(); for (const a of list) addTree(c, ...a); c.fill(); };

function house(c, x, y, w, h, col, lit, id) {
  box(c, x - w / 2, y - h, w, h + 14, col);
  poly(c, [[x - w * .58, y - h], [x + w * .58, y - h], [x + w * .3, y - h * 1.55], [x - w * .3, y - h * 1.55]]);
  box(c, x + w * .16, y - h * 1.8, w * .1, h * .5);
  for (let i = 0; i < 3; i++) if (hash(id * 7 + i, 41) < lit) {
    box(c, x - w * .36 + i * w * .27, y - h * .72, w * .15, h * .32, hash(id + i, 42) < .8 ? '#ffc873' : '#dfe6ff');
    glow(c, x - w * .28 + i * w * .27, y - h * .55, w * .5, 'warm', .3);
  }
}

// A person, feet at (x, y). arms: [near, far] hand offsets in units of height.
function person(c, x, y, h, o = {}) {
  const coat = o.coat || '#141a26', skin = o.skin || '#8c6550';
  const w = h * .13;
  line(c, [[x - w * .45, y], [x - w * .35, y - h * .4]], h * .07, '#0b0e15');
  line(c, [[x + w * .45, y], [x + w * .35, y - h * .4]], h * .07, '#0b0e15');
  c.fillStyle = coat; c.beginPath();
  c.moveTo(x - w * 1.05, y - h * .3); c.quadraticCurveTo(x - w * 1.1, y - h * .8, x - w * .45, y - h * .83);
  c.lineTo(x + w * .45, y - h * .83); c.quadraticCurveTo(x + w * 1.1, y - h * .8, x + w * 1.05, y - h * .3);
  c.closePath(); c.fill();
  for (const a of o.arms || [[-.13, .42], [.13, .42]]) {
    const s = Math.sign(a[0]) || 1;
    line(c, [[x + s * w * .75, y - h * .76], [x + (a[0] * .5 + s * .08) * h, y - h * (a[1] * .5 + .3)], [x + a[0] * h, y - h * a[1]]], h * .062, coat);
    disc(c, x + a[0] * h, y - h * a[1], h * .028, skin);
  }
  disc(c, x, y - h * .915, h * .072, skin);
  c.fillStyle = o.hair || '#17100d'; c.beginPath(); c.arc(x, y - h * .93, h * .076, Math.PI * .95, TAU * 1.03); c.fill();
  if (o.cap) { box(c, x - h * .085, y - h * .985, h * .17, h * .045, o.cap); box(c, x - h * .11, y - h * .95, h * .13, h * .016); }
}

const DRAW = {
  wheel(c, x, y, E) {
    const r = 60, cy = y - 72;
    line(c, [[x - 26, y + 4], [x, cy], [x + 26, y + 4]], 3, E.col);
    c.strokeStyle = E.col; c.lineWidth = 2; c.beginPath(); c.arc(x, cy, r, 0, TAU); c.stroke();
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + E.t * .22, px = x + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      line(c, [[x, cy], [px, py]], 1, E.col);
      const k = ['#ff8f6b', '#ffd98a', '#8fd6c8'][i % 3];
      disc(c, px, py, 2.4, k); disc(c, x + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, 1.2, k);
      glow(c, px, py, 13, i % 3 ? 'warm' : 'red', .35);
    }
    glow(c, x, cy, 110, 'warm', .3);
    for (const [d, k] of [[-96, '#b0563f'], [-66, '#c9a45c'], [62, '#5b8a80'], [98, '#b0563f']]) {
      box(c, x + d - 11, y - 11, 22, 16, k); poly(c, [[x + d - 15, y - 11], [x + d + 15, y - 11], [x + d, y - 25]], '#d8c8a0');
      glow(c, x + d, y - 8, 28, 'warm', .5);
    }
  },
  trombone(c, x, y, E) {
    box(c, x - 34, y - 150, 68, 170, '#0d1018'); poly(c, [[x - 40, y - 150], [x + 40, y - 150], [x + 24, y - 172], [x - 24, y - 172]]);
    for (let r = 1; r < 5; r++) for (let k = -1; k < 2; k++) box(c, x + k * 20 - 5, y - 146 + r * 29, 10, 15, '#1b2130');
    glow(c, x, y - 131, 70, 'warm', .8); box(c, x - 17, y - 143, 34, 25, '#ffcf7d');
    const s = (Math.sin(E.t * 1.7) + Math.sin(E.t * 2.9)) * 2.4;
    disc(c, x - 7, y - 134, 3.4, '#2b1a12'); poly(c, [[x - 12, y - 118], [x - 2, y - 118], [x - 4, y - 130], [x - 10, y - 130]]);
    line(c, [[x - 4, y - 132], [x + 8 + s, y - 130]], 1.5, '#7a4a12'); line(c, [[x + 1, y - 133], [x + 1, y - 136], [x - 13, y - 137]], 1, '#7a4a12');
  },
  tractor(c, x, y, E) {
    x += E.t * 3 % 40; y += 3;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(x + 20, 0, x + 150, 0); g.addColorStop(0, 'rgba(255,225,160,.5)'); g.addColorStop(1, 'rgba(255,225,160,0)');
    poly(c, [[x + 20, y - 17], [x + 150, y - 34], [x + 150, y + 10]], g); c.restore();
    box(c, x - 18, y - 22, 38, 13, '#5e2119'); box(c, x - 17, y - 40, 19, 20, '#181519'); box(c, x - 14, y - 37, 13, 11, '#d8b375');
    line(c, [[x + 11, y - 22], [x + 11, y - 34]], 2, '#111');
    disc(c, x - 11, y - 9, 11, '#090b10'); disc(c, x + 14, y - 5, 7); line(c, [[x - 20, y - 8], [x - 38, y - 2]], 3, '#090b10');
    glow(c, x + 21, y - 17, 22, 'white', .9);
    for (let i = 0; i < 9; i++) {
      const gx = x - 48 - i * 11 + Math.sin(E.t + i * 2) * 8, gy = y - 14 - hash(i, 7) * 36 + Math.sin(E.t * 1.4 + i) * 5, f = Math.sin(E.t * 9 + i) * 2.5;
      line(c, [[gx - 4, gy - f], [gx, gy], [gx + 4, gy - f]], 1.3, '#c6cfdd');
    }
  },
  bonfire(c, x, y, E) {
    const f = .8 + .2 * Math.sin(E.t * 11) * Math.sin(E.t * 7.3);
    glow(c, x, y - 12, 190, 'fire', .75 * f); glow(c, x, y - 14, 60, 'warm', f);
    for (let i = 0; i < 5; i++) {
      const h = 22 + 13 * Math.sin(E.t * 8 + i * 2.1), d = (i - 2) * 5;
      poly(c, [[x + d - 6, y], [x + d + 6, y], [x + d + Math.sin(E.t * 5 + i) * 4, y - h]], i % 2 ? '#ff9a3c' : '#ffd36e');
    }
    line(c, [[x - 13, y + 1], [x + 12, y - 4]], 3, '#1a0f0a'); line(c, [[x + 13, y + 1], [x - 12, y - 4]], 3);
    for (let i = 0; i < 8; i++) { const u = (E.t * .4 + i / 8) % 1; disc(c, x + Math.sin(i * 9 + u * 5) * 13, y - 20 - u * 75, 1.1, `rgba(255,170,80,${1 - u})`); }
    const o = { coat: '#1c1210' }, wave = Math.sin(E.t * 7) * .07;
    person(c, x - 50, y + 3, 36, o); person(c, x - 30, y + 2, 33, o); person(c, x + 33, y + 2, 35, o);
    person(c, x + 54, y + 3, 37, { coat: '#1c1210', arms: [[-.13, .42], [.17 + wave, 1.1]] });
  },
  deer(c, x, y, E) {
    const one = (x, y, s, up, horn) => {
      const col = '#33291f';
      for (const d of [-20, -14, 12, 18]) line(c, [[x + d * s, y - 27 * s], [x + d * s + 1, y + 3]], 3 * s, col);
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y - 35 * s, 25 * s, 12 * s, 0, 0, TAU); c.fill();
      const hx = x + 33 * s, hy = up ? y - 70 * s : y - 12 * s;
      line(c, [[x + 18 * s, y - 38 * s], [hx - 3 * s, hy + (up ? 5 : -5) * s]], 9 * s, col);
      c.beginPath(); c.ellipse(hx + 3 * s, hy, 9 * s, 5 * s, .25, 0, TAU); c.fill();
      line(c, [[hx - 3 * s, hy - 3 * s], [hx - 10 * s, hy - 10 * s]], 3 * s);
      disc(c, x - 25 * s, y - 38 * s, 4 * s, '#8f8474');
      if (horn) for (const k of [-1, 1]) line(c, [[hx, hy - 4 * s], [hx + k * 9 * s, hy - 18 * s], [hx + k * 6 * s, hy - 31 * s]], 2 * s, '#5c4d3c');
      if (up) { disc(c, hx + 5 * s, hy - 1, 1.6 * s, '#eaffd8'); glow(c, hx + 5 * s, hy - 1, 10 * s, 'white', .8); }
    };
    glow(c, x, y - 40, 170, 'white', .22);
    one(x - 80, y, .9, false); one(x + 5, y - 3, 1.12, true, true); one(x + 92, y + 2, .85, E.pass > -.7);
  },
  cabin(c, x, y, E) {
    for (let i = 0; i < 12; i++) { const u = (i / 12 + E.t * .05) % 1; disc(c, x + 19 + u * 42 + Math.sin(u * 9 + E.t) * 4, y - 58 - u * 85, 4 + u * 13, `rgba(150,160,185,${.17 * (1 - u)})`); }
    box(c, x - 36, y - 30, 72, 38, '#1d1310'); poly(c, [[x - 45, y - 28], [x + 45, y - 28], [x, y - 58]], '#120d10'); box(c, x + 15, y - 60, 8, 20);
    glow(c, x - 12, y - 15, 90, 'warm', .8); box(c, x - 23, y - 23, 20, 14, '#ffc065'); line(c, [[x - 13, y - 23], [x - 13, y - 9]], 1.3, '#1d1310'); box(c, x + 8, y - 24, 12, 27, '#3a2318');
    c.strokeStyle = '#8b97a8'; c.lineWidth = 1.2; for (const d of [44, 60]) { c.beginPath(); c.arc(x + d, y - 3, 6.5, 0, TAU); c.stroke(); }
    line(c, [[x + 44, y - 3], [x + 49, y - 13], [x + 58, y - 13], [x + 52, y - 3], [x + 49, y - 13]], 1.2); line(c, [[x + 60, y - 3], [x + 57, y - 17], [x + 61, y - 18]], 1.2);
  },
  rowboat(c, x, y, E) {
    y = 398 + Math.sin(E.t * 1.1) * 1.2;
    glow(c, x + 14, y - 13, 70, 'warm', .9);
    for (let i = 0; i < 7; i++) box(c, x + 14 - (8 - i) + Math.sin(E.t * 2 + i * 1.7) * 3, y + 5 + i * 5, 15 - i * 1.6, 1.3, `rgba(255,196,110,${.6 - i * .075})`);
    c.fillStyle = '#07090f'; c.beginPath(); c.moveTo(x - 25, y - 5); c.quadraticCurveTo(x, y + 9, x + 25, y - 6); c.lineTo(x + 20, y + 3); c.quadraticCurveTo(x, y + 8, x - 20, y + 3); c.fill();
    poly(c, [[x - 11, y], [x + 1, y], [x - 2, y - 15], [x - 8, y - 15]]); disc(c, x - 5, y - 18, 3.6);
    line(c, [[x - 3, y - 11], [x + 6, y - 7]], 2, '#07090f'); line(c, [[x - 6, y - 8], [x - 34, y - 26]], .9); line(c, [[x - 34, y - 26], [x - 37, y + 4]], .4, '#8894ab');
    line(c, [[x + 14, y - 1], [x + 14, y - 13]], 1.2, '#07090f'); disc(c, x + 14, y - 13, 2.3, '#ffe2a6');
  },
  island(c, x, y, E) {
    y = 384; c.fillStyle = E.col; c.beginPath(); c.ellipse(x, y + 3, 82, 13, 0, Math.PI, TAU); c.fill(); box(c, x - 82, y + 2, 164, 2);
    trees(c, E.col, [[0, x - 48, y - 5, 42], [0, x - 34, y - 7, 54], [0, x + 40, y - 6, 48], [1, x + 56, y - 3, 30]]);
    house(c, x, y - 8, 30, 17, '#0b0e16', 0, 5); box(c, x - 9, y - 20, 6, 6, '#ffd385'); glow(c, x - 6, y - 17, 38, 'warm', .8);
    for (let i = 0; i < 6; i++) box(c, x - 11 + Math.sin(E.t * 1.8 + i * 2) * 3, y + 8 + i * 5, 11 - i, 1.2, `rgba(255,200,120,${.5 - i * .07})`);
    line(c, [[x + 22, y + 2], [x + 22, y + 8], [x + 42, y + 8]], 1.4, E.col);
  },
  train(c, x, y, E) {
    y = 338;
    box(c, x - 640, y, 1280, 5, E.col); for (let i = -16; i <= 16; i++) { box(c, x + i * 40 - 3, y, 6, 70); }
    c.lineWidth = 4; c.strokeStyle = E.col; c.beginPath(); for (let i = -16; i < 16; i++) { c.moveTo(x + i * 40 + 3, y + 21); c.arc(x + i * 40 + 20, y + 21, 17, Math.PI, 0); } c.stroke();
    const tx = x - E.pass * 44 - 130;
    for (let k = 0; k < 8; k++) {
      const cx = tx + k * 36; box(c, cx, y - 11, 34, 10, '#10131d');
      if (k) for (let w = 0; w < 5; w++) box(c, cx + 3 + w * 6, y - 9, 4, 4, '#ffd48a'); else glow(c, cx, y - 5, 30, 'white', 1);
      if (k) glow(c, cx + 17, y - 6, 26, 'warm', .35);
    }
  },
  observatory(c, x, y, E) {
    y += 4; box(c, x - 32, y - 24, 64, 36, '#28304a'); c.beginPath(); c.arc(x, y - 24, 31, Math.PI, 0); c.fillStyle = '#4a5676'; c.fill();
    c.save(); c.translate(x, y - 24); c.rotate(.5); box(c, -5, -32, 10, 30, '#ff9d6a'); line(c, [[0, -18], [0, -39]], 5, '#10131d'); c.restore();
    glow(c, x + 14, y - 48, 44, 'red', .5); box(c, x - 58, y - 11, 27, 18, '#1c2236'); box(c, x - 50, y - 6, 6, 5, '#ffd48a'); glow(c, x - 47, y - 4, 24, 'warm', .6);
  },
  stones(c, x, y, E) {
    glow(c, x, y - 20, 190, 'white', .2);
    [[-88, 30, 12], [-62, 42, 14], [-31, 47, 13], [3, 52, 16], [35, 45, 12], [60, 37, 15], [83, 27, 11]].forEach(([d, h, w], i) =>
      poly(c, [[x + d - w / 2, y + 5], [x + d + w / 2, y + 5], [x + d + w * .38, y - h + i % 3 * 4], [x + d - w * .3, y - h]], i % 2 ? '#10141d' : '#171c28'));
    const X = x + 142; c.fillStyle = '#262d3d'; c.beginPath(); c.roundRect(X - 28, y - 14, 56, 13, 4); c.fill();
    poly(c, [[X - 17, y - 13], [X + 16, y - 13], [X + 9, y - 25], [X - 11, y - 25]]); poly(c, [[X - 13, y - 14], [X + 12, y - 14], [X + 7, y - 23], [X - 9, y - 23]], '#4b566c');
    disc(c, X - 16, y - 1, 5.5, '#07090e'); disc(c, X + 16, y - 1, 5.5);
    if (E.t % .9 < .5) { disc(c, X - 27, y - 9, 2, '#ffbf4d'); glow(c, X - 27, y - 9, 36, 'amber', 1); }
  },
  mast(c, x, y, E) {
    const h = 205; line(c, [[x - 6, y + 4], [x - 1, y - h], [x + 1, y - h], [x + 6, y + 4]], 1.3, E.col);
    for (let i = 0; i < 18; i++) { const u = i / 18, v = (i + 1) / 18; line(c, [[x - 6 * (1 - u), y - h * u], [x + 6 * (1 - v), y - h * v]], .7); }
    line(c, [[x - 85, y + 6], [x, y - h * .9], [x + 85, y + 6]], .5); line(c, [[x, y - h], [x, y - h - 18]], 1);
    const a = .5 + .5 * Math.sin(E.t * 2.4);
    for (const u of [1.08, .68, .34]) { disc(c, x, y - h * u, 1.9, `rgba(255,90,70,${.35 + a * .65})`); glow(c, x, y - h * u, 32, 'red', a); }
  },
  boats(c, x, y, E) {
    for (let i = 0; i < 4; i++) {
      const X = x - 135 + i * 82 + E.t % 60 * .4, Y = 376 + i % 2 * 5 + Math.sin(E.t + i) * 1.3;
      poly(c, [[X - 17, Y - 6], [X + 21, Y - 9], [X + 14, Y + 3], [X - 14, Y + 3]], '#1b2231'); box(c, X - 10, Y - 16, 11, 11, '#39445a'); box(c, X - 7, Y - 14, 6, 4, '#ffdc9c');
      line(c, [[X + 5, Y - 6], [X + 5, Y - 28], [X + 16, Y - 9]], 1, '#1b2231'); glow(c, X + 5, Y - 28, 18, 'white', .9 - E.day * .4); glow(c, X - 4, Y - 12, 22, 'warm', .6);
      box(c, X - 4 + Math.sin(E.t * 2 + i) * 2, Y + 7, 9, 1, 'rgba(255,220,160,.5)'); box(c, X - 2, Y + 12, 6, 1);
    }
  },
  lighthouse(c, x, y, E) {
    y = 385; c.fillStyle = '#1a2230'; c.beginPath(); c.moveTo(x - 80, y + 5); c.lineTo(x - 48, y - 9); c.lineTo(x - 16, y - 15); c.lineTo(x + 24, y - 12); c.lineTo(x + 52, y - 3); c.lineTo(x + 76, y + 5); c.fill();
    const a = E.t * .9, s = Math.cos(a), top = y - 100;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const k of [1, -1]) {
      const L = 420 * s * k, g = c.createLinearGradient(x, 0, x + L || 1, 0), v = .42 * (1 - E.day * .55);
      g.addColorStop(0, `rgba(255,238,190,${v})`); g.addColorStop(1, 'rgba(255,238,190,0)');
      poly(c, [[x, top - 2], [x + L, top - 25], [x + L, top + 25], [x, top + 2]], g);
    }
    c.restore();
    poly(c, [[x - 10, y - 12], [x + 10, y - 12], [x + 6, y - 92], [x - 6, y - 92]], '#d3cdc4');
    poly(c, [[x - 8.8, y - 34], [x + 8.8, y - 34], [x + 7.7, y - 56], [x - 7.7, y - 56]], '#a84438'); box(c, x - 9, y - 94, 18, 3, '#20242e');
    box(c, x - 5, y - 105, 10, 11, '#fff0c4'); poly(c, [[x - 7, y - 105], [x + 7, y - 105], [x, y - 114]], '#20242e'); glow(c, x, top, 60, 'sun', .6 + .4 * Math.abs(Math.sin(a)));
    box(c, x + 14, y - 23, 24, 12, '#d3cdc4'); poly(c, [[x + 11, y - 23], [x + 41, y - 23], [x + 26, y - 33]], '#5d3a37');
  },
};

// Platform scenes, feet at (x, y).
const SCENE = {
  guard(c, x, y, E) { person(c, x, y, 92, { coat: '#1d2c4a', cap: '#1d2c4a', arms: [[-.12, .42], [.1, .6]] }); disc(c, x + 9, y - 56, 3, '#e8d9a6'); },
  cello(c, x, y) {
    person(c, x, y, 88, { coat: '#6a2b33', hair: '#53301f', arms: [[-.13, .42], [.24, .7]] });
    c.fillStyle = '#2e1c17'; c.beginPath(); c.ellipse(x + 30, y - 21, 15, 20, 0, 0, TAU); c.ellipse(x + 30, y - 47, 11, 14, 0, 0, TAU); c.fill(); box(c, x + 26, y - 84, 8, 30); line(c, [[x + 24, y - 34], [x + 36, y - 34]], 1.5, '#8a6a3c');
  },
  dog(c, x, y, E) {
    person(c, x, y, 92, { coat: '#3d4a3a', arms: [[-.13, .42], [.17, .44]] });
    const X = x + 44; for (const d of [-13, -8, 9, 14]) line(c, [[X + d, y - 17], [X + d, y]], 4, '#a87d4a');
    c.beginPath(); c.ellipse(X, y - 22, 19, 8, 0, 0, TAU); c.fillStyle = '#a87d4a'; c.fill(); line(c, [[X + 14, y - 25], [X + 21, y - 36]], 8); disc(c, X + 24, y - 38, 7); box(c, X + 27, y - 40, 10, 6); poly(c, [[X + 17, y - 42], [X + 23, y - 45], [X + 17, y - 31]], '#6d4d2a');
    line(c, [[X - 17, y - 25], [X - 27, y - 36 + Math.sin(E.t * 16) * 6]], 4, '#a87d4a'); line(c, [[x + 16, y - 40], [X + 16, y - 30]], 1, '#c9b48a');
  },
  umbrella(c, x, y) {
    person(c, x, y, 88, { coat: '#2f3448', arms: [[-.13, .42], [.13, .68]] }); line(c, [[x + 12, y - 52], [x + 12, y - 122]], 2, '#191512');
    c.fillStyle = '#b98a2e'; c.beginPath(); c.arc(x + 12, y - 96, 58, Math.PI * 1.04, Math.PI * 1.96);
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(x + 54 - i * 28, y - 113, x + 40 - i * 28, y - 103); c.fill();
  },
  suitcase(c, x, y) {
    c.fillStyle = '#7c4a2c'; c.beginPath(); c.roundRect(x - 24, y - 31, 46, 31, 4); c.fill(); box(c, x - 15, y - 31, 4, 31, '#4d2c1a'); box(c, x + 9, y - 31, 4, 31);
    line(c, [[x - 2, y - 35], [x + 22, y - 35], [x + 24, y - 1]], 9, '#12151f'); c.fillStyle = '#4b6272'; c.beginPath(); c.roundRect(x - 13, y - 74, 24, 43, 9); c.fill();
    disc(c, x + 2, y - 82, 7, '#8c6550'); c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(x + 1, y - 84, 7.5, Math.PI * .8, TAU); c.fill();
    line(c, [[x + 4, y - 66], [x + 11, y - 52], [x + 23, y - 57]], 6, '#4b6272'); poly(c, [[x + 18, y - 58], [x + 28, y - 68], [x + 38, y - 60], [x + 28, y - 54]], '#efe4c8');
  },
  balloon(c, x, y, E) {
    person(c, x, y, 58, { coat: '#b8862c', arms: [[-.13, .42], [.17, .85]] });
    const X = x + 18 + Math.sin(E.t * .9) * 7, Y = y - 142 + Math.sin(E.t * 1.3) * 3; c.strokeStyle = '#cfc6b2'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 10, y - 49); c.quadraticCurveTo(x + 9, y - 88, X, Y + 26); c.stroke();
    c.fillStyle = '#c8473b'; c.beginPath(); c.ellipse(X, Y, 20, 25, 0, 0, TAU); c.fill(); poly(c, [[X - 4, Y + 30], [X + 4, Y + 30], [X, Y + 23]]); c.fillStyle = '#ffffff40'; c.beginPath(); c.ellipse(X - 7, Y - 9, 4, 8, .5, 0, TAU); c.fill();
  },
  ladder(c, x, y) {
    for (const d of [-62, 62]) person(c, x + d, y, 90, { coat: '#27405a', cap: '#27405a', arms: [[-.13, .52], [.13, .52]] });
    for (const d of [0, 13]) line(c, [[x - 108, y - 51 + d], [x + 108, y - 51 + d]], 3, '#b08a55'); for (let i = -6; i <= 6; i++) line(c, [[x + i * 16, y - 51], [x + i * 16, y - 38]], 2.4);
  },
  lemon(c, x, y) {
    person(c, x, y, 92, { coat: '#4a3a52', arms: [[.17, .52], [.25, .5]] }); poly(c, [[x + 12, y - 58], [x + 38, y - 58], [x + 34, y - 36], [x + 16, y - 36]], '#a8573a');
    line(c, [[x + 25, y - 58], [x + 25, y - 82]], 3, '#4a3420'); for (const [a, b, r] of [[-11, 88, 12], [11, 90, 12], [0, 103, 14], [0, 86, 11]]) disc(c, x + 25 + a, y - b, r, '#3c6340');
    for (const [a, b] of [[-14, 84], [-3, 99], [9, 106], [14, 86], [2, 82]]) disc(c, x + 25 + a, y - b, 3.6, '#f4cf45');
  },
  hug(c, x, y) {
    person(c, x - 7, y, 92, { coat: '#54333a', hair: '#1a1310', arms: [[.17, .66], [.16, .56]] }); person(c, x + 9, y, 85, { coat: '#34506a', hair: '#6d4424', arms: [[-.24, .74], [-.22, .62]] });
    line(c, [[x - 10, y - 69], [x + 19, y - 58]], 6, '#54333a'); disc(c, x + 20, y - 57, 2.8, '#8c6550');
  },
  moth() {},
  gulls(c, x, y, E) {
    for (let i = 0; i < 4; i++) { const X = x - 80 + i * 47 + hash(i, 5) * 18, k = i % 2 ? 1 : -1; c.fillStyle = '#eceae2'; c.beginPath(); c.ellipse(X, y - 13, 12, 6.5, -.1 * k, 0, TAU); c.fill(); disc(c, X + 10 * k, y - 21, 4.8); poly(c, [[X - 16 * k, y - 15], [X + 5 * k, y - 18], [X - 4 * k, y - 10]], '#8e98a6'); poly(c, [[X + 14 * k, y - 22], [X + 20 * k, y - 20], [X + 14 * k, y - 19]], '#e0952f'); line(c, [[X, y - 7], [X, y]], 1.5, '#e0952f'); }
  },
};
