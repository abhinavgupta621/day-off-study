'use strict';
/* Every layer has a depth p: how fast it slides past compared with the trackside. */
const refl = document.createElement('canvas');
const lights = [];                                   // [x, y, w, h, colour, alpha] drawn after silhouettes

function polyline(p, step, topFn) {
  const X0 = train.cam * p - WU / 2, pts = [];
  for (let X = Math.floor(X0 / step) * step; X <= X0 + WU + step * 2; X += step) pts.push([X - X0, topFn(X, X / p), X]);
  return pts;
}
function fillUnder(pts, bottom, style) {
  g.fillStyle = style; g.beginPath(); g.moveTo(pts[0][0], bottom);
  for (const q of pts) g.lineTo(q[0], q[1]);
  g.lineTo(pts[pts.length - 1][0], bottom); g.closePath(); g.fill();
}
function rim(pts, w, a) {                             // sky light catching the top of a slope
  g.fillStyle = css(mix(F.sky.hor, [200, 215, 240], .25), a); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (const q of pts) g.lineTo(q[0], q[1]);
  for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1] + w * (.35 + noise(pts[i][2] * .013, 79)));
  g.closePath(); g.fill();
}
function vgrad(y0, y1, a, b) { const k = g.createLinearGradient(0, y0, 0, y1); k.addColorStop(0, css(a)); k.addColorStop(1, css(b)); return k; }
function snowOn(pts, p, depth, col, w) {
  let any = false;
  const lower = pts.map(q => { const s = par(REG.snow, q[2] / p, w); if (s > .02) any = true; return [q[0], q[1] + s * depth * (.35 + .9 * noise(q[2] * .11, 77) + .5 * noise(q[2] * .023, 78))]; });
  if (!any) return;
  g.fillStyle = css(col, .85); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (const q of pts) g.lineTo(q[0], q[1]);
  for (let i = lower.length - 1; i >= 0; i--) g.lineTo(lower[i][0], lower[i][1]);
  g.closePath(); g.fill();
}

/* Silhouettes. All sub-paths run clockwise so they merge into one fill. */
const poly = (...a) => { g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); };
const blob = (x, y, rx, ry) => { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); };
function pine(x, y, h, r) {
  g.rect(x - h * .018, y - h * .2, h * .036, h * .24);
  const n = h > 60 ? 7 : 4, w = h * (.17 + .06 * r);
  for (let i = 0; i < n; i++) {
    const a = i / n, top = y - h + h * .84 * a, ww = w * (.24 + .76 * (i + 1) / n), dy = h * .84 / n * 1.7, k = 1 + .22 * (hash(i, r * 999) - .5);
    poly(x, top, x + ww * k, top + dy * .95, x + ww * .3, top + dy * .84, x - ww * .3, top + dy * .84, x - ww / k, top + dy);
  }
}
function roundTree(x, y, h, r) {
  poly(x - h * .025, y - h * .5, x + h * .025, y - h * .5, x + h * .04, y + 3, x - h * .04, y + 3);
  for (let i = 0; i < 7; i++) {
    const a = hash(i, r * 9999 + 3), b = hash(i, r * 9999 + 4);
    blob(x + (a - .5) * h * .5, y - h * (.45 + .38 * b), h * (.14 + .09 * a), h * (.12 + .07 * b));
  }
}
const poplar = (x, y, h) => { g.rect(x - h * .015, y - h * .2, h * .03, h * .22); blob(x, y - h * .55, h * .085, h * .45); blob(x + h * .02, y - h * .4, h * .1, h * .3); };

function house(x, y, m, r, i, seed) {
  const w = m * (7 + 5 * r), h = m * (4 + 2.6 * hash(i, seed + 1)), roof = m * (2 + 1.4 * r), e = m * .4;
  g.rect(x - w / 2, y - h, w, h + 12);
  const hip = hash(i, seed + 2) > .5 ? w * .18 : w * .5;
  poly(x - w / 2 + hip, y - h - roof, x + w / 2 - hip, y - h - roof, x + w / 2 + e, y - h, x - w / 2 - e, y - h);
  g.rect(x + w * .22, y - h - roof - m * .5, m * .8, roof);
  const n = Math.max(2, Math.round(w / m / 2.4)), rows = h > m * 5 ? 2 : 1;
  for (let a = 0; a < n; a++) for (let b = 0; b < rows; b++) {
    const k = hash(i * 31 + a * 7 + b, seed + 5);
    if (k < F.awake) {
      const ww = m * .95, hh = m * 1.25;
      lights.push([x - w / 2 + (a + .5) * w / n - ww / 2, y - h + m * .9 + b * m * 2.7, ww, hh, k * 997 % 1 < .13 ? [170, 205, 235] : [255, 190 + 30 * (k * 131 % 1), 110], .92]);
    }
  }
}
function tower(x, y, m, r, i, seed) {
  const w = m * (11 + 9 * r), h = m * (12 + 30 * hash(i, seed + 1) ** 2);
  g.rect(x - w / 2, y - h, w, h + 12);
  if (r > .5) g.rect(x - w * .2, y - h - m * 2.4, w * .3, m * 3);
  const cx = m * 2.7, cy = m * 3.2, nx = Math.floor(w / cx), ny = Math.floor(h / cy), ox = (w - nx * cx) / 2;
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
    const k = hash(i * 131 + a * 17 + b * 5, seed + 6);
    if (k < F.awake * .62) lights.push([x - w / 2 + ox + a * cx + cx * .24, y - h + b * cy + cy * .28, cx * .52, cy * .42, k * 997 % 1 < .2 ? [180, 215, 240] : [255, 196 + 30 * (k * 131 % 1), 124], .85]);
  }
}

/* Scatter trees and buildings along a layer */
function scatter(p, cell, topFn, col, seed, big) {
  const m = 37 * p, X0 = train.cam * p - WU / 2, mar = 26 * m;
  g.fillStyle = css(col); g.beginPath();
  for (let i = Math.floor((X0 - mar) / cell); i * cell < X0 + WU + mar; i++) {
    const X = (i + .15 + .7 * hash(i, seed)) * cell, s = X / p, x = X - X0, r = hash(i, seed + 1), u = hash(i, seed + 2);
    const b = par(REG.build, s), t = par(REG.tree, s), clump = clamp(.35 + 1.3 * noise(X / cell * .21, seed + 9));
    const y = topFn(X, s) + 2;
    if (p < .1 ? sea(s) > .1 : y > HY + 150 || (y > HY + 118 && r < b)) continue;
    if (r < b) { (hash(i, seed + 3) < par(REG.city, s) * (big ? .12 : .75) ? tower : house)(x, y, m, u, i, seed); }
    else if (r < b + t * (t > .8 ? 1 : clump)) {
      if (hash(i, seed + 3) < par(REG.pine, s)) pine(x, y, m * (8 + 9 * u), u);
      else if (par(REG.wet, s) > .4 && u > .45) poplar(x, y, m * (8 + 6 * u));
      else roundTree(x, y, m * (4.5 + 5 * u), u);
    }
  }
  g.fill();
  for (const l of lights) { g.fillStyle = css(l[4], l[5] * (.35 + .65 * F.sky.dark)); g.fillRect(l[0], l[1], l[2], l[3]); }
  if (big) for (const l of lights) if (l[2] > 5) glow(l[4], l[0] + l[2] / 2, l[1] + l[3] / 2, l[2] * 2.6, l[3] * 2.3, .22 * F.sky.dark);
  lights.length = 0;
}

function turbines(p, cell, topFn, col, seed) {
  const m = 37 * p, X0 = train.cam * p - WU / 2;
  for (let i = Math.floor((X0 - 400) / cell); i * cell < X0 + WU + 400; i++) {
    const X = (i + .5 + .6 * (hash(i, seed) - .5)) * cell, s = X / p;
    if (hash(i, seed + 1) > par(REG.turb, s) * .85) continue;
    const x = X - X0, y = topFn(X, s) + 3, k0 = p > .1 ? .64 : 1, H = m * 42 * k0, L = m * 23 * k0, a0 = F.now * (.75 + .3 * hash(i, seed + 2)) + i;
    g.fillStyle = css(col); g.beginPath(); poly(x - m * .55, y - H, x + m * .55, y - H, x + m * 1.1, y, x - m * 1.1, y); g.fill();
    for (let k = 0; k < 3; k++) {
      const a = a0 + k * 2.0944, c = Math.cos(a), d = Math.sin(a), w = m * .85;
      g.beginPath(); g.moveTo(x, y - H); g.lineTo(x + c * L * .2 - d * w, y - H + d * L * .2 + c * w); g.lineTo(x + c * L, y - H + d * L); g.closePath(); g.fill();
    }
    const on = Math.max(0, Math.sin(F.now * 2.1)) ** 3;
    glow([255, 50, 40], x, y - H, m * 5, m * 5, on * .75 * F.sky.dark); glow([255, 170, 150], x, y - H, m * 1.2, m * 1.2, on * F.sky.dark);
  }
}

/* Layer heights */
const T1 = (X, s) => HY + 5 - par(REG.mt, s, .5) * (45 + 150 * ridge(X * .0052, 10));
const T2 = (X, s) => HY + 7 - par(REG.mt, s, .4) * (8 + 108 * ridge(X * .0068, 20));
const T3 = (X, s) => HY + 9 - (par(REG.hill, s, .3) * 58 * fbm(X * .0042, 30) + 5) * (1 - clamp(par(REG.wet, s, .2) - 1, 0, .15) * 6.6 * .95) + clamp(par(REG.wet, s, .2) - 1, 0, .15) * 60;
const sea = s => clamp((par(REG.wet, s, .15) - 1) / .15);   // open water, as against fen
const isle = X => smooth(clamp(noise(X * .0042, 45) * 2.8 - .55));
const T4 = (X, s) => HY + 13 - par(REG.hill, s, .2) * 48 * fbm(X * .0034, 40) + par(REG.wet, s, .15) * (32 + 60 * isle(X)) + sea(s) * 70;
const T5 = (X, s) => HY + 72 - par(REG.hill, s, .15) * 44 * (fbm(X * .0026, 50) - .2) + par(REG.wet, s) * (34 + 80 * isle(X * .8 + 900)) + sea(s) * 22;
const T6 = (X, s) => HY + 172 - 16 * fbm(X * .0016, 60) - 5 * noise(X * .031, 61);

function water() {
  const S = F.sky, y0 = HY + 8, H = 175, D = 26;
  let wet = 0; for (let i = -2; i <= 2; i++) wet = Math.max(wet, par(REG.wet, train.cam + i * WU * 2, .15));
  if (wet < .02) return;
  const k = cv.width / WU;                                      // device px per unit
  refl.width = Math.max(2, WU / 2.4 | 0); refl.height = 90;
  const r = refl.getContext('2d');
  r.drawImage(cv, 0, Math.max(0, (y0 - 215) * k), cv.width, 215 * k, 0, 0, refl.width, 90);
  for (let i = 0; i < 44; i++) {                                // flipped, one strip at a time
    const d = i / 44, y = y0 + H * d, sy = 90 * (1 - d) - 90 / 44;
    const wob = Math.sin(i * 1.7 + F.now * 1.6) * (1 + d * 7) + Math.sin(i * .6 - F.now * .9) * d * 6;
    g.drawImage(refl, 0, Math.max(0, sy), refl.width, 90 / 44, wob - 10, y, WU + 20, H / 44 + .8);
  }
  const gr = g.createLinearGradient(0, y0, 0, y0 + H);
  gr.addColorStop(0, css(S.hor, .12)); gr.addColorStop(1, css(mix(S.gnd, S.top, .5), .72));
  g.fillStyle = gr; g.fillRect(0, y0, WU, H);
  const c = mix(S.hor, [255, 255, 255], .3);
  g.fillStyle = css(c);
  for (let i = 0; i < 130; i++) {                               // glints
    const d = hash(i, 70) ** 1.5, p = lerp(.02, .5, d), W = WU + 200;
    const x = ((hash(i, 71) * W * 3 - train.cam * p) % W + W) % W - 100;
    g.globalAlpha = .3 * Math.max(0, Math.sin(F.now * (1 + hash(i, 72)) + i * 2)) * (1 - d * .4);
    g.fillRect(x, y0 + 2 + H * d, 8 + D * d * 2, .7 + 1.1 * d);
  }
  const su = clamp((F.t - 29.68) / .25);
  if (su) { g.fillStyle = '#ffe6b0'; for (let i = 0; i < 60; i++) { const d = i / 60; g.globalAlpha = su * .75 * Math.max(0, Math.sin(F.now * 2.2 + i * 2.4)); const w = 14 + 60 * d * hash(i, 73); g.fillRect(WU * .66 - w / 2 + Math.sin(i * 4.1 + F.now) * 34 * d, y0 + H * d, w, 1.5 + d); } }
  g.globalAlpha = 1;
}

function lighthouse() {
  const p = .06, x = (LIGHTHOUSE - train.cam) * p + WU / 2;
  if (x < -900 || x > WU + 900) return;
  const S = F.sky, y = HY + 10, a = F.now * .8, c = Math.cos(a), on = Math.max(S.dark, .25);
  const col = mix(S.hor, S.gnd, .8);
  g.fillStyle = css(col); g.beginPath(); g.moveTo(x - 82, y); g.quadraticCurveTo(x - 50, y - 17, x - 14, y - 19); g.lineTo(x + 26, y - 21); g.quadraticCurveTo(x + 66, y - 12, x + 96, y); g.closePath(); g.fill();
  g.fillStyle = css(mix(col, [235, 235, 240], .35)); g.beginPath(); poly(x - 5, y - 82, x + 5, y - 82, x + 8, y - 18, x - 8, y - 18); g.fill();
  g.fillStyle = css(mix(col, [180, 50, 40], .45)); g.fillRect(x - 6.3, y - 62, 12.6, 14); g.fillRect(x - 7.4, y - 36, 14.8, 13);
  g.fillStyle = css(col); g.fillRect(x - 7, y - 84, 14, 3); g.beginPath(); poly(x, y - 101, x + 6, y - 93, x - 6, y - 93); g.fill(); g.fillRect(x + 14, y - 31, 18, 13);
  g.fillStyle = '#ffd890'; g.fillRect(x + 20, y - 27, 3, 4); g.fillRect(x - 3.5, y - 93, 7, 9);
  const L = 780 * c, w = 34 * Math.abs(c) + 5;                  // the beam sweeps round
  const gr = g.createLinearGradient(x, 0, x + (L || 1), 0); gr.addColorStop(0, `rgba(255,236,190,${.42 * on})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - 89); g.lineTo(x + L, y - 89 - w); g.lineTo(x + L, y - 89 + w * .7); g.closePath(); g.fill();
  const face = Math.max(0, Math.sin(a)) ** 12;
  glow([255, 236, 190], x, y - 89, 32 + 150 * face, 32 + 150 * face, (.45 + .55 * face) * on);
}

function boats() {
  const p = .11, X0 = train.cam * p - WU / 2, S = F.sky;
  for (let i = Math.floor((X0 - 200) / 330); i * 330 < X0 + WU + 200; i++) {
    const X = (i + .7 * hash(i, 85)) * 330 + 8 * Math.sin(F.now * .1 + i), s = X / p;
    if (hash(i, 86) > .7 || sea(s) < .95) continue;
    const near = hash(i, 87), k = .8 + near * .8, x = X - X0, y = HY + 20 + near * 34 + Math.sin(F.now * 1.1 + i) * .8, c = mix(S.hor, S.gnd, .9);
    g.fillStyle = css(c, .22); g.fillRect(x - 24 * k, y + 2, 50 * k, 5 * k);
    g.save(); g.translate(x, y); g.scale(hash(i, 88) > .5 ? k : -k, k); g.rotate(.025 * Math.sin(F.now * .9 + i * 2)); g.fillStyle = css(c);
    g.beginPath(); poly(-25, -8, 21, -8, 31, -13, 24, 3, -22, 3); g.rect(-9, -20, 15, 13); g.rect(-15, -40, 1.8, 34); g.rect(9, -29, 1.4, 22); g.fill();
    g.strokeStyle = css(c); g.lineWidth = .7; g.beginPath(); g.moveTo(-14, -40); g.lineTo(30, -12); g.moveTo(-14, -40); g.lineTo(-25, -8); g.stroke();
    g.fillStyle = '#ffd890'; g.fillRect(-5, -17, 6, 4); g.restore();
    glow([255, 220, 150], x, y - 40 * k, 12, 12, .3 + .5 * S.dark);
  }
}

function mist(y, h, a) {
  a *= par(REG.fog, train.cam, .25); if (a < .01) return;
  const c = mix(F.sky.hor, F.sky.mid, .35), gr = g.createLinearGradient(0, y - h, 0, y + h);
  gr.addColorStop(0, css(c, 0)); gr.addColorStop(.55, css(c, a)); gr.addColorStop(1, css(c, 0));
  g.fillStyle = gr; g.fillRect(0, y - h, WU, h * 2);
}

function cars() {                                              // one lane, a long way off
  const p = .2;
  for (let i = 0; i < 40; i++) {
    const S0 = hash(i, 80) * 6.4 * LEG, dir = hash(i, 81) > .5 ? 1 : -1;
    const X = S0 * p + dir * ((F.now * 34) % 1600 - 800), x = X - train.cam * p + WU / 2;
    if (x < -40 || x > WU + 40 || par(REG.wet, X / p) > .3 || par(REG.pine, X / p) > .6) continue;
    const y = T4(X, X / p) + 15;
    glow([255, 236, 190], x + dir * 5, y, 16, 8, .7 * F.sky.dark); glow([255, 240, 205], x + dir * 26, y + 2, 28, 5, .2 * F.sky.dark); glow([255, 50, 30], x - dir * 7, y, 6, 5, .8 * F.sky.dark);
  }
}

function drawLand() {
  const S = F.sky, tint = d => mix(S.hor, S.gnd, d), pale = mix(mix(S.hor, [190, 208, 236], .5), S.gnd, .28 + .22 * S.dark);
  let q = polyline(.012, 5, T1); fillUnder(q, HY + 9, vgrad(HY - 210, HY + 9, tint(.5), tint(.12))); snowOn(q, .012, 52, mix(pale, S.hor, .3), .5);
  q = polyline(.03, 6, T2); fillUnder(q, HY + 9, vgrad(HY - 120, HY + 9, tint(.68), tint(.32))); snowOn(q, .03, 30, pale, .4);
  mist(HY - 8, 60, .5);
  q = polyline(.08, 9, T3); fillUnder(q, HY + 10, css(tint(.62)));
  scatter(.08, 17, T3, tint(.64), 300, false);
  lighthouse();
  g.fillStyle = css(tint(.6)); g.fillRect(0, HY + 9, WU, 160);
  water(); boats();
  turbines(.08, 170, T3, tint(.6), 350);
  mist(HY + 10, 60, .65);

  q = polyline(.2, 12, T4); fillUnder(q, HY + 180, vgrad(HY - 30, HY + 120, tint(.74), tint(.6))); rim(q, 9, .16); rim(q, 30, .07); snowOn(q, .2, 95, mix(pale, S.gnd, .15), .15);
  turbines(.2, 700, T4, tint(.86), 360);
  scatter(.2, 42, T4, tint(.84), 400, false);
  cars();
  mist(HY + 62, 70, .6);

  q = polyline(.45, 16, T5); fillUnder(q, HY + 200, vgrad(HY + 30, HY + 190, tint(.84), tint(.72))); rim(q, 14, .13); rim(q, 60, .06); snowOn(q, .45, 150, mix(pale, S.gnd, .3), .1);
  scatter(.45, 92, T5, tint(.95), 500, true);
  mist(HY + 130, 60, .4);
}

/* Trackside: verge, light from our own windows, telegraph poles */
function drawNear() {
  const S = F.sky, cam = train.cam, dark = mix(S.gnd, [0, 0, 0], .38);
  const q = polyline(1, 11, T6); fillUnder(q, 640, vgrad(HY + 150, 600, dark, mix(dark, [0, 0, 0], .45))); snowOn(q, 1, 170, mix(mix([150, 168, 200], S.hor, .3), S.gnd, .5), .08);
  g.strokeStyle = css(mix(dark, S.gnd, .5)); g.lineWidth = 1.6; g.beginPath();     // grass, reeds
  const X0 = cam - WU / 2;
  for (let i = Math.floor(X0 / 13); i * 13 < X0 + WU + 13; i++) {
    const X = i * 13, wet = par(REG.wet, X), h = (6 + 12 * hash(i, 90)) * (1 + 3.4 * wet * noise(X * .004, 91)), y = T6(X, X) + 4, x = X - X0, l = 5 * (hash(i, 92) - .5) - train.v * .006;
    g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, x + l, y - h);
  }
  g.stroke();

  const spill = F.lampMix * (.25 + .75 * S.dark);
  for (let i = -1; i < WU / 270 + 1; i++) glow([255, 170, 90], i * 270 + 130, 575 + 6 * noise(cam * .01 + i, 95), 130, 62, .2 * spill);

  const C = 520, P = i => i * C, ok = X => { const k = Math.round(X / LEG); return k < 0 || k > 7 || Math.abs(X - k * LEG) > 1500; };
  const inTun = X => X > TUNNEL[0] - 500 && X < TUNNEL[1] + 500;
  g.fillStyle = g.strokeStyle = css(mix(dark, [0, 0, 0], .25));
  for (let i = Math.floor(X0 / C) - 1; P(i) < X0 + WU + C; i++) {
    const X = P(i); if (!ok(X) || inTun(X)) continue;
    const x = X - X0, y = T6(X, X), t = y - 372, n = X + C;
    g.beginPath(); poly(x - 4.5, t, x + 4.5, t, x + 7, y + 20, x - 7, y + 20); g.rect(x - 40, t + 14, 80, 6); g.rect(x - 30, t + 42, 60, 5);
    for (const [a, b] of [[-36, 6], [-18, 6], [18, 6], [36, 6], [-26, 34], [26, 34]]) g.rect(x + a - 2, t + b, 4, 9);
    g.fill();
    if (ok(n) && !inTun(n)) {
      const t2 = T6(n, n) - 372; g.lineWidth = 1.5; g.beginPath();
      for (const [a, b, sag] of [[-36, 6, 62], [36, 6, 58], [-26, 34, 66], [26, 34, 71]]) { g.moveTo(x + a, t + b); g.quadraticCurveTo(x + a + C / 2, (t + t2) / 2 + b + sag, x + a + C, t2 + b); }
      g.stroke();
    }
  }
}

/* Things close enough to blur */
function drawBlur() {
  const p = 2.1, X0 = train.cam * p - WU / 2, c = mix(F.sky.gnd, [0, 0, 0], .5);
  for (let i = Math.floor((X0 - 900) / 640); i * 640 < X0 + WU + 900; i++) {
    const X = i * 640, s = X / p, k = Math.round(s / LEG);
    if (hash(i, 96) > .34 || Math.abs(s - k * LEG) < 1900 || (s > TUNNEL[0] - 300 && s < TUNNEL[1] + 300)) continue;
    const h = 90 + 130 * hash(i, 97);
    for (let j = 0; j < 4; j++) glow(c, X - X0 + (j - 1.5) * 110, 630 - h * .2 * hash(i + j, 98), 190, h, .95);
  }
  /* Another train */
  for (const M of MEET) {
    const x0 = (M - train.cam) * 2 + WU / 2, len = 7 * 660;
    if (x0 > WU + 50 || x0 + len < -50) continue;
    for (let c = 0; c < 7; c++) {
      const x = x0 + c * 660; if (x > WU || x < -660) continue;
      g.fillStyle = '#0c1116'; g.beginPath(); g.roundRect(x, 150, 648, 400, 26); g.fill(); g.fillRect(x - 14, 200, 30, 330);
      g.fillStyle = '#5d2320'; g.fillRect(x, 396, 648, 70); g.fillStyle = '#a98852'; g.fillRect(x, 390, 648, 5);
      for (let w = 0; w < 5; w++) {
        const lit = hash(c * 5 + w, 99) < .72, wx = x + 34 + w * 120;
        g.fillStyle = lit ? '#f3bf74' : '#1c2733'; g.beginPath(); g.roundRect(wx, 222, 98, 132, 12); g.fill();
        if (!lit) continue;
        if (hash(c * 5 + w, 100) < .6) { g.fillStyle = '#3a2418'; const hx = wx + 30 + 40 * hash(c * 5 + w, 101); g.beginPath(); blob(hx, 296, 13, 16); g.fill(); g.beginPath(); g.roundRect(hx - 25, 314, 50, 40, 12); g.fill(); }
        glow([255, 190, 110], wx + 49, 290, 130, 130, .22);
      }
    }
  }
}

function drawTunnel() {
  const a = TUNNEL[0] - train.cam + WU / 2, b = TUNNEL[1] - train.cam + WU / 2;
  F.tunnel = clamp((Math.min(b, WU) - Math.max(a, 0)) / WU);
  if (!F.tunnel) return;
  const x0 = Math.max(a, -60), x1 = Math.min(b, WU + 60);
  g.fillStyle = '#06080a'; g.fillRect(x0, -5, x1 - x0, 620);
  for (const e of [a, b]) if (e > -120 && e < WU + 120) { g.fillStyle = '#1d2229'; g.fillRect(e === a ? e - 70 : e, -5, 70, 620); g.fillStyle = '#0c0f13'; for (let y = 0; y < 600; y += 46) g.fillRect(e === a ? e - 70 : e, y, 70, 3); }
  const X0 = train.cam - WU / 2;
  for (let i = Math.floor(X0 / 820); i * 820 < X0 + WU + 300; i++) {
    const X = i * 820; if (X < TUNNEL[0] + 200 || X > TUNNEL[1] - 200) continue;
    const x = X - X0, k = 1 + train.v / 260;
    glow([255, 170, 80], x, 190, 60 * k, 60, .55); glow([255, 226, 170], x, 190, 15 * k, 10, 1);
  }
  g.fillStyle = 'rgba(120,130,140,.10)'; for (const y of [330, 352, 374]) g.fillRect(x0, y + 3 * Math.sin(train.cam * .004), x1 - x0, 5);
}

function drawWeather() {
  if (F.rain > .02) {
    g.strokeStyle = css(mix(F.sky.hor, [215, 228, 245], .55), .34 * F.rain); g.lineWidth = 1.1; g.beginPath();
    const sl = 12 + train.v * .055;
    for (let i = 0; i < 170; i++) {
      const z = .5 + hash(i, 110), sp = 760 * z, W = WU + 200;
      const y = (hash(i, 111) * 700 + F.now * sp) % 700 - 50, x = ((hash(i, 112) * W - train.cam * .3 * z - F.now * 40) % W + W) % W - 60;
      g.moveTo(x, y); g.lineTo(x - sl * z, y + 34 * z);
    }
    g.stroke();
  }
  if (F.snow > .02) {
    g.fillStyle = '#e8eefc';
    for (let i = 0; i < 260; i++) {
      const z = hash(i, 113) ** 2, sp = 42 + 90 * z, W = WU + 100;
      const y = (hash(i, 114) * 640 + F.now * sp) % 640 - 20, x = ((hash(i, 115) * W - train.cam * (.06 + .5 * z) + 14 * Math.sin(F.now + i)) % W + W) % W - 50;
      const r = .9 + 2.4 * z; g.globalAlpha = F.snow * (.35 + .5 * z);
      g.beginPath(); g.ellipse(x, y, r * (1 + train.v * .0022 * z), r, 0, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
}
