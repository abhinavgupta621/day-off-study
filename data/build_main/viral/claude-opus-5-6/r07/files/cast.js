// Who is where, doing what. Positions are pure functions of the hour, so the day can be scrubbed either way.
const DAY = [ // from, to, x, activity
  [0, 4.95, 192, 'sleep'], [5.35, 6.9, 641, 'mug'], [7.5, 9.15, 1222, 'fish'], [9.3, 11.3, 1222, 'row'],
  [11.9, 14.1, 462, 'read'], [14.4, 16.8, 575, 'kite'], [17.4, 19.35, 1222, 'dangle'],
  [19.75, 21.7, 788, 'fire'], [22, 23.4, 540, 'scope'], [23.75, 24, 192, 'sleep'],
];
const CAT = [
  [0, 5.12, 240, 'curl'], [5.5, 7.05, 594, 'sit'], [7.65, 11.45, 1186, 'sit'], [12.05, 14.25, 520, 'curl'], [14.45, 16.95, 505, 'sit'],
  [17.55, 19.45, 1184, 'sit'], [19.9, 21.8, 736, 'curl'], [22.1, 23.5, 485, 'sit'], [23.85, 24, 240, 'curl'],
];
const LINES = [
  [0, 'Asleep. The lighthouse has this part covered.'], [2.6, 'Still asleep. It counts as doing something.'],
  [4.6, 'One window lit. Kettle on.'], [5.1, 'Front-row seat. Bring your own mug.'], [6, 'There it is. Punctual, as always.'],
  [6.9, 'Down to the jetty with a rod and no particular plan.'], [8.1, 'No fish. The cat is taking this harder than I am.'],
  [9.2, 'Borrowed the boat.'], [10.15, 'Rowed to the middle to see what was there. Nothing. Lovely.'], [11.1, 'Back in for a sandwich.'],
  [11.9, 'Page one.'], [12.8, 'Still page one.'], [14.1, 'Wind’s up. Kite’s up.'], [15.6, 'Held on to a string for an hour. Would recommend.'],
  [16.8, 'Walking slowly, on purpose.'], [17.5, 'Feet over the edge.'], [18.6, 'Watching it all the way down.'],
  [19.4, 'Small fire. Marshmallow. Burnt it. Ate it anyway.'], [20.8, 'The town puts itself to bed, one window at a time.'],
  [21.7, 'Counted the stars. Lost count. Started again.'], [23.35, 'Nothing got finished today. Good.'],
];
const lineAt = h => LINES.reduce((a, l) => l[0] <= h ? l : a)[1];

function pathY(x) { return lerp(groundY(x), 762, ss(872, 906, x)); }
function whereabouts(plan, h) {
  for (let i = 0; i < plan.length; i++) {
    const [a, b, x, act] = plan[i];
    if (h >= a && h <= b) return { x, y: pathY(x), act, u: (h - a) / (b - a) };
    const n = plan[i + 1];
    if (n && h > b && h < n[0]) {
      const k = (h - b) / (n[0] - b), wx = lerp(x, n[2], lerp(k, ss(0, 1, k), .5));
      if (Math.abs(n[2] - x) < 1) return { x, y: pathY(x), act: 'stand', u: k, dir: 1 };
      return { x: wx, y: pathY(wx), act: 'walk', dir: Math.sign(n[2] - x), u: k };
    }
  }
}
function boatAt(h) {
  const out = ss(9.3, 10.1, h) * (1 - ss(10.75, 11.3, h));
  return { x: lerp(1292, 745, out), y: lerp(782, 636, out), s: lerp(1, .74, out), dir: h > 10.75 ? 1 : -1, moving: (h > 9.32 && h < 10.08) || (h > 10.77 && h < 11.28) };
}

// ---------- the figure ----------
function drawFigure(p, w, h, t, s = 1.18) {
  const { act } = w; if (act === 'sleep') return;
  let dir = w.dir || 1, hip = [0, -19], neck = [1, -36], head = [2, -47], feet = [[-3, 0], [4, 0]], knees = null, hands = [[-3, -21], [6, -21]], tilt = 0;
  const br = Math.sin(t * 1.6) * .5; // breathing
  if (act === 'walk') {
    const ph = w.x * .085, a = Math.sin(ph) * 9;
    feet = [[a, -Math.max(0, Math.cos(ph)) * 4], [-a, -Math.max(0, -Math.cos(ph)) * 4]]; hands = [[-a * .8 + 2, -22], [a * .8 + 2, -22]];
    hip[1] += Math.abs(Math.cos(ph)); neck = [2.5, -36 + Math.abs(Math.cos(ph))]; head = [4, neck[1] - 11];
  } else if (act === 'mug') { hip = [0, -20]; knees = [[13, -18], [14, -18]]; feet = [[12, 0], [15, 0]]; neck = [-3, -37]; head = [-1, -48]; hands = [[3, -23], lerpPt([10, -29], [6, -42], ss(.86, 1, Math.sin(t * .5)))]; }
  else if (act === 'fish' || act === 'dangle') {
    const k = Math.sin(t * 1.1) * 3; hip = [0, -5]; knees = [[13, -4], [14, -4]]; feet = [[14 + k, 11], [15 - k, 12]]; neck = [-1, -22]; head = [1, -33];
    hands = act === 'fish' ? [[11, -14], [13, -15]] : [[-9, -1], [-7, -1]];
  } else if (act === 'row') { const k = boatAt(h).moving ? Math.sin(t * 2.4) : 0; hip = [0, -6]; knees = [[11, -9], [12, -9]]; feet = [[16, -2], [17, -2]]; neck = [-2 - k * 5, -23]; head = [-1 - k * 6, -34]; hands = [[9 - k * 5, -15], [10 - k * 5, -15]]; }
  else if (act === 'read') { hip = [0, -5]; knees = [[11, -15], [15, -9]]; feet = [[19, 0], [27, 0]]; neck = [-9, -20]; head = [-10, -31]; hands = w.u < .42 ? [[5, -19], [6, -18]] : [[3, -5], [4, -4]]; }
  else if (act === 'kite') { const k = Math.sin(t * .9) * 2; neck = [-3, -35]; head = [-3, -46]; hands = [[11, -36 + k], [13, -40 + k]]; feet = [[-7, 0], [5, 0]]; }
  else if (act === 'fire') { hip = [0, -11]; knees = [[12, -13], [13, -12]]; feet = [[14, 0], [17, 0]]; neck = [1, -28]; head = [3, -39]; hands = [[13, -17], [14, -19]]; }
  else if (act === 'scope') { hip = [-6, -19]; neck = [2, -33]; head = [9, -41]; hands = [[15, -34], [11, -25]]; feet = [[-9, 0], [2, 0]]; }

  const skin = p.lit('#c68a63'), top = p.lit('#dc4a33'), top2 = p.lit('#b93a2b'), leg = p.lit('#2f4068'), leg2 = p.lit('#25335a'), shoe = p.lit('#f3e6cd');
  g.save(); g.translate(w.x, w.y); g.scale(s * dir, s); g.rotate(tilt);
  const limb = (a, b, c, wd, col) => b ? line(wd, col, a, b, c) : line(wd, col, a, c);
  const sh = [neck[0], neck[1] + 4];
  limb(sh, null, hands[0], 4.6, top2); g.fillStyle = skin; blob(hands[0][0], hands[0][1], 2.5);
  for (const i of [0, 1]) { limb(hip, knees && knees[i], feet[i], 5.6, i ? leg : leg2); line(4, shoe, [feet[i][0], feet[i][1] - 1.5], [feet[i][0] + 3.5, feet[i][1] - 1.5]); }
  line(13, top, [hip[0], hip[1] - 4], [neck[0], neck[1] + 5 + br * .4]);
  g.fillStyle = skin; blob(head[0], head[1] + br, 8);
  // hair, then a straw hat for the bright hours
  g.fillStyle = p.lit('#3b2a2c'); g.beginPath(); g.arc(head[0] - 1, head[1] - 1 + br, 8.6, Math.PI * .72, Math.PI * 1.88); g.fill();
  if (h > 7 && h < 17.4 && !(act === 'read' && w.u >= .42)) {
    line(3.2, p.lit('#ecc878'), [head[0] - 13, head[1] - 4 + br], [head[0] + 13, head[1] - 5 + br]);
    g.fillStyle = p.lit('#f3d48a'); g.beginPath(); g.ellipse(head[0], head[1] - 5 + br, 8, 8, 0, Math.PI, TAU); g.fill();
    line(2, p.lit('#dc4a33'), [head[0] - 7.5, head[1] - 6.5 + br], [head[0] + 7.5, head[1] - 6.8 + br]);
  }
  // props
  const H = hands[1];
  if (act === 'mug') {
    g.fillStyle = p.lit('#fff6e2'); g.fillRect(H[0], H[1] - 6, 7, 8);
    for (let i = 0; i < 3; i++) { const k = (t * .3 + i / 3) % 1; g.fillStyle = css([255, 255, 255], .4 * (1 - k)); blob(H[0] + 4 + Math.sin(k * 8) * 2, H[1] - 9 - k * 15, 1.4 + k * 2); }
  }
  if (act === 'read') {
    const cover = p.lit('#3f8b91'), page = p.lit('#fff6e2');
    if (w.u < .42) { poly(cover, [5, -28], [15, -31], [15, -17], [6, -14]); poly(page, [4, -27], [12, -29], [12, -17], [5, -15]); }
    else { // book over the face
      g.save(); g.translate(head[0] + 2, head[1] - 3 + br); g.rotate(-.25); poly(cover, [-9, 0], [0, -7], [9, 0], [8, 3], [0, -3], [-8, 3]); g.restore();
      for (let i = 0; i < 3; i++) { const k = (t * .16 + i / 3) % 1; g.font = `${7 + k * 8}px "Gill Sans",sans-serif`; g.fillStyle = css([255, 250, 230], Math.sin(k * Math.PI) * .95); g.fillText('z', head[0] + 9 + k * 20, head[1] - 10 - k * 28); }
    }
  }
  limb(sh, null, H, 4.8, top); g.fillStyle = skin; blob(H[0], H[1], 2.6);
  if (act === 'fire') { line(1.5, p.lit('#7a4c36'), H, [40, -21]); g.fillStyle = w.u > .3 ? '#4b332c' : p.lit('#fff6e2'); g.beginPath(); g.roundRect(37, -25, 8, 7, 2); g.fill(); }
  if (act === 'scope') {
    line(2.4, p.lit('#7a4c36'), [24, -34], [16, 0]); line(2.4, p.lit('#7a4c36'), [24, -34], [25, 0]); line(2.4, p.lit('#7a4c36'), [24, -34], [34, 0]);
    line(6, p.lit('#d9b45f'), [16, -39], [31, -53]); line(8.5, p.lit('#efe0c0'), [31, -53], [42, -63]);
  }
  g.restore();
  const at = q => [w.x + q[0] * s * dir, w.y + q[1] * s];
  if (act === 'fish') {
    const a = at(H), tip = [a[0] + 74, a[1] - 52], bob = [a[0] + 112, 798 + Math.sin(t * 1.7) * 2];
    line(2, p.lit('#7a4c36'), a, tip); g.lineWidth = 1; g.strokeStyle = css([255, 255, 255], .65); g.beginPath(); g.moveTo(...tip); g.quadraticCurveTo(tip[0] + 25, tip[1] + 50, ...bob); g.stroke();
    g.fillStyle = p.lit('#fff6e2'); blob(bob[0], bob[1], 3.4); g.fillStyle = p.lit('#dc4a33'); blob(bob[0], bob[1] - 2, 3.2, 2.2);
  }
  if (act === 'kite') {
    const up = ss(0, .1, w.u) * (1 - ss(.93, 1, w.u)), a = at(H), k = [a[0] + up * (235 + Math.sin(t * .6) * 38) + 14, a[1] - up * (315 + Math.sin(t * .83) * 26) - 6];
    g.lineWidth = 1; g.strokeStyle = css([255, 255, 255], .7); g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(lerp(a[0], k[0], .6), lerp(a[1], k[1], .3), ...k); g.stroke();
    g.save(); g.translate(...k); g.rotate(.45 + Math.sin(t * 1.1) * .16);
    g.lineWidth = 2; g.strokeStyle = p.lit('#fff1c9'); g.beginPath(); g.moveTo(0, 26);
    for (let i = 1; i <= 16; i++) g.lineTo(Math.sin(t * 4 - i * .6) * i * .55, 26 + i * 4); g.stroke();
    poly(p.lit('#dc4a33'), [0, -28], [20, -5], [0, 28]); poly(p.lit('#f4b942'), [0, -28], [-20, -5], [0, 28]);
    poly(p.lit('#fff1c9'), [0, -28], [20, -5], [0, -5]); poly(p.lit('#3f8b91'), [0, -28], [-20, -5], [0, -5]);
    g.restore();
  }
}
const lerpPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// ---------- the cat ----------
function drawCat(p, w, t, hop) {
  const fur = p.lit('#e08a3c'), dark = p.lit('#b9662a'), pale = p.lit('#fbe3c0'), d = w.dir || 1, tail = Math.sin(t * 1.3);
  g.save(); g.translate(w.x, w.y - hop); g.scale(d * 1.12, 1.12);
  const face = (x, y) => {
    poly(fur, [x - 6, y - 2], [x - 5, y - 11], [x, y - 5]); poly(fur, [x + 6, y - 2], [x + 5, y - 11], [x, y - 5]);
    g.fillStyle = fur; blob(x, y, 6.6, 5.8); g.fillStyle = pale; blob(x + 3, y + 2.2, 3, 2.2);
  };
  const curve = (...q) => { g.lineWidth = 3.8; g.lineCap = 'round'; g.strokeStyle = dark; g.beginPath(); g.moveTo(q[0], q[1]); g.bezierCurveTo(...q.slice(2)); g.stroke(); };
  if (w.act === 'walk') {
    const ph = w.x * .16;
    curve(-12, -13, -20, -16, -17, -26, -21 + tail * 3, -30);
    for (const [x, o] of [[-9, 0], [-6, Math.PI], [6, Math.PI], [9, 0]]) line(3.2, o ? dark : fur, [x, -9], [x + Math.sin(ph + o) * 4, -Math.max(0, Math.cos(ph + o)) * 2]);
    line(9.5, fur, [-9, -12], [8, -12.5]); for (const x of [-7, -2, 3]) line(1.7, dark, [x, -16.5], [x - 1, -11.5]);
    face(14, -19);
  } else if (w.act === 'curl') {
    const b = Math.sin(t * 1.2) * .5; g.fillStyle = fur; blob(0, -7 - b / 2, 15, 7.5 + b); for (const x of [-6, -1, 4]) line(1.7, dark, [x, -14], [x - 1, -9.5]);
    face(11, -7); curve(-13, -5, -11, 1, 0, 1, 7, -1);
  } else {
    curve(-6, -2, -16, -1, -18, -8 - tail * 3, -21, -12 - tail * 5);
    g.fillStyle = fur; g.beginPath(); g.moveTo(-9, 0); g.bezierCurveTo(-12, -13, -2, -20, 3, -20); g.bezierCurveTo(9, -18, 7, -6, 8, 0); g.fill();
    for (const y of [-14, -10, -6]) line(1.7, dark, [-7 + (-14 - y) * .3, y], [-2, y - 1]);
    g.fillStyle = pale; blob(5, -11, 2.4, 4.5); face(4, -23);
  }
  g.restore();
}

// ---------- boat, whale, fire, and passers-by ----------
function drawBoat(p, h, t, w) {
  const b = boatAt(h), bob = Math.sin(t * 1.2) * 1.6, row = w.act === 'row';
  g.fillStyle = css(mix(p.near, [0, 0, 20], .4), .35); blob(b.x, b.y + 6, 50 * b.s, 6 * b.s);
  if (row) drawFigure(p, { ...w, x: b.x, y: b.y + bob - 4 * b.s, dir: -b.dir }, h, t, 1.18 * b.s);
  g.save(); g.translate(b.x, b.y + bob); g.scale(b.s * b.dir, b.s); g.rotate(Math.sin(t * .9) * .025);
  g.fillStyle = p.lit('#f5ead2'); g.beginPath(); g.moveTo(-46, -17); g.quadraticCurveTo(0, -5, 52, -21); g.quadraticCurveTo(40, 9, 20, 9); g.lineTo(-28, 9); g.quadraticCurveTo(-42, 6, -46, -17); g.fill();
  g.fillStyle = p.lit('#3f8b91'); g.beginPath(); g.moveTo(-45, -9); g.quadraticCurveTo(0, 3, 48, -12); g.quadraticCurveTo(38, 9, 20, 9); g.lineTo(-28, 9); g.quadraticCurveTo(-41, 6, -45, -9); g.fill();
  const k = b.moving && row ? Math.sin(t * 2.4) : .3, lift = b.moving && row ? Math.cos(t * 2.4) : 0;
  line(3, p.lit('#a86e48'), [-6 + k * 5, -20], [6 - k * 26, 9 - lift * 7]); line(6, p.lit('#a86e48'), [4 - k * 23, 5 - lift * 6], [7 - k * 29, 12 - lift * 7]);
  g.restore();
}
function drawWhale(p, h, t) { // directly behind the rower, who never notices
  const u = (h - 10.22) / .5; if (u < 0 || u > 1) return;
  const x = 905 - u * 50, up = Math.sin(u * Math.PI), y = 606;
  g.save(); g.beginPath(); g.rect(x - 160, y - 160, 320, 160); g.clip();
  const body = p.lit('#3d5f7d', .08), rise = up * 40;
  g.fillStyle = body; g.beginPath(); g.ellipse(x, y + 40 - rise, 92, 36, 0, 0, TAU); g.fill();
  const tx = x + 104, ty = y + 34 - up * 62 + Math.sin(t * .9) * 2;
  g.beginPath(); g.moveTo(tx - 14, y + 30); g.quadraticCurveTo(tx + 4, ty + 26, tx - 2, ty); g.bezierCurveTo(tx - 14, ty - 17, tx - 30, ty - 15, tx - 36, ty - 20); g.bezierCurveTo(tx - 28, ty + 4, tx - 14, ty + 8, tx, ty + 6);
  g.bezierCurveTo(tx + 16, ty + 6, tx + 30, ty, tx + 36, ty - 22); g.bezierCurveTo(tx + 28, ty - 14, tx + 14, ty - 16, tx + 5, ty); g.quadraticCurveTo(tx + 16, ty + 26, tx + 8, y + 30); g.fill();
  g.fillStyle = '#fff'; blob(x - 64, y + 34 - rise, 2.2);
  const sp = ss(.25, .4, u) * (1 - ss(.62, .8, u));
  if (sp > 0) for (let i = 0; i < 26; i++) { const k = (t * .75 + i / 26) % 1, side = (i % 5 - 2) * 6.5; g.fillStyle = css([255, 255, 255], sp * .8 * (1 - k)); blob(x - 40 + side * k * 2, y + 6 - rise - Math.sin(k * 2.5) * 56, 3.2 - k); }
  g.restore();
  for (const [o, w] of [[0, 96], [104, 20]]) { g.fillStyle = css([255, 255, 255], .45 * up); blob(x + o, y, w * up, 2.4); }
}
function drawFire(p, h, t) {
  const x = 840, y = groundY(840) + 3;
  line(11, p.lit('#7a5a48'), [772, groundY(788) - 5], [804, groundY(788) - 3]); // the sitting log
  for (const [a, b] of [[-14, 12], [-11, 15], [12, -13]]) line(5, p.lit('#5b4038'), [x + a, y], [x + b, y - 7]);
  const f = ss(19.6, 19.95, h) * (1 - ss(21.5, 22.1, h)), ember = ss(19.6, 20, h) * (1 - ss(22, 23.6, h));
  glow(x, y - 6, 60, [255, 90, 30], ember * .5);
  if (f <= .01) return;
  const fl = .9 + .1 * Math.sin(t * 9) * Math.sin(t * 5.3);
  glow(x, y - 18, 250 * fl, [255, 140, 50], .55 * f);
  for (const [w, hh, col, sp] of [[15, 42, '#ef6a2c', 7], [10, 30, '#ffab3d', 9], [5.5, 18, '#fff0ad', 11]]) {
    const s = Math.sin(t * sp) * 3, tip = hh * f * (1 + .12 * Math.sin(t * sp * 1.3));
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w, y - 5); g.quadraticCurveTo(x - w, y - tip * .5, x + s, y - tip - 5); g.quadraticCurveTo(x + w, y - tip * .5, x + w, y - 5); g.quadraticCurveTo(x, y + 2, x - w, y - 5); g.fill();
  }
  for (let i = 0; i < 12; i++) { const k = (t * .35 + i / 12) % 1; g.fillStyle = css([255, 190, 90], f * (1 - k)); blob(x + Math.sin(i * 7 + k * 5) * (6 + k * 26), y - 24 - k * 105, 1.5); }
}
function drawGulls(p, h, t) {
  const day = ss(6, 7, h) * (1 - ss(18.8, 19.8, h)); if (day <= 0) return;
  for (let i = 0; i < 7; i++) {
    const a = t * (.09 + i * .006) + i * 1.7, x = 760 + Math.cos(a) * (330 + i * 42), y = 300 + Math.sin(a * 1.7 + i) * 95 - i * 9, f = Math.sin(t * 5 + i * 2) * (Math.sin(t * .5 + i) > 0 ? 4 : .8), s = .75 + i % 3 * .22;
    g.lineWidth = 2.3 * s; g.strokeStyle = css(mix([255, 255, 255], p.low, .1), day); g.lineCap = 'round'; g.beginPath();
    g.moveTo(x - 13 * s, y - f * s); g.quadraticCurveTo(x - 5 * s, y - 6 * s, x, y); g.quadraticCurveTo(x + 5 * s, y - 6 * s, x + 13 * s, y - f * s); g.stroke();
  }
}
function drawFireflies(h, t) {
  const n = ss(19.9, 20.8, h) * (1 - ss(22.8, 23.8, h)); if (n <= 0) return;
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 27 + Math.sin(t * .4 + i * 2.1) * 32, y = groundY(x) - 8 - (i * 37 % 62) + Math.sin(t * .7 + i) * 13, a = Math.max(0, Math.sin(t * 1.3 + i * 2.7)) * n;
    glow(x, y, 15, [205, 235, 90], a * .8); g.fillStyle = css([240, 255, 160], a); blob(x, y, 1.7);
  }
}
