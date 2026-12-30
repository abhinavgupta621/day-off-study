// Everything outside the glass, drawn in a space 600 units tall.
const cv = document.getElementById('view'), g = cv.getContext('2d');
const VH = 600, HY = 330;
let VW = 1000;
function fit() {
  const r = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  cv.width = r.width * d; cv.height = r.height * d; VW = VH * r.width / Math.max(r.height, 1);
}
addEventListener('resize', fit); fit();

const stars = Array.from({ length: 420 }, (_, i) => ({ x: hash(i, 1), y: Math.pow(hash(i, 2), 1.25) * 325, r: .5 + Math.pow(hash(i, 3), 5) * 1.5, p: hash(i, 4) * 6.3 }));
const flakes = Array.from({ length: 230 }, (_, i) => ({ x: hash(i, 5), y: hash(i, 6), z: .3 + hash(i, 7) * .7 }));
const drops = [];
let flakeX = 0;

const strip = document.createElement('canvas'); strip.width = 2; strip.height = 128;
{ const c = strip.getContext('2d'), a = c.createLinearGradient(0, 0, 0, 128);
  a.addColorStop(0, 'rgba(120,90,220,0)'); a.addColorStop(.35, 'rgba(90,150,200,.35)'); a.addColorStop(.8, 'rgba(90,240,170,.8)'); a.addColorStop(1, 'rgba(90,240,170,0)');
  c.fillStyle = a; c.fillRect(0, 0, 2, 128); }

const rect = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
function halo(x, y, r, c, a) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, css(c, a)); q.addColorStop(.35, css(c, a * .35)); q.addColorStop(1, css(c, 0));
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
const poly = (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const fillPoly = (c, ...p) => { g.fillStyle = c; g.beginPath(); poly(...p); g.fill(); };
const blob = (x, y, rx, ry) => { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); };

function treePath(x, y, h, pine, r) {
  if (r < pine) {
    const w = h * .23;
    g.rect(x - h * .022, y - h * .15, h * .044, h * .17);
    for (let i = 0; i < 4; i++) { const b = y - h * (.1 + i * .2), k = w * (1 - i * .21); poly(x - k, b, x, b - h * .36, x + k, b); }
  } else if (r > .86) {
    g.rect(x - h * .02, y - h * .2, h * .04, h * .22); blob(x, y - h * .62, h * .1, h * .46);
  } else {
    g.rect(x - h * .025, y - h * .4, h * .05, h * .42);
    blob(x, y - h * .62, h * .24, h * .22); blob(x - h * .17, y - h * .46, h * .17, h * .15); blob(x + h * .17, y - h * .49, h * .18, h * .16);
  }
}

const AMBER = [255, 196, 104];
function windowLit(id, t) {
  const h = hash(id, 40);
  if (t < 60) return h < (t - 2) / 50;
  if (t < 200) return h < .95;
  return h < (t > 575 ? .6 : lerp(.95, .22, clamp((t - 200) / 90)));
}
function house(x, y, s, id, wall, roof, t, night) {
  const kind = hash(id, 41), W = s * (1 + hash(id, 42) * .7), H = s * .55, glow = clamp(night * 1.4 + .35);
  const pane = (px, py, w, h, n) => {
    const on = windowLit(id * 7 + n, t);
    if (on) halo(px + w / 2, py + h / 2, s * .8, AMBER, .3 * glow);
    rect(px, py, w, h, on ? css(AMBER, glow) : css(mix(wall, [0, 0, 0], .4)));
  };
  if (kind > .86) {            // church
    rect(x, y - H, W, H + 6, css(wall)); rect(x - s * .3, y - s * 1.1, s * .36, s * 1.1 + 6, css(wall));
    fillPoly(css(roof), x - 2, y - H, x + s * .3, y - H * 1.7, x + W + 2, y - H);
    fillPoly(css(roof), x - s * .36, y - s * 1.1, x - s * .12, y - s * 2.1, x + s * .12, y - s * 1.1);
    for (let i = 0; i < 3; i++) pane(x + W * (.22 + i * .27), y - H * .75, s * .09, s * .26, 1);
  } else if (kind > .72) {     // windmill
    fillPoly(css(wall), x, y + 6, x + s * .14, y - s * 1.3, x + s * .46, y - s * 1.3, x + s * .6, y + 6);
    g.fillStyle = css(roof); g.beginPath(); g.arc(x + s * .3, y - s * 1.3, s * .17, Math.PI, 0); g.fill();
    g.save(); g.translate(x + s * .3, y - s * 1.32); g.rotate(t * .5 + id); g.fillStyle = css(roof);
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-1, 0, 2, s * .95); g.fillRect(0, s * .2, s * .15, s * .74); }
    g.restore(); pane(x + s * .24, y - s * .6, s * .12, s * .16, 1);
  } else {
    rect(x, y - H, W, H + 6, css(wall)); rect(x + W * .72, y - H * 2, s * .13, s * .5, css(roof));
    fillPoly(css(roof), x - s * .08, y - H, x + s * .22, y - H * 1.8, x + W - s * .22, y - H * 1.8, x + W + s * .08, y - H);
    pane(x + W * .14, y - H * .68, s * .17, s * .2, 1); pane(x + W * .62, y - H * .68, s * .17, s * .2, 2);
    rect(x + W * .42, y - H * .6, s * .15, H * .6, css(roof));
  }
}

function drawScene(t, dt, m, w, L0, lamp) {
  const K = cv.height / VH; g.setTransform(K, 0, 0, K, 0, 0);
  const u = m.s / L, night = L0.night, C = VW / 2;
  const cover = w.cloud, grey = mix([70, 78, 98], [24, 29, 44], night);
  const top = mix(L0.top, grey, cover * .6), mid = mix(L0.mid, grey, cover * .75), low = mix(L0.low, mix(grey, [120, 128, 150], .25), cover * .7);
  const snowLand = mix(L0.land, mix([222, 232, 246], [92, 112, 158], night), .82);
  const bob = calm ? 0 : m.v * ((noise(t * 5.3, 9) - .5) * 1.8 + (noise(t * 17, 8) - .5) * .7);

  // sky
  const sky = g.createLinearGradient(0, 0, 0, HY + 10);
  sky.addColorStop(0, css(top)); sky.addColorStop(.58, css(mid)); sky.addColorStop(1, css(low));
  rect(0, 0, VW, VH, sky);

  const starA = clamp((night - .45) * 2) * (1 - cover);
  if (starA > .01) {
    const rich = .55 + .45 * bump(t, 320, 405, 14);
    g.fillStyle = '#e9efff';
    for (const s of stars) {
      g.globalAlpha = starA * rich * clamp(1.25 - s.y / 350) * (.72 + .28 * Math.sin(t * 1.7 + s.p));
      g.beginPath(); g.arc(s.x * VW, s.y, s.r, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
    for (const [a, x, y] of [[344, .3, 60], [351, .66, 40], [356.5, .42, 110], [379, .2, 70]]) {
      const q = (t - a) / .9; if (q < 0 || q > 1) continue;
      const X = x * VW + q * 210, Y = y + q * 78, l = g.createLinearGradient(X, Y, X - 95, Y - 35);
      l.addColorStop(0, `rgba(255,255,255,${.9 * Math.sin(q * 3.14)})`); l.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = l; g.lineWidth = 1.8; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - 95, Y - 35); g.stroke();
    }
  }
  if (w.aurora > 0) {
    g.globalCompositeOperation = 'lighter';
    const n = 110, sw = VW / n;
    for (let b = 0; b < 2; b++) for (let i = 0; i < n; i++) {
      const x = i / n * VW / 420 + b * 7, y = 215 - b * 62 + 34 * Math.sin(x * 1.7 + t * .13 + b) + 15 * Math.sin(x * 4.1 - t * .21);
      const h = 120 + 90 * noise(x * 2.2 + t * .12, 60 + b);
      g.globalAlpha = w.aurora * (.12 + .5 * noise(x * 6 - t * .35, 62 + b) * noise(x * 1.1 + t * .09, 64 + b)) * (b ? .8 : 1);
      g.drawImage(strip, i * sw, y - h, sw + .6, h);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // moon and sun
  let body = null;
  if (t > 80 && t < 560) {
    const q = (t - 80) / 480, x = VW * (.84 - .66 * q), y = 348 - 258 * Math.sin(q * Math.PI), a = 1 - cover * .93;
    const col = mix([255, 190, 130], [244, 240, 222], clamp((HY - y) / 90));
    halo(x, y, 150, col, .32 * a);
    g.fillStyle = css(col, a); g.beginPath(); g.arc(x, y, 19, 0, 6.3); g.fill();
    g.fillStyle = css(mix(col, mid, .28), a); g.beginPath(); blob(x - 6, y - 4, 5, 4); blob(x + 5, y + 5, 4, 3); blob(x + 6, y - 7, 2.6, 2.6); g.fill();
    body = { x, col, a: a * .8 * clamp((292 - y) / 30) };
  }
  const sunset = t < 32, rise = t > 620;
  if (sunset || rise) {
    const x = sunset ? C + Math.min(140, VW * .2) : C + Math.min(300, VW * .34), y = sunset ? 288 + t * 2.1 : lerp(HY + 32, HY - 62, clamp((t - 632) / 34));
    halo(x, y, 330, [255, 205, 130], .6); g.fillStyle = '#fff0c4'; g.beginPath(); g.arc(x, y, 25, 0, 6.3); g.fill();
    body = { x, col: [255, 226, 160], a: clamp((HY + 25 - y) / 30) };
  }

  // clouds
  for (let i = Math.floor((m.s * .004 + t * .6 - 300) / 210), e = i + Math.ceil(VW / 210) + 4; i < e; i++) {
    const h = hash(i, 20); if (h > .5 + cover * .5) continue;
    const x = i * 210 + hash(i, 21) * 120 - m.s * .004 - t * .6, y = 90 + hash(i, 22) * 175, W = 80 + hash(i, 23) * 130;
    g.fillStyle = css(mix(mid, mix(low, [255, 235, 220], .25 * (1 - night)), .55), .3 + cover * .25);
    g.beginPath(); blob(x, y, W, 7); blob(x + W * .2, y - 6, W * .55, 8); blob(x - W * .3, y + 7, W * .7, 4.5); g.fill();
  }

  g.save(); g.translate(0, bob);

  // far mountains
  const mt = land('mount', u), sn = snowAt(m.s);
  [[.006, 190, 150, 70, .3], [.018, 125, 105, 74, .5]].forEach(([p, wave, amp, seed, k]) => {
    const col = mix(low, mix(L0.land, snowLand, sn * .6), k), pts = [];
    for (let x = 0; x <= VW + 8; x += 8) { const n = fbm((x + m.s * p) / wave, seed); pts.push(x, HY + 6 - mt * amp * Math.pow(n, 1.5) * 2 - 3); }
    g.fillStyle = css(col); g.beginPath(); g.moveTo(0, HY + 12);
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.lineTo(VW, HY + 12); g.fill();
    if (mt > .6) {             // snow caps
      const a = (mt - .6) * 2, line = HY - 105;
      g.fillStyle = css(mix(col, mix([240, 244, 255], [150, 170, 215], night), .6), clamp(a)); g.beginPath();
      for (let i = 0; i < pts.length - 2; i += 2) if (pts[i + 1] < line) poly(pts[i], pts[i + 1], pts[i + 2] + .5, pts[i + 3], pts[i + 2] + .5, Math.max(pts[i + 3], line + 14 * hash(Math.round(pts[i] / 8), 77)), pts[i], line + 14 * hash(Math.round(pts[i] / 8) - 1, 77));
      g.fill();
    }
  });

  // water, always there, usually hidden by the land
  const wg = g.createLinearGradient(0, HY, 0, VH);
  wg.addColorStop(0, css(mix(low, mid, .35))); wg.addColorStop(.3, css(mix(mid, top, .5))); wg.addColorStop(1, css(mix(top, [4, 8, 20], .35)));
  rect(-4, HY, VW + 8, VH, wg);
  if (Math.max(land('water', u - .15), land('water', u + .15)) > .1) {
    g.fillStyle = css(mix(low, [255, 255, 255], .15), .2);
    for (let j = 0; j < 34; j++) {
      const y = HY + 5 + j * j * .23, p = .03 + (y - HY) / 270 * .5, gap = 90 + j * 9;
      const o = -((m.s * p) % gap) + hash(j, 30) * gap, base = Math.floor(m.s * p / gap);
      for (let i = -1; i * gap < VW + gap; i++) { const h = hash(base + i, 31 + j), f = Math.sin(t * 1.3 + h * 20); if (f > -.2) g.fillRect(o + i * gap + h * 40, y, (12 + j * 1.6) * h * (f + .4), .8 + j * .05); }
    }
    if (body && body.a > 0) {
      g.fillStyle = css(body.col);
      for (let j = 0; j < 46; j++) {
        const y = HY + 2 + j * 5.6, W = 9 + j * 1.25;
        g.globalAlpha = body.a * (.75 - j * .011);
        for (let i = 0; i < 2; i++) { const f = noise(t * 2.2 + j * 3.7, 33 + i); g.fillRect(body.x + (noise(t * 1.4 + j * 5, 35 + i) - .5) * W * 1.7 - W * f / 2, y, W * f, 2); }
      }
      g.globalAlpha = 1;
    }
  }

  const haze = (y, h, a) => {
    if (a < .01) return; const c = mix(low, [150, 160, 180], .25), q = g.createLinearGradient(0, y - h, 0, y + h * .8);
    q.addColorStop(0, css(c, 0)); q.addColorStop(.55, css(c, a)); q.addColorStop(1, css(c, a * .5));
    rect(-4, y - h, VW + 8, VH, q);
  };

  // three bands of land
  const bands = [
    { p: .06, base: -4,  sink: 130, amp: 95, wave: 260, seed: 80, k: .62 },
    { p: .16, base: 58,  sink: 225, amp: 62, wave: 330, seed: 84, k: .8 },
    { p: .4,  base: 146, sink: 62,  amp: 40, wave: 420, seed: 88, k: .94 },
  ];
  bands.forEach((b, n) => {
    const at = X => ({ s: m.s + (X - C) / b.p });
    const yOf = X => { const U = at(X).s / L; return HY + b.base + b.sink * land('water', U) - b.amp * land('hill', U) * fbm((m.s * b.p + X - C) / b.wave, b.seed); };
    const ground = X => mix(low, mix(L0.land, snowLand, snowAt(at(X).s)), b.k);
    g.beginPath(); g.moveTo(-4, VH + 10);
    for (let x = -4; x <= VW + 10; x += 9) g.lineTo(x, yOf(x));
    g.lineTo(VW + 10, VH + 10); g.closePath();
    const sa = snowAt(at(0).s), sb = snowAt(at(VW).s);
    if (Math.abs(sa - sb) > .02) { const q = g.createLinearGradient(0, 0, VW, 0); for (let i = 0; i <= 4; i++) q.addColorStop(i / 4, css(ground(VW * i / 4))); g.fillStyle = q; } else g.fillStyle = css(ground(C));
    g.fill();

    const tc = mix(low, mix(L0.land, [0, 0, 0], .32), b.k), org = m.s * b.p - C;
    const each = (gap, pad, fn) => { for (let i = Math.floor((org - pad) / gap); i * gap < org + VW + pad; i++) fn(i, i * gap + hash(i, b.seed + 1) * gap * .8 - org); };
    if (n === 1) {             // field stripes and sheep
      each(330, 60, i => { const X = i * 330 + hash(i, 50) * 100 - org, U = at(X).s / L; if (hash(i, 51) > land('house', U) * .7 || land('water', U) > .3) return;
        const y = yOf(X) + 12; g.fillStyle = css(mix(ground(X), [235, 228, 214], .5 - night * .35)); g.beginPath();
        for (let j = 0; j < 5; j++) blob(X + hash(i * 9 + j, 52) * 90, y + hash(i * 9 + j, 53) * 13, 3.6, 2.3); g.fill(); });
    }
    const wallC = mix(mix(low, L0.land, b.k), mix([206, 180, 160], [70, 70, 96], night), .3), roofC = mix(low, mix(L0.land, [20, 8, 12], .4), b.k);
    if (n === 0) each(74, 10, (i, X) => {
      const U = at(X).s / L; if (hash(i, 55) > land('house', U) * .5 || land('water', U) > .55) return;
      const y = yOf(X) + 4; for (let j = 0; j < 4; j++) if (windowLit(i * 5 + j, t)) rect(X + hash(i * 5 + j, 56) * 26, y + hash(i * 5 + j, 57) * 5, 1.9, 1.9, css(AMBER, .35 + .6 * night));
    });
    else each(n === 1 ? 235 : 760, 140, (i, X) => {
      const U = at(X).s / L; if (hash(i, 58 + n) > land('house', U) * (n === 1 ? .85 : .6) || land('water', U) > .5) return;
      house(X, yOf(X) + 5, n === 1 ? 27 : 58, i * 3 + n, wallC, roofC, t, night);
    });
    g.fillStyle = css(tc); g.beginPath();
    const [gap, h0, h1] = [[9, 7, 13], [27, 26, 34], [66, 80, 105]][n];
    each(gap, 60, (i, X) => {
      const U = at(X).s / L, clump = .45 + 1.1 * noise(i * gap / (n ? 260 : 120), b.seed + 5);
      if (hash(i, b.seed + 2) > land('tree', U) * clump || land('water', U) > (n === 2 ? 2 : .6)) return;
      treePath(X, yOf(X) + 3, h0 + h1 * hash(i, b.seed + 3), land('pine', U), hash(i, b.seed + 4));
    });
    g.fill();
    haze(HY + b.base + 45, 80, w.fog * [.62, .55, .4][n]);
    haze(HY + b.base + 30, 60, .1);
  });

  // trackside
  const nc = X => mix(mix(L0.land, [0, 0, 0], .38), snowLand, snowAt(m.s + X - C) * .72);
  const ny = X => 556 - 12 * noise((m.s + X) / 380, 95);
  rect(-4, 560, VW + 8, 50, css(nc(C)));
  g.fillStyle = css(nc(C)); g.beginPath(); g.moveTo(-4, VH + 9); for (let x = -4; x < VW + 24; x += 20) g.lineTo(x, ny(x)); g.lineTo(VW + 20, VH + 9); g.fill();
  g.fillStyle = css(mix(nc(C), [0, 0, 0], .2), lerp(.9, .5, m.v)); g.beginPath();
  for (let i = Math.floor((m.s - 80) / 47); i * 47 < m.s + VW + 80; i++) { const h = hash(i, 96), X = i * 47 - m.s + h * 30; if (h < .75) blob(X, ny(X) + 5, 11 + h * 14 + m.v * 26, 5 + h * 11); }
  g.fill();

  // poles and wires
  const gapP = L / Math.round(L / 700),   // so stations always fall between two poles
     near = Math.round((m.s) / L), px = i => i * gapP - m.s + C - gapP / 2;
  const i0 = Math.floor((m.s - C) / gapP) - 1, i1 = i0 + Math.ceil(VW / gapP) + 4, pc = mix(L0.land, [0, 0, 0], .55);
  g.strokeStyle = css(pc, .8); g.lineWidth = 1.5; g.beginPath();
  for (let i = i0; i < i1; i++) for (let j = 0; j < 4; j++) { const a = px(i), y = 96 + (j >> 1) * 26, o = j % 2 ? 22 : -22; g.moveTo(a + o, y); g.quadraticCurveTo(a + gapP / 2 + o, y + 118 + j * 7, a + gapP + o, y); }
  g.stroke();
  for (let i = i0; i < i1; i++) { const W = 11 + m.v * 9, X = px(i); g.fillStyle = css(pc, lerp(1, .62, m.v)); g.fillRect(X - W / 2, 74, W, 500); g.fillRect(X - 31 - m.v * 4, 95, 62 + m.v * 8, 6); g.fillRect(X - 31 - m.v * 4, 121, 62 + m.v * 8, 6); }

  if (near >= 0 && near <= LAST) station(near, C + near * L - m.s, t, L0, w, snowLand, sn);

  // tunnel
  const ta = C + TUNNEL[0] - m.s, tb = C + TUNNEL[1] - m.s;
  if (ta < VW + 80 && tb > -80) {
    const a = Math.max(ta, -4), b = Math.min(tb, VW + 4);
    rect(a, -10, b - a, VH + 20, '#08080b');
    g.fillStyle = 'rgba(80,76,84,.13)'; for (let j = 0; j < 12; j++) g.fillRect(a, 20 + j * 52, b - a, 2);
    g.fillStyle = '#3b3a45'; if (ta > -70) g.fillRect(ta - 60, -10, 62, VH + 20); if (tb < VW + 70) g.fillRect(tb - 2, -10, 62, VH + 20);
    for (let i = Math.floor((a - ta) / 900) + 0; ta + i * 900 < b; i++) { const X = ta + 450 + i * 900; if (X > a && X < b) { halo(X, 170, 190, AMBER, .3); g.fillStyle = 'rgba(255,214,150,.75)'; g.beginPath(); blob(X, 170, 7 + m.v * 28, 5); g.fill(); } }
  }

  // the train going the other way
  const px0 = VW + 60 - (t - 322) * (calm ? 420 : 950), cars = 8, cl = 660;
  if (t > 321 && px0 + cars * cl > -80) {
    for (let c = 0; c < cars; c++) {
      const X = px0 + c * cl; if (X > VW || X + cl < 0) continue;
      rect(X, 175, cl - 26, 330, '#1b1a26'); rect(X, 195, cl - 26, 8, '#33303f'); rect(X, 420, cl - 26, 5, '#6b5a3a'); rect(X + cl - 26, 220, 26, 270, '#0c0b12'); rect(X, 505, cl - 26, 60, '#0b0a10');
      for (let i = 0; i < 2; i++) {
        const x = X + 60 + i * 300, id = c * 2 + i; g.fillStyle = hash(id, 98) < .75 || id === 7 ? '#b98d50' : '#3a3440'; g.beginPath(); g.roundRect(x, 245, 220, 135, 14); g.fill();
        if (id === 7) { g.fillStyle = '#2a1c20'; g.beginPath(); blob(x + 120, 300, 17, 20); g.fill(); fillPoly('#2a1c20', x + 84, 380, x + 100, 325, x + 142, 325, x + 162, 380); rect(x + 52, 366, 46, 14, '#f3e6c4'); fillPoly('#ffd98a', x + 20, 346, x + 28, 322, x + 48, 322, x + 56, 346); }
        else if (hash(id, 99) < .5) { g.fillStyle = '#3c2a28'; g.beginPath(); blob(x + 70, 318, 16, 19); g.fill(); fillPoly('#3c2a28', x + 36, 380, x + 52, 342, x + 90, 342, x + 106, 380); }
      }
    }
  }
  g.restore();

  // falling weather
  const inT = ta < C && tb > C;
  if (w.rain > 0) {
    g.strokeStyle = css(mix(low, [220, 230, 255], .5), .2 * w.rain); g.lineWidth = 1.1; g.beginPath();
    const sl = m.v * 34 + 3;
    for (let i = 0; i < 130; i++) { const q = (hash(i, 25) + t * (1.5 + hash(i, 26))) % 1, x = ((hash(i, 27) + Math.floor(t * (1.5 + hash(i, 26)) + hash(i, 25)) * .37) % 1) * (VW + 60), y = q * 660 - 30; g.moveTo(x, y); g.lineTo(x - sl, y + 26); }
    g.stroke();
  }
  flakeX += dt * (m.v * 420 + 14);
  if (w.snow > 0 && !inT) {
    g.fillStyle = css(mix([255, 255, 255], [196, 210, 240], night), .8 * w.snow); g.beginPath();
    for (const f of flakes) { const W = VW + 40, x = ((f.x * W - flakeX * f.z + Math.sin(t + f.y * 30) * 9) % W + W) % W - 20, y = (f.y * 620 + t * 46 * f.z) % 620 - 10; blob(x, y, 1.1 + f.z * 1.6 + m.v * f.z * 5, 1 + f.z * 1.5); }
    g.fill();
  }

  // drops on the glass
  if (w.rain > .2 && drops.length < 110 && Math.random() < dt * 34 * w.rain) drops.push({ x: Math.random() * VW * 1.1, y: Math.random() * 540 - 10, r: 1.6 + Math.random() * 3.4, v: 0, life: 9 + Math.random() * 14, tail: 0 });
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.life -= dt; if (d.r > 3 || d.v > 0) d.v = Math.min(d.v + dt * d.r * 9 * (Math.random() + .2), 95);
    const vx = -d.v * m.v * .8; d.x += vx * dt; d.y += d.v * dt; d.tail = Math.min(d.tail + d.v * dt, 46);
    if (d.life < 0 || d.y > 610 || d.x < -10) { drops.splice(i, 1); continue; }
    const a = clamp(d.life / 2) * .55;
    if (d.tail > 2) { g.strokeStyle = css(mix(low, [255, 255, 255], .35), a * .35); g.lineWidth = d.r * .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + d.tail * m.v * .62, d.y - d.tail * .78); g.stroke(); g.lineCap = 'butt'; }
    g.fillStyle = css(mix(top, [0, 0, 0], .3), a * .7); g.beginPath(); g.arc(d.x, d.y, d.r, 0, 6.3); g.fill();
    g.fillStyle = css(mix(low, [255, 255, 255], .5), a); g.beginPath(); g.arc(d.x - d.r * .2, d.y + d.r * .25, d.r * .55, 0, 6.3); g.fill();
  }

  // the carriage, faintly, in the glass
  const ref = inT ? 1 : lamp ? night * .34 : 0;
  if (ref > .02) {
    g.globalAlpha = ref; const lx = Math.min(VW * .2, 250), warm = lamp ? 1 : .25;
    g.fillStyle = `rgba(150,92,66,${.24 * warm})`; g.beginPath();
    const sx0 = C + Math.min(60, VW * .05), sw = Math.min(240, VW * .36);
    g.roundRect(sx0, 215, sw, 400, [54, 54, 0, 0]); g.fill();
    g.fillStyle = `rgba(214,190,160,${.2 * warm})`; g.beginPath(); g.roundRect(sx0 + sw * .2, 225, sw * .6, 82, 20); g.fill();
    g.fillStyle = `rgba(226,178,110,${.22 * warm})`; g.fillRect(0, 92, VW, 5); g.fillRect(0, 112, VW, 3); for (let x = 30; x < VW; x += 170) g.fillRect(x, 92, 4, 36);
    if (lamp) { halo(lx, 400, 270, [255, 176, 90], .5); fillPoly('rgba(255,214,140,.62)', lx - 30, 368, lx + 30, 368, lx + 48, 428, lx - 48, 428); g.fillStyle = 'rgba(226,178,110,.45)'; g.fillRect(lx - 3, 430, 6, 180); }
    g.globalAlpha = 1;
  }
}
