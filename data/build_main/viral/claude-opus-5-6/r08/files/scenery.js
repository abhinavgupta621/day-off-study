'use strict';
// Drawing the country. Virtual units: the window is always 900 tall.
const HOR = 470;
const V = { g: null, W: 1600, pos: 0, hour: 16.6, T: 0, hits: [], sights: [], speed: 0 };
const F = [.012, .035, .08, .2, .45, 1];          // parallax per layer
const DEPTH = [.7, .54, .36, .19, .07, 0];         // how much air is in the way

const toX = (lx, f) => lx - V.pos * f + V.W / 2;
const firstLx = f => V.pos * f - V.W / 2;

function setLight(p) {
  const s = skyAt(V.hour), a = s.amb, grey = v => { const l = (v[0] + v[1] + v[2]) / 3; return [l * .93, l * .98, l * 1.06]; };
  const over = clamp((p.cloud - .6) * 2) * .8;
  V.amb = mix(a, mix([0, 0, 0], a, .8), over);
  V.top = mix(s.top, mix(grey(s.mid), s.top, .35), over);
  V.mid = mix(s.mid, grey(s.mid), over);
  V.hor = mix(s.hor, grey(s.hor), over);
  V.haze = mix(V.hor, V.mid, .35);
  V.dark = clamp((.72 - (a[0] + a[1] + a[2]) / 3) / .45);
  V.mist = p.mist;
}
function lit(c, d = 0) {
  const a = V.amb, k = clamp(d * (1 + V.mist * .5));
  return mix([c[0] * a[0], c[1] * a[1], c[2] * a[2]], V.haze, k);
}
const ink = (c, d) => rgb(lit(c, d));
function glow(x, y, r, c, a) {
  if (a < .01) return;
  const g = V.g, q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, rgb(c, a)); q.addColorStop(.15, rgb(c, a * .55)); q.addColorStop(.35, rgb(c, a * .24)); q.addColorStop(.65, rgb(c, a * .06)); q.addColorStop(1, rgb(c, 0));
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
function poly(pts, fill) {
  const g = V.g; g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath(); g.fillStyle = fill; g.fill();
}
function blob(list, fill) {
  const g = V.g; g.beginPath();
  for (const [x, y, rx, ry = rx] of list) { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, 7); }
  g.fillStyle = fill; g.fill();
}

// Height of the ground, as a screen y, for each layer
function topY(L, lx, p) {
  switch (L) {
    case 0: return HOR - p.mt * (45 + 270 * ridge(lx / 430, 11)) - p.hill * 34 * fbm(lx / 260, 14) + p.water * 40;
    case 1: return HOR + 8 - p.hill * (14 + 70 * fbm(lx / 380, 21)) - p.mt * (20 + 130 * ridge(lx / 520, 24)) + p.water * 44;
    case 2: return 512 - p.hill * 66 * fbm(lx / 460, 31) - p.mt * 40 * fbm(lx / 300, 34) + p.water * 96;
    case 3: return 566 - p.hill * 36 * fbm(lx / 620, 41) + p.water * 40;
    case 4: return 664 - 34 * fbm(lx / 800, 51) + p.water * 14;
    default: return 796 - 16 * fbm(lx / 500, 61);
  }
}

function drawSky(p) {
  const g = V.g, W = V.W, h = V.hour;
  const q = g.createLinearGradient(0, 0, 0, HOR);
  q.addColorStop(0, rgb(V.top)); q.addColorStop(.58, rgb(V.mid)); q.addColorStop(1, rgb(V.hor));
  g.fillStyle = q; g.fillRect(0, 0, W, HOR + 6);
  const clear = 1 - clamp((p.cloud - .45) * 1.8);
  const st = clamp((V.dark - .65) * 3) * clear;
  if (st > .02) {
    for (let i = 0; i < 230; i++) {
      const x = hash(i, 701) * 2600, y = Math.pow(hash(i, 702), 1.3) * 440, b = hash(i, 703);
      if (x > W) continue;
      g.fillStyle = rgb([225, 232, 255], st * (.25 + .75 * b) * (.8 + .2 * Math.sin(V.T * (1 + b) + i)) * (1 - y / 520));
      const s = b > .93 ? 3.2 : 1 + b * 1.3; g.fillRect(x, y, s, s);
    }
  }
  // sun and moon share one arc, twelve hours apart
  const arc = t => [W * (.9 - .8 * t), HOR + 26 - Math.sin(t * Math.PI) * 390];
  V.lum = null;
  const sunT = (h - 5.7) / 13.2, moonT = ((h - 18.6 + 24) % 24) / 11.6;
  if (sunT > 0 && sunT < 1) {
    const [x, y] = arc(sunT), low = 1 - Math.sin(sunT * Math.PI), c = mix([255, 250, 225], [255, 190, 120], smooth(low * 1.3));
    const a = .15 + .85 * clear;
    glow(x, y, 340, c, .5 * a);
    g.save(); g.beginPath(); g.rect(0, 0, W, HOR); g.clip(); blob([[x, y, 30 + low * 12]], rgb(c, a)); g.restore();
    V.lum = { x, c, a };
  } else if (moonT < 1) {
    const [x, y] = arc(moonT), a = .12 + .88 * clear;
    glow(x, y, 230, [150, 170, 220], .3 * a);
    g.save(); g.beginPath(); g.rect(0, 0, W, HOR); g.clip();
    blob([[x, y, 25]], rgb([238, 236, 220], a));
    blob([[x - 7, y - 5, 5], [x + 8, y + 6, 7], [x + 5, y - 11, 3.5]], rgb([196, 198, 196], a * .7)); g.restore();
    V.lum = { x, c: [215, 222, 240], a: a * .8 };
    if (y < HOR - 20 && clear > .4) V.hits.push({ type: 'moon', key: 'moon', x, y, r: 34 });
  }
  // clouds
  for (let band = 0; band < 3; band++) {
    const f = .006 + band * .005, cw = 520 - band * 90, drift = V.T * (1.5 + band), l0 = firstLx(f) + drift;
    for (let c = Math.floor(l0 / cw) - 1; c * cw < l0 + W + 400; c++) {
      if (hash(c, 720 + band) > p.cloud * .95) continue;
      const x = (c + hash(c, 725 + band)) * cw - l0, y = 400 - band * 125 - hash(c, 730 + band) * 90, s = (.55 + band * .32) * (.7 + hash(c, 735) * .8), L = [];
      const n = 4 + Math.floor(hash(c, 736) * 4);
      for (let k = 0; k < n; k++) {
        const u = (k / (n - 1)) * 2 - 1;
        L.push([x + u * 130 * s, y - (1 - u * u) * 20 * s * hash(c * 9 + k, 740), (44 + 34 * hash(c * 9 + k, 741)) * s, (9 + 20 * (1 - u * u) * hash(c * 9 + k, 742)) * s]);
      }
      L.push([x, y + 5 * s, 165 * s, 9 * s]);
      const under = mix(V.mid, V.hor, .35 + .4 * (y / 450)), body = mix(under, [255 * V.amb[0], 250 * V.amb[1], 246 * V.amb[2]], .5);
      blob(L.map(e => [e[0], e[1] + 7 * s, e[2] * .96, e[3]]), rgb(mix(under, V.top, .3), .5));
      blob(L, rgb(body, .82));
    }
  }
}

function drawWater() {
  const g = V.g, W = V.W, q = g.createLinearGradient(0, HOR, 0, HOR + 160);
  const deep = lit([52, 112, 128], .12);
  q.addColorStop(0, rgb(mix(V.hor, deep, .3))); q.addColorStop(1, rgb(mix(V.mid, deep, .72)));
  g.fillStyle = q; g.fillRect(0, HOR, W, 190);
  for (let r = 0; r < 15; r++) {
    const y = HOR + 4 + r * r * .7, f = .02 + r * .008, cw = 90 + r * 22, l0 = firstLx(f);
    g.fillStyle = rgb(mix(V.hor, [255, 255, 255], .25), .2);
    for (let c = Math.floor(l0 / cw) - 1; c * cw < l0 + W; c++) {
      const w = (16 + 44 * hash(c, 760 + r)) * (.5 + .5 * Math.sin(V.T * .9 + c * 2.1 + r));
      if (w > 4) g.fillRect((c + hash(c, 780 + r)) * cw - l0, y, w, 1 + r * .13);
    }
    if (V.lum) {
      g.fillStyle = rgb(V.lum.c, .55 * V.lum.a);
      for (let k = 0; k < 4; k++) {
        const w = (10 + r * 3) * (.4 + .6 * Math.abs(Math.sin(V.T * 1.1 + k * 1.9 + r * 2.4)));
        g.fillRect(V.lum.x + (hash(r * 7 + k, 790) - .5) * (30 + r * 11) - w / 2, y, w, 1.4 + r * .16);
      }
    }
  }
}

function drawLand(L) {
  const g = V.g, W = V.W, f = F[L], l0 = firstLx(f), step = L < 2 ? 9 : 16, d = DEPTH[L];
  const pts = [], P = [];
  for (let lx = Math.floor(l0 / step) * step; lx < l0 + W + step * 2; lx += step) {
    const p = country(lx / f); let y = topY(L, lx, p);
    if (L < 2) y = Math.min(y, HOR + 1);
    pts.push([lx - l0, y, lx]); P.push(p);
  }
  const bottom = L < 2 ? HOR + 1 : L < 5 ? topY(L + 1, 0, P[0]) + 90 : 902;
  // the ground colour changes along the layer as one country gives way to the next
  const q = g.createLinearGradient(0, 0, W, 0), dark = [.74, .8, .9, 1, .94, .7][L];
  for (let k = 0; k <= 6; k++) {
    const p = P[Math.min(P.length - 1, Math.floor(k / 6 * (P.length - 1)))];
    let c = p.ground;
    if (L === 0) c = mix(c, [92, 104, 132], .75);
    if (L === 1) c = mix(c, [84, 110, 110], .45 + .3 * p.mt);
    c = mix(c, [206, 142, 70], p.autumn * .3 * (L > 1 ? 1 : .4));
    if (L > 1) c = mix(c, [232, 238, 246], p.snow * .86);
    q.addColorStop(k / 6, rgb(lit([c[0] * dark, c[1] * dark, c[2] * dark], d)));
  }
  g.beginPath(); g.moveTo(pts[0][0], bottom);
  for (const a of pts) g.lineTo(a[0], a[1]);
  g.lineTo(pts[pts.length - 1][0], bottom); g.closePath(); g.fillStyle = q; g.fill();

  if (L < 2) { // snow lying on the high ground
    const line = L ? 345 : 322;
    const cap = []; g.beginPath();
    const close = () => { if (cap.length > 1) { cap.forEach((c, i) => i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1])); for (let i = cap.length; i--;) g.lineTo(cap[i][0], cap[i][2]); g.closePath(); } cap.length = 0; };
    for (let i = 0; i < pts.length; i++) {
      const [x, y, lx] = pts[i], sl = line - (1 - P[i].mt) * 90 + P[i].snow * 60;
      if (y < sl) cap.push([x, y, y + (sl - y) * (.22 + .78 * Math.abs(noise(lx / 40, 15) * 2 - 1))]); else close();
    }
    close(); g.fillStyle = ink([238, 242, 250], d * .72); g.fill();
  }
  if (L === 2 || L === 3) fields(L, f, l0, d);
  // air gathering at the foot of the layer
  if (L < 4) {
    const y0 = L < 2 ? HOR - 120 : HOR + (L - 2) * 60, y1 = L < 2 ? HOR + 2 : y0 + 130, m = g.createLinearGradient(0, y0, 0, y1), a = (L < 2 ? .5 : .1) + V.mist * .4;
    m.addColorStop(0, rgb(V.haze, 0)); m.addColorStop(1, rgb(V.haze, clamp(a, 0, .85)));
    if (L < 2) { g.save(); g.beginPath(); g.moveTo(pts[0][0], HOR + 1); for (const a of pts) g.lineTo(a[0], a[1]); g.lineTo(pts[pts.length - 1][0], HOR + 1); g.clip(); g.fillStyle = m; g.fillRect(0, y0, W, y1 - y0); g.restore(); }
    else if (V.mist > .3) V.fog = [m, y0, y1];
  }
}
const CROPS = [[214, 186, 92], [122, 158, 74], [146, 104, 72], [168, 184, 92], [226, 204, 128], [98, 136, 70]];
function fields(L, f, l0, d) {
  const g = V.g, cw = L === 2 ? 150 : 330, H = L === 2 ? 70 : 120, lean = L === 2 ? 60 : 150;
  for (let c = Math.floor(l0 / cw) - 2; c * cw < l0 + V.W + cw; c++) {
    const x0 = (c + hash(c, 800 + L) * .5) * cw, x1 = (c + 1 + hash(c + 1, 800 + L) * .5) * cw, p = country((x0 + x1) / 2 / f);
    const a = p.field * (1 - p.snow) * .8; if (a < .06) continue;
    const y = lx => topY(L, lx, p) + 1, col = CROPS[Math.floor(hash(c, 805 + L) * 6)], w = x1 - x0, k = -lean * .6;
    g.beginPath(); g.moveTo(x0 - l0, y(x0));
    for (let s = 1; s <= 6; s++) g.lineTo(x0 + w * s / 6 - l0, y(x0 + w * s / 6));
    g.lineTo(x1 - l0 + k, y(x1) + H); g.lineTo(x0 - l0 + k, y(x0) + H); g.closePath();
    g.fillStyle = rgb(lit(col, d), a); g.fill();
    if (L === 3 && hash(c, 811) < .6) { // furrows
      g.strokeStyle = rgb(lit([col[0] * .8, col[1] * .8, col[2] * .75], d), a * .7); g.lineWidth = 2; g.beginPath();
      for (let s = 1; s < 9; s++) { const u = x0 + w * s / 9; g.moveTo(u - l0, y(u) + 2); g.lineTo(u - l0 + k, y(u) + H); }
      g.stroke();
    }
    const hedge = [];
    for (let s = 0; s < 12; s++) { const t = s / 11, r = (L === 2 ? 3 : 5) + t * (L === 2 ? 3 : 8); hedge.push([x0 - l0 + k * t, y(x0) + H * t, r * 1.3, r]); }
    blob(hedge, rgb(lit([70, 98, 56], d), p.field));
  }
}

function tree(x, y, s, p, id, d) {
  const g = V.g, r = hash(id, 821), snow = p.snow;
  if (hash(id, 822) < p.con) {
    const c = mix([40, 78, 62], [62, 96, 60], r), h = s * (1.25 + r * .5), w = s * .36;
    g.fillStyle = ink([70, 52, 44], d); g.fillRect(x - s * .04, y - s * .2, s * .08, s * .24);
    for (let k = 0; k < 3; k++) {
      const b = y - s * .12 - h * k * .24, t = b - h * .48, ww = w * (1 - k * .24);
      poly([x - ww, b, x, t, x + ww, b, x, b + s * .05], ink(c.map(v => v * (1 + k * .1)), d));
      if (snow > .1) poly([x - ww * .6, b - h * .19, x, t, x + ww * .6, b - h * .19, x + ww * .2, b - h * .12, x - ww * .15, b - h * .2], rgb(lit([236, 242, 250], d), snow));
    }
    return;
  }
  const green = mix([84, 122, 62], [120, 146, 72], r), fall = [[214, 128, 48], [196, 84, 48], [222, 172, 66]][Math.floor(r * 2.99)];
  const c = hash(id, 823) < p.autumn ? fall : green;
  g.fillStyle = ink([78, 60, 50], d); g.fillRect(x - s * .045, y - s * .5, s * .09, s * .52);
  if (p.name === 'fen' && hash(id, 824) < .6) { // poplar
    blob([[x, y - s * .95, s * .17, s * .72]], ink(c, d));
    blob([[x + s * .05, y - s * 1.02, s * .08, s * .55]], ink(c.map(v => v * 1.14), d)); return;
  }
  const j = k => (hash(id, 830 + k) - .5) * .16 * s;
  const B = [[x + j(1), y - s * .92 + j(2), s * .36], [x - s * .27 + j(3), y - s * .64 + j(4), s * .29], [x + s * .28 + j(5), y - s * .66 + j(6), s * .3], [x, y - s * .55, s * .3]];
  blob(B, ink(c.map(v => v * .86), d));
  const side = V.lum && V.lum.x < x ? -1 : 1;
  blob([[B[0][0] + side * s * .08, B[0][1] - s * .06, s * .24], [B[side < 0 ? 1 : 2][0] + side * s * .04, B[side < 0 ? 1 : 2][1] - s * .05, s * .19]], ink(c.map(v => v * 1.1), d));
}

const WALLS = [[222, 210, 188], [186, 108, 84], [168, 160, 150], [232, 226, 214], [204, 170, 122]];
const ROOFS = [[122, 66, 54], [84, 88, 102], [110, 84, 66]];
const WARM = [255, 196, 104];
function awake(id) { // are the lights on in this house?
  const h = V.hour, bed = 21 + hash(id, 841) * 4.2;
  return V.dark > .25 && ((h > 16 && h < bed) || h < bed - 24 || (h > 5 + hash(id, 842) * 1.4 && h < 9));
}
function house(x, y, s, id, d, p) {
  const g = V.g, w = s * (.9 + hash(id, 843) * .7), h = s * .56, wall = WALLS[Math.floor(hash(id, 844) * 5)], roof = mix(ROOFS[Math.floor(hash(id, 845) * 3)], [236, 240, 248], p.snow * .85), on = awake(id);
  g.fillStyle = ink(wall.map(v => v * .8), d); g.fillRect(x + w * .24, y - h - s * .5, s * .12, s * .4);
  g.fillStyle = ink(wall, d); g.fillRect(x - w / 2, y - h, w, h + s * .1);
  poly([x - w / 2 - s * .07, y - h, x - w / 2 + s * .14, y - h - s * .38, x + w / 2 - s * .14, y - h - s * .38, x + w / 2 + s * .07, y - h], ink(roof, d));
  const n = w > s * 1.25 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const wx = x - w / 2 + w * (k + .5) / n - s * .075, l = on && hash(id * 5 + k, 846) < .7;
    g.fillStyle = l ? rgb(mix(WARM, V.haze, d * .6)) : ink([70, 84, 100], d);
    g.fillRect(wx, y - h * .78, s * .15, s * .2);
    if (l) glow(wx + s * .07, y - h * .6, s * .7, WARM, .26 * (1 - d));
  }
  g.fillStyle = ink([86, 58, 50], d); g.fillRect(x + w * .02 - s * .06, y - h * .42, s * .12, h * .42);
}
function church(x, y, s, d) {
  const g = V.g, c = ink([176, 168, 158], d);
  g.fillStyle = c; g.fillRect(x - s * .8, y - s * .5, s, s * .6); g.fillRect(x + s * .1, y - s, s * .36, s * 1.1);
  poly([x - s * .86, y - s * .5, x - s * .7, y - s * .82, x + s * .1, y - s * .82, x + s * .1, y - s * .5], ink([96, 92, 104], d));
  poly([x + s * .06, y - s, x + s * .28, y - s * 1.85, x + s * .5, y - s], ink([96, 92, 104], d));
}

function drawObjects(L) {
  const f = F[L], l0 = firstLx(f), W = V.W, d = DEPTH[L];
  const near = V.sights.filter(s => s.layer === L);
  const blocked = (lx, r) => near.some(s => Math.abs(s.lx - lx) < r);
  const size = [0, 0, 26, 58, 128][L], cw = [0, 0, 19, 46, 105][L], rows = L === 2 ? 1 : 2, drop = [0, 0, 10, 26, 44][L];
  for (let r = 0; r < rows; r++) {
    // houses sit behind the front row of trees
    if (r === rows - 1) {
      const hw = [0, 0, 62, 165, 400][L], hs = [0, 0, 24, 54, 128][L];
      for (let c = Math.floor((l0 - 200) / hw); c * hw < l0 + W + 200; c++) {
        const id = c * 13 + L, lx = (c + .2 + .6 * hash(id, 850)) * hw, p = country(lx / f), y = topY(L, lx, p) + 4 + hash(id, 851) * drop * .7;
        if (hash(id, 852) > p.house * .45 + p.town * .75 || blocked(lx, size * 1.7)) continue;
        if (L === 2 && hash(id, 853) < .16) church(lx - l0, y, 26, d); else house(lx - l0, y, hs * (.85 + hash(id, 854) * .3), id, d, p);
      }
    }
    for (let c = Math.floor((l0 - 150) / cw); c * cw < l0 + W + 150; c++) {
      const id = c * 7 + r * 3 + L * 1000003, lx = (c + hash(id, 860)) * cw, p = country(lx / f);
      const clump = noise(lx / (cw * 7), 861 + L) * 1.5;
      if (hash(id, 862) > p.trees * clump * (1 - p.town * .5)) continue;
      if (blocked(lx, size * (L === 4 ? 1.25 : 1.5))) continue;
      tree(lx - l0, topY(L, lx, p) + 3 + r * drop + hash(id, 863) * drop * .6, size * (.75 + hash(id, 864) * .55), p, id, d);
    }
  }
  if (L === 4) { // post and wire at the field edge
    const g = V.g, pw = 74; g.strokeStyle = ink([104, 84, 68], .02); g.lineWidth = 4; g.beginPath();
    let prev = null; const wires = [];
    for (let c = Math.floor(l0 / pw) - 1; c * pw < l0 + W + pw; c++) {
      const lx = c * pw, x = lx - l0, y = topY(4, lx, country(lx / f)) + 82, up = hash(Math.floor(c / 11), 870) < .6;
      if (up) { g.moveTo(x, y); g.lineTo(x + (hash(c, 871) - .5) * 5, y - 34); if (prev) wires.push([prev[0], prev[1], x, y]); prev = [x, y]; } else prev = null;
    }
    g.stroke(); g.lineWidth = 1.3; g.beginPath();
    for (const w of wires) for (const k of [28, 16]) { g.moveTo(w[0], w[1] - k); g.lineTo(w[2], w[3] - k); }
    g.stroke();
  }
}

// ---- trackside ----
function drawTrackside() {
  const g = V.g, W = V.W, l0 = firstLx(1), cw = 34, streak = V.speed / 700;
  for (let c = Math.floor((l0 - 90) / cw); c * cw < l0 + W + 90; c++) {
    const lx = (c + hash(c, 880)) * cw, i = legOf(lx);
    if (Math.min(lx - stationJ(i), stationJ(i + 1) - lx) < 2700) continue;
    const p = country(lx), y = topY(5, lx, p), h = hash(c, 881), x = lx - l0, base = mix(mix(p.ground, [70, 92, 56], .5), [226, 232, 240], p.snow * .8);
    if (h < .1) {
      const s = 34 + hash(c, 882) * 46, col = hash(c, 883) < p.autumn ? [178, 104, 52] : base.map(v => v * .72);
      blob([[x, y, s * (1 + streak * .3), s * .7], [x - s * .6, y + 14, s * .7 * (1 + streak * .3), s * .5], [x + s * .7, y + 12, s * .7, s * .5]], ink(col));
    } else {
      g.strokeStyle = ink(base.map(v => v * (.62 + h * .5))); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
      const n = 5; for (let k = 0; k < n; k++) { const u = x + k * 7; g.moveTo(u, y + 22); g.lineTo(u + (hash(c * 5 + k, 884) - .5) * 14 + streak * 12, y - 6 - hash(c * 5 + k, 885) * 34); } g.stroke();
      if (h > .82 && p.snow < .3) blob([[x + 8, y - 26, 5 + streak * 5, 5], [x + 27, y - 14, 5 + streak * 5, 5]], ink([[236, 226, 236], [226, 96, 90], [240, 206, 84], [172, 122, 200]][Math.floor(hash(c, 886) * 4)]));
    }
  }
}
function drawWires() {
  const g = V.g, W = V.W, l0 = firstLx(1), gap = 1150, dark = ink([52, 44, 44]);
  g.strokeStyle = dark; g.fillStyle = dark;
  for (let c = Math.floor(l0 / gap) - 1; c * gap < l0 + W + gap; c++) {
    const lx = c * gap, x = lx - l0, i = legOf(lx), clearOf = v => Math.min(v - stationJ(legOf(v)), stationJ(legOf(v) + 1) - v) > 2900;
    if (!clearOf(lx)) continue;
    g.fillRect(x - 8, 96, 16, 740); g.fillRect(x - 62, 128, 124, 9); g.fillRect(x - 46, 164, 92, 8);
    for (const o of [-54, 48]) g.fillRect(x + o, 116, 7, 14);
    if (clearOf(lx + gap)) {
      g.lineWidth = 2.4; g.beginPath();
      for (const [o, y] of [[-50, 117], [52, 117], [-38, 160]]) { g.moveTo(x + o, y); g.quadraticCurveTo(x + o + gap / 2, y + 96, x + o + gap, y); }
      g.stroke();
      if (V.dark < .5 && hash(c, 890) < .45) { // a few birds along the top wire
        const n = 2 + Math.floor(hash(c, 891) * 5), a = .15 + hash(c, 892) * .5;
        for (let k = 0; k < n; k++) { const t = a + k * .035 + hash(c * 9 + k, 893) * .015, bx = x - 50 + gap * t, by = 117 + 192 * t * (1 - t); blob([[bx, by - 9, 6, 9], [bx + 3, by - 19, 5]], dark); g.fillRect(bx - 5, by - 3, 3, 13); }
      }
    }
  }
}
