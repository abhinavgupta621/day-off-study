// The world outside, painted back to front in units where the window is 600 tall.
'use strict';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// minutes since 21:48 -> [zenith, middle, horizon]
const SKY = [
  [0, '#13203f', '#3a3f63', '#a3695c'], [28, '#0c1530', '#232c50', '#56486a'], [70, '#070c1e', '#101a36', '#22304f'],
  [385, '#070c1e', '#111c39', '#233353'], [425, '#101d3e', '#2b3d66', '#5f6685'], [462, '#2c4273', '#746f94', '#dc8f77'],
  [484, '#4a6da3', '#b295a4', '#f8b27a'], [504, '#6c9ac9', '#d9bfae', '#ffdc9f'],
].map(r => [r[0], hex(r[1]), hex(r[2]), hex(r[3])]);
const skyAt = m => {
  let i = 1; while (i < SKY.length - 1 && m > SKY[i][0]) i++;
  const a = SKY[i - 1], b = SKY[i], u = clamp((m - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map(k => mix(a[k], b[k], u));
};
const BEDTIME = [[0, .72], [60, .55], [150, .24], [270, .08], [390, .12], [440, .3], [480, .22], [504, .1]];
const HORIZON = 338;

function drawScene(c, J, t, Vw, lamp) {
  const [pos, speed] = whereAt(J, t), m = minutesAt(J, t);
  const [zen, mid, hor] = skyAt(m), day = smooth(410, 500, m), lit = table(BEDTIME, m);
  const at = k => land(J, k, pos);
  let wet = 0; for (const L of J.legs) if (L.rain) { const f = (pos - L.x0) / L.len; wet = smooth(.03, .15, f) * (1 - smooth(.86, .98, f)); }
  const snow = at('mountain'), mist = at('moor');
  const half = Vw / 2, E = { t, day, col: '#000', pass: 0 };

  // sky
  const g = c.createLinearGradient(0, 0, 0, HORIZON + 6);
  const grey = mix(zen, [42, 50, 66], .6), dull = k => css(mix(k, grey, wet * .75));
  g.addColorStop(0, dull(zen)); g.addColorStop(.58, dull(mid)); g.addColorStop(1, dull(hor));
  c.fillStyle = g; c.fillRect(0, 0, Vw, HORIZON + 10);

  const starry = (1 - smooth(395, 455, m)) * smooth(8, 60, m) * (1 - wet) * (1 - snow * .6) * lerp(1, .5, lamp);
  if (starry > .01) {
    for (let i = 0; i < 260; i++) {
      const faint = i > 110; if (faint && lamp > .9) break;
      const a = starry * (faint ? .5 * (1 - lamp) : .35 + .65 * hash(i, 12)) * (.8 + .2 * Math.sin(t * (1 + hash(i, 13) * 3) + i));
      const s = faint ? 1 : .8 + hash(i, 14) * 1.5;
      c.fillStyle = `rgba(${hash(i, 15) < .2 ? '255,222,190' : '222,232,255'},${a})`;
      c.fillRect(hash(i, 10) * Vw, Math.pow(hash(i, 11), 1.2) * 320, s, s);
    }
  }
  // moon
  const mu = m / 470, mx = Vw * lerp(.12, .86, mu), my = 305 - Math.sin(clamp(mu) * Math.PI) * 215;
  const moonA = (1 - wet * .85) * (1 - snow * .4) * (1 - day * .7) * smooth(0, 14, m) * (1 - smooth(455, 475, m));
  if (moonA > .01) {
    c.save(); c.globalAlpha = moonA; glow(c, mx, my, 170, 'white', .42);
    disc(c, mx, my, 21, 'rgba(150,164,196,.28)');           // earthshine
    c.translate(mx, my); c.rotate(-.35); c.fillStyle = '#f1ecd9'; c.beginPath(); c.arc(0, 0, 21, -Math.PI / 2, Math.PI / 2);
    const e = 1 - 2 * J.moonPhase; c.ellipse(0, 0, Math.abs(e) * 21, 21, 0, Math.PI / 2, -Math.PI / 2, e > 0); c.fill();
    c.fillStyle = 'rgba(140,146,160,.2)'; if (e < 0) for (const [a, b, r] of [[5, -8, 4.5], [8, 4, 3], [0, 8, 2.5], [-3, -3, 2.5]]) { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); }
    c.restore();
  }
  // sun
  const up = smooth(474, 504, m), sx = half - 55, sy = HORIZON + 28 - up * 72;
  if (up > 0) { glow(c, sx, sy, 460, 'warm', .34 * up); disc(c, sx, sy, 28, css(mix([255, 176, 104], [255, 246, 204], up))); }
  // clouds
  c.save();
  for (let i = 0; i < 9; i++) {
    const w = 260 + hash(i, 20) * 420, x = ((hash(i, 21) * 2200 - pos * .004 - t * .8) % 2200 + 2200) % 2200 - 500, y = 90 + hash(i, 22) * 215, h = 16 + hash(i, 23) * 24;
    c.globalAlpha = lerp(.09, .5, Math.max(smooth(440, 480, m), 1 - smooth(0, 34, m)) * (i % 3 ? 1 : .5)) + wet * .08;
    c.drawImage(GLOW[m > 440 || m < 34 ? (i % 2 ? 'fire' : 'sun') : 'white'], x, y - h / 2, w, h);
  }
  c.restore();

  // ground colours fade towards the horizon with distance
  const base = mix(mix([7, 10, 17], [38, 60, 54], day), mix([74, 90, 122], [150, 165, 190], day), snow * .62);
  const haze = mix(hor, [70, 80, 100], wet * .5);
  const depth = k => mix(base, haze, k);
  const bare = mix([7, 10, 17], [38, 60, 54], day), wood = k => mix(bare, haze, k + snow * .06);   // trees stay dark against snow
  const lay = (k, s) => mix(depth(k), [104, 122, 158], snow * s);
  const colour = { .02: depth(.52), .06: lay(.36, .05), .14: lay(.2, .2), .32: lay(.1, .4), .6: lay(.04, .62), 1: lay(0, .3) };

  const heights = {
    .02: (u, q) => HORIZON + 4 - (8 + 24 * noise(u / 160, 30) + land(J, 'mountain', q) * 34 * fbm(u / 50, 33)) * (1 - land(J, 'sea', q)),
    .06: (u, q) => HORIZON + 6 - (10 + 46 * fbm(u / 170, 36) + land(J, 'mountain', q) * 50 * fbm(u / 60, 39)) * (1 - land(J, 'sea', q)),
    .14: (u, q) => 364 - 34 * fbm(u / 190, 42) + 130 * Math.min(1, land(J, 'sea', q) + land(J, 'lake', q)),
    .32: (u, q) => 414 - 38 * fbm(u / 260, 45) + 92 * Math.min(1, land(J, 'sea', q) + land(J, 'lake', q)),
    .6: (u, q) => 486 - 34 * fbm(u / 420, 48) + 44 * Math.min(1, land(J, 'sea', q) + land(J, 'lake', q)),
  };
  const ridge = p => {
    const step = p < .1 ? 5 : 10, u0 = pos * p - half, f = heights[p];
    c.fillStyle = css(colour[p]); c.beginPath(); c.moveTo(0, 620);
    for (let u = Math.floor(u0 / step) * step; u <= u0 + Vw + step; u += step) c.lineTo(u - u0, f(u, u / p));
    c.lineTo(Vw, 620); c.fill();
  };
  // walk the hashed cells of a layer: f(id, screenX, groundY, trackPosition)
  const cells = (p, size, k, margin, f) => {
    const u0 = pos * p - half;
    for (let i = Math.floor((u0 - margin) / size); i * size < u0 + Vw + margin; i++) {
      const u = (i + .15 + hash(i, k) * .7) * size; f(i, u - u0, heights[p] ? heights[p](u, u / p) : 0, u / p);
    }
  };
  // keep a clearing around, and in front of, anything worth seeing
  const near = (q, p, w) => J.sights.some(s => s.p <= p && Math.abs(s.x - q) * p < (s.p === p ? w : w * .8));
  // peaks: a dark face, and a face turned to the moon
  const alps = () => {
    const found = [];
    cells(.02, 74, 140, 330, (i, x, y, q) => { const m = land(J, 'mountain', q); if (m > .03) found.push([m * (95 + 150 * hash(i, 141)), x, i]); });
    found.sort((a, b) => b[0] - a[0]);
    const deep = mix([26, 34, 56], hor, .22 + day * .35), pale = mix([116, 134, 172], hor, .18 + day * .3);
    for (const [h, x, i] of found) {
      const top = HORIZON + 8 - h, r = h * (.78 + .3 * hash(i, 142)), foot = HORIZON + 10;
      poly(c, [[x - r, foot], [x - r * .52, top + h * .47], [x - r * .38, top + h * .42], [x, top], [x + r * .3, top + h * .34], [x + r * .46, top + h * .4], [x + r, foot]], css(deep));
      const j = k => (hash(i * 9 + k, 143) - .5) * r * .2;
      poly(c, [[x, top], [x + r * .3, top + h * .34], [x + r * .46, top + h * .4], [x + r * .8, top + h * .77], [x + r * .5 + j(1), top + h * .66], [x + r * .42 + j(2), top + h * .84], [x + r * .2 + j(3), top + h * .55], [x + r * .1 + j(4), top + h * .68], [x + r * .03 + j(5) * .5, top + h * .36], [x - r * .05, top + h * .2]], css(pale));
      poly(c, [[x, top], [x - r * .2, top + h * .22], [x - r * .15, top + h * .3], [x - r * .08, top + h * .2]], css(mix(deep, pale, .5)));
    }
  };
  const sights = p => {
    for (const s of J.sights) {
      if (s.p !== p) continue;
      const x = (s.x - pos) * p + half;
      if (x < -700 || x > Vw + 700) continue;
      E.col = css(colour[p]); E.pass = (pos - s.x) / SPEED;
      DRAW[s.draw](c, x, heights[p](s.x * p, s.x) + 2, E);
    }
  };
  const veil = (y, h, a) => {
    if (a < .01) return;
    const v = c.createLinearGradient(0, y - h, 0, y + h), k = mix([128, 142, 170], hor, .35 + day * .5);
    v.addColorStop(0, css(k, 0)); v.addColorStop(.5, css(k, a)); v.addColorStop(1, css(k, 0));
    c.fillStyle = v; c.fillRect(0, y - h, Vw, h * 2);
  };

  alps(); ridge(.02); veil(HORIZON - 4, 40, .1 + mist * .25); ridge(.06);

  // water lies under everything; the nearer land sinks to uncover it
  const w = c.createLinearGradient(0, HORIZON, 0, 520);
  w.addColorStop(0, css(mix(haze, mid, .4))); w.addColorStop(1, css(mix(zen, [3, 6, 14], .35)));
  c.fillStyle = w; c.fillRect(0, HORIZON, Vw, 270);
  if (at('lake') + at('sea') > .02 || J.legs.some(L => (L.kind === 'lake' || L.kind === 'sea') && Math.abs(pos - L.x0) < 9000)) {
    const shine = (x, a, rgb, spread) => {
      for (let i = 0; i < 46; i++) {
        const u = i / 46, y = HORIZON + 2 + u * u * 175, n = Math.sin(t * 1.6 + i * 2.4) + Math.sin(t * 2.7 + i * 5.1);
        const wd = (6 + u * spread) * (.5 + .5 * Math.abs(n) / 2);
        c.fillStyle = `rgba(${rgb},${a * (1 - u * .75)})`; c.fillRect(x - wd / 2 + n * (1 + u * 9), y, wd, 1.1 + u * 1.7);
      }
    };
    if (moonA > .05) shine(mx, .5 * moonA, '235,232,215', 58);
    if (up > .1) shine(sx, .8 * up, '255,226,160', 130);
    for (let i = 0; i < 70; i++) {
      const u = hash(i, 50), y = HORIZON + 4 + u * u * 170, x = ((hash(i, 51) * 1.3 * Vw - pos * (.02 + u * .1)) % (Vw * 1.3) + Vw * 1.3) % (Vw * 1.3) - Vw * .15;
      c.fillStyle = css(mix(haze, [255, 255, 255], .2), .16 + .12 * Math.sin(t + i)); c.fillRect(x, y, 14 + u * 60, 1);
    }
  }
  const lakeside = J.sights.filter(s => ['rowboat', 'island', 'boats', 'lighthouse'].includes(s.draw));
  for (const s of lakeside) {
    const x = (s.x - pos) * s.p + half;
    if (x > -260 && x < Vw + 260) { E.col = css(depth(.12)); E.pass = (pos - s.x) / SPEED; DRAW[s.draw](c, x, 380, E); }
  }

  ridge(.14);
  let list = [];
  cells(.14, 13, 60, 30, (i, x, y, q) => {
    const thick = land(J, 'forest', q) * .9 + land(J, 'mountain', q) * .5 + .16, h = hash(i, 61);
    if (h < thick && !near(q, .14, 110)) list.push([land(J, 'forest', q) + land(J, 'mountain', q) > .4 ? 0 : 1, x, y + 3, 13 + hash(i, 62) * 13]);
  });
  trees(c, css(wood(.16)), list);
  cells(.14, 21, 64, 40, (i, x, y, q) => {
    const s = settled(J, q); if (hash(i, 65) > s * .95 + .05 || near(q, .14, 90) || y > 420) return;
    const tall = q < 11000 && hash(i, 66) < .55 && s > .5, W = tall ? 17 : 14, H = tall ? 28 + hash(i, 67) * 62 : 9;
    if (!tall) return house(c, x, y + 1, W, H, css(depth(.12)), lit, i);
    box(c, x - W / 2, y - H, W, H + 12, css(depth(.13 + hash(i, 68) * .07)));
    for (let a = 0; a < 3; a++) for (let b = 0; b < H / 7 - 1; b++) if (hash(i * 40 + a * 13 + b, 69) < lit * .7) box(c, x - W / 2 + 2.5 + a * 4.6, y - H + 4 + b * 7, 2.6, 3.2, hash(i + b, 70) < .75 ? '#ffc978' : '#cfdcff');
  });
  for (const s of J.sights) if (!lakeside.includes(s) && s.p === .14) {
    const x = (s.x - pos) * .14 + half; if (x < -700 || x > Vw + 700) continue;
    E.col = css(depth(.1)); E.pass = (pos - s.x) / SPEED; DRAW[s.draw](c, x, heights[.14](s.x * .14, s.x) + 2, E);
  }
  veil(388, 46, mist * .5 + .05);

  ridge(.32); list = [];
  cells(.32, 24, 80, 60, (i, x, y, q) => {
    const f = land(J, 'forest', q), mt = land(J, 'mountain', q), moor = land(J, 'moor', q);
    if (hash(i, 81) < (.24 + f * .75 + mt * .22) * (1 - moor * .85) && !near(q, .32, 150)) list.push([f + mt > .4 ? 0 : hash(i, 83) < .16 ? 2 : 1, x, y + 4, 30 + hash(i, 82) * 34 + f * 22]);
  });
  trees(c, css(wood(.07)), list);
  cells(.32, 62, 85, 80, (i, x, y, q) => {
    if (hash(i, 86) < settled(J, q) * .92 && !near(q, .32, 170)) house(c, x, y + 2, 36 + hash(i, 87) * 14, 25 + hash(i, 88) * 9, css(depth(.055 + hash(i, 89) * .05)), lit, i + 500);
  });
  sights(.32); veil(440, 42, mist * .5);

  ridge(.6); list = [];
  cells(.6, 58, 90, 120, (i, x, y, q) => {
    const f = land(J, 'forest', q), k = hash(i, 91);
    if (k < (.13 + f * .75) * (1 - land(J, 'moor', q) * .8) && !near(q, .6, 210)) list.push([f > .4 ? 0 : 1, x, y + 8, 80 + hash(i, 92) * 70 + f * 60]);
  });
  trees(c, css(wood(.03)), list);
  // hedges and fences
  const fence = 1 - Math.min(1, at('forest') + at('sea') + at('lake'));
  if (fence > .3) {
    c.strokeStyle = css(depth(.13)); c.lineWidth = 1.6; c.beginPath();
    cells(.6, 40, 95, 60, (i, x, y) => { c.moveTo(x, y + 5); c.lineTo(x, y - 13); }); c.stroke();
  }
  sights(.6);

  trackside(c, J, t, pos, speed, half, Vw, colour[1], depth, E, m, day);

  // weather between us and all that
  if (wet > .02) {
    c.strokeStyle = `rgba(190,205,232,${.24 * wet})`; c.lineWidth = 1; c.beginPath();
    const slant = speed * 34;
    for (let i = 0; i < 130; i++) { const y = ((hash(i, 100) * 660 + t * 900) % 660) - 40, x = ((hash(i, 101) * Vw - pos * .7) % Vw + Vw) % Vw; c.moveTo(x, y); c.lineTo(x - slant, y + 26); }
    c.stroke();
  }
  if (snow > .02) {
    c.fillStyle = `rgba(232,240,255,${.8 * snow})`; c.beginPath();
    for (let i = 0; i < 190; i++) {
      const d = hash(i, 105), y = (hash(i, 103) * 620 + t * (28 + d * 45)) % 620 - 10, x = ((hash(i, 104) * Vw - pos * (.12 + d * .55) + Math.sin(t + i) * 12) % Vw + Vw) % Vw, r = .7 + d * 1.9;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
    }
    c.fill();
  }
  return { pos, speed, wet, day, m };
}

function trackside(c, J, t, pos, speed, half, Vw, col, depth, E, m, day) {
  c.fillStyle = css(col); c.fillRect(0, 566, Vw, 60);
  // grass on the embankment
  c.beginPath(); const u0 = pos - half;
  for (let i = Math.floor(u0 / 22); i * 22 < u0 + Vw + 22; i++) { const x = i * 22 - u0, h = 7 + hash(i, 110) * 17; c.moveTo(x - 7, 568); c.lineTo(x + hash(i, 111) * 9 - 3, 568 - h); c.lineTo(x + 7, 568); }
  c.fill();
  // our own windows, thrown on the ground: patches that keep pace while the grass runs through them
  const thrown = (1 - day) * .9;
  if (thrown > .02) {
    const wob = Math.sin(pos / 130) * 3 + Math.sin(pos / 47) * 1.5, G = c.createLinearGradient(0, 500, 0, 600);
    G.addColorStop(0, 'rgba(255,196,110,0)'); G.addColorStop(1, `rgba(255,196,110,${.2 * thrown})`);
    // three nested passes, the first unclipped, so each patch has a soft edge
    for (const [grow, share] of [[null, .22], [20, .36], [0, .3], [-18, .3]]) {
    c.save();
    if (grow !== null) {
      c.beginPath();
      for (let k = -4; k <= 4; k++) { const x = half + k * 300; c.moveTo(x - 92 - grow, 604); c.lineTo(x + 92 + grow, 604); c.lineTo(x + 112 + grow, 508 + wob); c.lineTo(x - 112 - grow, 508 + wob); c.closePath(); }
      c.clip();
    }
    c.globalAlpha = share; c.fillStyle = G; c.fillRect(0, 495, Vw, 110);
    c.fillStyle = `rgba(214,178,104,${.36 * thrown})`; c.beginPath();
    for (let r = 0; r < 3; r++) for (let i = Math.floor(u0 / 15); i * 15 < u0 + Vw + 15; i++) {
      const x = (i + hash(i, 120 + r)) * 15 - u0, y = 545 + r * 22 + hash(i, 124 + r) * 16, h = 6 + hash(i, 128 + r) * 13;
      c.moveTo(x - 1.6, y); c.lineTo(x + hash(i, 132 + r) * 10 - 5 - speed * 3, y - h); c.lineTo(x + 1.6, y);
    }
    c.fill(); c.restore();
    }
  }
  // trunks close enough to flicker
  for (let i = Math.floor((u0 - 80) / 300); i * 300 < u0 + Vw + 80; i++) {
    const X = (i + hash(i, 112) * .8) * 300;
    if (hash(i, 113) < land(J, 'forest', X) * .55 && !J.sights.some(s => Math.abs(s.x - X) < 800) && !J.stations.some(s => Math.abs(s.x - X) < 1100)) { const x = X - u0, w = 9 + hash(i, 114) * 13; poly(c, [[x - w, 600], [x + w, 600], [x + w * .6, -10], [x - w * .6, -10]], css(depth(.01))); }
  }
  // telegraph poles, wires sagging between
  const GAP = 860, top = 212; c.strokeStyle = css(mix(col, [0, 0, 0], .35), .85); c.lineWidth = 1.3; c.beginPath();
  for (let i = Math.floor(u0 / GAP) - 1; i * GAP < u0 + Vw; i++) for (const d of [0, 15]) { const x = i * GAP - u0 + 430; c.moveTo(x, top + d); c.quadraticCurveTo(x + GAP / 2, top + d + 74, x + GAP, top + d); }
  c.stroke();
  for (let i = Math.floor((u0 - 500) / GAP); i * GAP < u0 + Vw; i++) { const x = i * GAP - u0 + 430; c.fillStyle = css(mix(col, [0, 0, 0], .4)); c.fillRect(x - 4, top - 16, 8, 400); c.fillRect(x - 24, top - 2, 48, 5); c.fillRect(x - 19, top + 13, 38, 4); }

  for (const s of J.stations) {
    const X = s.x - u0; if (X < -1300 || X > Vw + 1300) continue;
    const L = 1050, on = 1 - smooth(.6, .95, day);
    // fence, waiting room
    c.fillStyle = '#0d1119'; for (let x = -L + 40; x < L; x += 26) c.fillRect(X + x, 462, 4, 46); c.fillRect(X - L + 30, 470, L * 2 - 60, 4);
    const B = X + 460; box(c, B - 165, 372, 330, 140, '#3a2420'); poly(c, [[B - 190, 374], [B + 190, 374], [B + 150, 322], [B - 150, 322]], '#161a24');
    for (const d of [-130, -70, 40, 100]) { box(c, B + d - 2, 402, 40, 62, '#120d0c'); box(c, B + d + 1, 405, 34, 56, '#f2b765'); box(c, B + d + 16, 405, 3, 56, '#120d0c'); }
    box(c, B - 18, 402, 40, 108, '#24453b'); glow(c, B, 430, 260, 'warm', .4 * on);
    // paving
    const p = c.createLinearGradient(0, 506, 0, 600), lum = mix([54, 50, 52], [118, 112, 108], day);
    p.addColorStop(0, css(mix(lum, [0, 0, 0], .25))); p.addColorStop(1, css(lum)); c.fillStyle = p;
    c.beginPath(); c.moveTo(X - L - 80, 600); c.lineTo(X - L, 506); c.lineTo(X + L, 506); c.lineTo(X + L + 80, 600); c.fill();
    c.fillStyle = '#d9d3c2aa'; c.fillRect(X - L - 60, 584, L * 2 + 120, 5);
    // lamps
    for (let k = -3; k <= 3; k++) {
      const x = X - 185 + k * 370; if (x < X - L || x > X + L) continue;
      box(c, x - 3, 322, 6, 192, '#11161a'); box(c, x - 8, 506, 16, 9); poly(c, [[x - 13, 318], [x + 13, 318], [x + 5, 306], [x - 5, 306]]); box(c, x - 8, 318, 16, 20, css(mix([176, 184, 186], [255, 227, 166], on)));
      glow(c, x, 330, 190, 'warm', .85 * on); c.save(); c.translate(x, 530); c.scale(1, .16); glow(c, 0, 0, 190, 'warm', .6 * on); c.restore();
      if (s.scene === 'moth' && k === 0) { const a = t * 3.1, bx = x + Math.cos(a) * 25 + Math.sin(a * 2.3) * 8, by = 327 + Math.sin(a * 1.4) * 17, f = Math.abs(Math.sin(t * 22)) * 6 + 2; poly(c, [[bx, by + 3], [bx - f, by - 4], [bx, by - 1], [bx + f, by - 4]], '#f7ecd0'); }
    }
    // name board
    c.font = '600 27px "Gill Sans","Gill Sans Nova","Gill Sans MT",Cabin,Lato,"Trebuchet MS",sans-serif';
    const w = c.measureText(s.name).width + 46, N = X + 65;
    box(c, N - w / 2 + 14, 400, 6, 112, '#11161a'); box(c, N + w / 2 - 20, 400, 6, 112);
    box(c, N - w / 2, 384, w, 48, '#efe6cf'); box(c, N - w / 2 + 4, 388, w - 8, 40, '#1d4a42');
    c.fillStyle = '#f5eed9'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.name, N, 409);
    SCENE[s.scene](c, X - 100, 526, E);
  }
}
