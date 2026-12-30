'use strict';
/* Platforms and whoever is on them. Each figure stands with its feet at (x, y). */
const INK = () => css(mix(F.sky.gnd, [6, 7, 11], .72));

function person(x, y, h, o = {}) {
  const s = h / 100; g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s);
  g.fillStyle = o.coat || INK();
  g.fillRect(-9, -36, 7, 36); g.fillRect(2, -36, 7, 36); g.fillRect(-11, -4, 10, 4); g.fillRect(1, -4, 11, 4);
  g.beginPath(); g.moveTo(-8, -82); g.quadraticCurveTo(0, -86, 8, -82); g.lineTo(15, o.long ? -14 : -30); g.lineTo(-15, o.long ? -14 : -30); g.closePath(); g.fill();
  g.beginPath(); g.arc(0, -92, 7.5, 0, 7); g.fill();
  if (o.hat) { g.fillRect(-12, -98, 24, 3); g.beginPath(); g.roundRect(-7, -108, 14, 12, 3); g.fill(); }
  if (o.scarf) { g.fillStyle = o.scarf; g.fillRect(-8, -86, 16, 5); g.beginPath(); g.moveTo(-6, -84); g.lineTo(-22 - 4 * Math.sin(F.now * 3), -74); g.lineTo(-18, -68); g.lineTo(-3, -80); g.fill(); g.fillStyle = o.coat || INK(); }
  g.strokeStyle = o.coat || INK(); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9, -78); g.lineTo(-15, -46);
  if (o.wave) { const a = -.95 + .4 * Math.sin(F.now * 5); g.moveTo(9, -78); g.lineTo(24, -90); g.lineTo(24 + 21 * Math.cos(a), -90 + 21 * Math.sin(a)); } else { g.moveTo(9, -78); g.lineTo(15, -46); }
  g.stroke(); g.restore();
}
function suitcase(x, y, w) { g.fillStyle = '#5a3222'; g.fillRect(x, y - w * .72, w, w * .72); g.strokeStyle = '#2c1810'; g.lineWidth = 2.5; g.strokeRect(x + w * .33, y - w * .86, w * .34, w * .14); g.fillStyle = '#b98f57'; g.fillRect(x + w * .16, y - w * .72, 3, w * .72); g.fillRect(x + w * .8, y - w * .72, 3, w * .72); }

function cat(x, y, s) {
  g.fillStyle = '#17120f'; g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  g.moveTo(-10, 0); g.quadraticCurveTo(-15, -22, -2, -27); g.lineTo(-4, -40); g.lineTo(1, -35); g.lineTo(7, -35); g.lineTo(12, -40); g.lineTo(11, -27); g.quadraticCurveTo(12, -12, 9, 0); g.closePath(); g.fill();
  g.strokeStyle = '#17120f'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -2); g.quadraticCurveTo(-26, 0, -25 + 4 * Math.sin(F.now * 1.6), -18); g.stroke();
  if (Math.sin(F.now * .9) > -.94) { g.fillStyle = '#ffd36a'; g.fillRect(0, -32, 2.4, 2.4); g.fillRect(6, -32, 2.4, 2.4); }
  g.restore();
}
function fox(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); const c = '#a9501f';
  g.fillStyle = c; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-20, -24, -2, -36); g.lineTo(-3, -56); g.lineTo(4, -48); g.lineTo(12, -48); g.lineTo(17, -57); g.lineTo(18, -43); g.lineTo(31, -34); g.lineTo(13, -30); g.quadraticCurveTo(15, -14, 12, 0); g.closePath(); g.fill();
  g.fillStyle = '#efe2cf'; g.beginPath(); g.moveTo(31, -34); g.lineTo(13, -30); g.quadraticCurveTo(12, -20, 5, -12); g.quadraticCurveTo(2, -28, 14, -37); g.closePath(); g.fill();
  const w = 3 * Math.sin(F.now * 1.1);
  g.fillStyle = c; g.beginPath(); g.moveTo(-12, -3); g.quadraticCurveTo(-34, -20 + w, -50, -7 + w); g.quadraticCurveTo(-34, 5, -8, 1); g.fill();
  g.fillStyle = '#efe2cf'; g.beginPath(); g.ellipse(-46, -7 + w, 7, 4, .3, 0, 7); g.fill();
  g.fillStyle = '#1c0f08'; g.fillRect(14, -41, 3, 3); g.beginPath(); g.arc(31, -34, 2, 0, 7); g.fill(); g.fillRect(2, -7, 4, 7); g.fillRect(9, -7, 4, 7);
  g.restore();
}
function sheep(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#1d1a1a'; for (const a of [-20, -10, 9, 18]) g.fillRect(a, -18, 5, 18);
  g.fillStyle = '#c9c5bb'; g.beginPath(); for (const [a, b, r] of [[-18, -28, 13], [-6, -34, 14], [8, -33, 14], [18, -27, 12], [0, -24, 16]]) blob(a, b, r, r * .9); g.fill();
  const nod = 2 * Math.sin(F.now * .8); g.fillStyle = '#1d1a1a'; g.beginPath(); g.ellipse(33, -37 + nod, 10, 6.5, .45, 0, 7); g.fill(); g.beginPath(); g.ellipse(25, -42 + nod, 6, 2.6, -.4, 0, 7); g.fill(); g.fillStyle = '#eee'; g.fillRect(32, -40 + nod, 2, 2);
  g.restore();
}
function gull(x, y, s, f) {
  g.save(); g.translate(x, y); g.scale(f * s, s); g.fillStyle = '#e8eaee'; g.beginPath(); g.ellipse(0, -11, 12, 6, -.15, 0, 7); g.fill(); g.beginPath(); g.arc(10, -19, 4.6, 0, 7); g.fill();
  g.fillStyle = '#77828f'; g.beginPath(); g.ellipse(-4, -12, 11, 4, .1, 0, 7); g.fill(); g.fillStyle = '#e59a2c'; g.fillRect(14, -19, 6, 2); g.fillRect(-2, -6, 1.6, 6); g.fillRect(3, -6, 1.6, 6); g.fillStyle = '#111'; g.fillRect(11, -21, 1.6, 1.6); g.restore();
}
function bench(x, y) { g.fillStyle = INK(); g.fillRect(x, y - 34, 130, 6); g.fillRect(x, y - 60, 130, 5); g.fillRect(x, y - 50, 130, 5); for (const a of [10, 114]) g.fillRect(x + a, y - 60, 6, 60); }

const CAST = [
  y => { person(215, y, 150, { wave: 1, scarf: '#b5402f' }); person(335, y, 162, { hat: 1 }); suitcase(361, y, 44); person(-250, y, 156, { long: 1, flip: 1 }); },
  y => { person(265, y, 158, { hat: 1 }); g.strokeStyle = INK(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(288, y - 60); g.quadraticCurveTo(330, y - 190, 385, y - 262); g.stroke(); g.lineWidth = .8; g.beginPath(); g.moveTo(385, y - 262); g.lineTo(383, y - 120); g.stroke(); g.fillStyle = '#53616b'; g.beginPath(); poly(305, y - 27, 335, y - 27, 331, y, 309, y); g.fill(); },
  y => { for (const [x, r] of [[220, 0], [292, 0], [256, 1]]) { const b = y - r * 42; g.fillStyle = '#6b4a2c'; g.fillRect(x, b - 40, 68, 40); g.fillStyle = '#3b2817'; g.fillRect(x, b - 27, 68, 2); g.fillRect(x, b - 13, 68, 2); for (let i = 0; i < 6; i++) { g.fillStyle = i % 3 ? '#a8322a' : '#a9a03a'; g.beginPath(); g.arc(x + 8 + i * 10.5, b - 42, 6.5, 0, 7); g.fill(); } } cat(292, y - 88, 1.25); },
  y => { bench(180, y); fox(385, y, 1.35); },
  y => { person(270, y, 166, { long: 1, hat: 1, scarf: '#3d6f8e' }); suitcase(300, y, 50); },
  y => { bench(200, y); sheep(405, y, 1.5); },
  y => { gull(-88, 268, 1.35, 1); gull(-40, 268, 1.35, -1); gull(290, y, 1.5, -1); bench(330, y); },
  y => { person(225, y, 158, { wave: 1, scarf: '#d8a02f' }); person(-270, y, 104, { wave: 1, flip: 1 }); gull(400, y, 1.5, -1); }
];

function drawStation() {
  const k = clamp(Math.round(train.cam / LEG), 0, 7), ox = k * LEG - train.cam + WU / 2;
  if (Math.abs(ox - WU / 2) > 1500 + WU / 2) return;
  const S = F.sky, y = HY + 176, lampOn = clamp(S.dark * 1.8), snowy = k === 4;
  const stone = mix(mix(S.gnd, [120, 112, 108], .3), [255, 180, 110], .06 * lampOn);
  g.save(); g.translate(ox, 0);

  /* Building, well to the left so the view stays open */
  const wall = mix(S.gnd, [[96, 58, 46], [86, 84, 74], [110, 92, 66], [58, 72, 58], [86, 90, 104], [82, 84, 82], [86, 108, 122], [150, 128, 104]][k], .42), roof = mix(S.gnd, [22, 22, 28], .5), dk = css(mix(roof, [0, 0, 0], .4));
  g.fillStyle = css(wall); g.fillRect(-1080, y - 210, 620, 214);
  g.fillStyle = css(snowy ? [140, 156, 186] : roof); g.beginPath(); poly(-1040, y - 300, -500, y - 300, -430, y - 204, -1110, y - 204); g.fill();
  g.fillStyle = css(roof); g.fillRect(-760, y - 338, 36, 60); g.fillRect(-1110, y - 206, 680, 8);
  for (let i = 0; i < 5; i++) {
    const x = -1040 + i * 118, door = i === 3, lit = door || hash(k * 7 + i, 120) < .55;
    g.fillStyle = lit ? css(mix([255, 196, 116], S.gnd, .12)) : css(mix(S.gnd, [10, 12, 18], .5)); g.fillRect(x, y - 160, 60, door ? 160 : 92);
    g.fillStyle = dk; g.fillRect(x + 28, y - 160, 4, door ? 160 : 92); g.fillRect(x, y - 116, 60, 4);
    if (lit) glow([255, 190, 110], x + 30, y - 110, 130, 130, .26 * lampOn);
  }

  g.fillStyle = css(stone); g.fillRect(-1350, y - 6, 2700, 130);
  g.fillStyle = css(mix(stone, [0, 0, 0], .55)); g.fillRect(-1350, y + 32, 2700, 100);
  g.fillStyle = css(mix(stone, [240, 236, 220], .55)); g.fillRect(-1350, y + 21, 2700, 7);
  if (snowy) { g.fillStyle = 'rgba(190,206,236,.55)'; g.fillRect(-1350, y - 9, 2700, 26); }

  for (const x of [-420, 170, 620, 1080]) {
    glow([255, 184, 104], x + 26, y + 6, 210, 30, .4 * lampOn);
    g.fillStyle = dk; g.beginPath(); poly(x - 3, y - 262, x + 3, y - 262, x + 5, y, x - 5, y); g.fill(); g.fillRect(x - 9, y - 12, 18, 12);
    g.strokeStyle = dk; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 256); g.quadraticCurveTo(x + 2, y - 284, x + 24, y - 278); g.stroke();
    g.beginPath(); g.moveTo(x + 12, y - 266); g.quadraticCurveTo(x + 26, y - 288, x + 40, y - 266); g.closePath(); g.fill();
    glow([255, 190, 110], x + 26, y - 260, 160, 160, .5 * lampOn); glow([255, 240, 205], x + 26, y - 262, 18, 14, lampOn);
  }

  /* Name board */
  const nm = STOPS[k].name; g.font = '600 31px "Gill Sans","Gill Sans MT",Calibri,"Trebuchet MS",sans-serif';
  const w = g.measureText(nm).width + 56;
  g.fillStyle = dk; g.fillRect(-w / 2 + 16, y - 206, 7, 206); g.fillRect(w / 2 - 23, y - 206, 7, 206);
  g.fillStyle = '#e9ece4'; g.beginPath(); g.roundRect(-w / 2, y - 238, w, 60, 5); g.fill();
  g.fillStyle = '#17405c'; g.beginPath(); g.roundRect(-w / 2 + 4, y - 234, w - 8, 52, 3); g.fill();
  g.fillStyle = '#f4f6ee'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, 0, y - 207);
  if (snowy) { g.fillStyle = '#d5e0f4'; g.beginPath(); g.roundRect(-w / 2 - 3, y - 246, w + 6, 11, 5); g.fill(); }
  g.lineCap = 'butt'; CAST[k](y + 8); g.lineCap = 'butt';
  g.restore();
}
