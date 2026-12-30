'use strict';
// Things worth noticing. Each knows where and when it turns up,
// how to draw itself, and what gets written down about it.
const isDay = h => h > 6.3 && h < 18.3, isNight = h => h > 19 || h < 5.6, isEdge = h => h > 17 || h < 8;
const L3 = .2, L4 = .45;
const line = (g, w, c, pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function person(g, x, y, s, coat, d, hat) {
  poly([x - s * .13, y - s * .72, x + s * .13, y - s * .72, x + s * .19, y - s * .22, x - s * .19, y - s * .22], ink(coat, d));
  box(g, ink([48, 46, 58], d), x - s * .11, y - s * .24, s * .08, s * .24); box(g, ink([48, 46, 58], d), x + s * .03, y - s * .24, s * .08, s * .24);
  blob([[x, y - s * .84, s * .1, s * .115]], ink([214, 168, 138], d));
  if (hat) { blob([[x, y - s * .9, s * .12, s * .06]], ink(hat, d)); box(g, ink(hat, d), x - s * .08, y - s * .99, s * .16, s * .1); }
}
function quad(g, x, y, s, c, d, legs) { // a four-legged animal
  for (const o of [-.38, -.24, .24, .36]) line(g, s * .07, ink(legs || c, d), [x + o * s, y - s * .4, x + o * s, y]);
  blob([[x, y - s * .5, s * .5, s * .23]], ink(c, d));
}

const SIGHTS = {
  heron: { f: L4, where: ['fen', 'coast', 'farm'], when: h => !isNight(h), r: 46, up: 40, name: 'heron', say: ['A heron, standing as if told to wait.', 'A heron. It did not look up for the train.'],
    draw(g, x, y, d) { const c = ink([150, 166, 184], d), k = ink([62, 66, 84], d);
      line(g, 2.5, k, [x - 3, y, x - 2, y - 36]); line(g, 2.5, k, [x + 6, y, x + 4, y - 36]);
      g.save(); g.translate(x, y - 44); g.rotate(-.35); blob([[0, 0, 24, 11]], c); g.restore();
      line(g, 5.5, ink([216, 222, 228], d), [x + 17, y - 52, x + 25, y - 66, x + 17, y - 78, x + 23, y - 90]); blob([[x + 25, y - 91, 7, 5]], ink([222, 226, 230], d)); poly([x + 30, y - 94, x + 52, y - 88, x + 30, y - 88], ink([226, 176, 72], d)); line(g, 2.5, k, [x + 26, y - 95, x + 8, y - 97]); } },
  fox: { f: L4, where: ['farm', 'forest', 'fen'], when: isEdge, r: 46, up: 22, name: 'fox', say: ['A fox on the field edge, on business of its own.', 'A fox. It stopped to let us pass.'],
    draw(g, x, y, d) { const c = mix([206, 100, 48], [620, 270, 90], V.dark); for (const o of [-20, -12, 12, 19]) line(g, 4.5, ink([64, 44, 44], d), [x + o, y - 16, x + o, y]);
      blob([[x, y - 23, 26, 10]], ink(c, d)); g.save(); g.translate(x - 38, y - 22); g.rotate(-.35); blob([[0, 0, 20, 7]], ink(c, d)); blob([[-15, 0, 7, 5]], ink([240, 232, 222], d)); g.restore();
      poly([x + 20, y - 38, x + 38, y - 39, x + 52, y - 26, x + 26, y - 19], ink(c, d)); poly([x + 22, y - 36, x + 24, y - 50, x + 32, y - 38], ink(c, d)); poly([x + 31, y - 38, x + 36, y - 50, x + 40, y - 36], ink(c, d)); poly([x + 34, y - 24, x + 52, y - 26, x + 36, y - 20], ink([240, 232, 222], d)); if (V.dark > .4) { glow(x + 38, y - 31, 14, [190, 240, 170], .8); blob([[x + 38, y - 31, 2]], '#e4ffd0'); } } },
  deer: { f: L4, where: ['forest', 'moor', 'mountain'], when: h => true, r: 90, up: 40, name: 'group of deer', say: ['Three deer. One looked up.', 'Deer by the trees, all facing the same way.'],
    draw(g, x, y, d) { const c = [158, 112, 78]; [[-62, 6, .85, 0], [0, 0, 1, 1], [66, 8, .8, 0]].forEach(([o, e, k, up]) => { const X = x + o, Y = y + e, s = 58 * k; quad(g, X, Y, s, c, d);
      blob([[X - s * .5, Y - s * .55, s * .08]], ink([240, 230, 216], d));
      if (up) { line(g, 9, ink(c, d), [X + s * .4, Y - s * .58, X + s * .55, Y - s * 1]); blob([[X + s * .63, Y - s * 1.05, 11, 6]], ink(c, d)); for (const q of [-1, 1]) line(g, 2.5, ink([120, 92, 70], d), [X + s * .55, Y - s * 1.12, X + s * .55 + q * 10, Y - s * 1.4, X + s * .55 + q * 7, Y - s * 1.62]); }
      else { line(g, 8, ink(c, d), [X + s * .42, Y - s * .5, X + s * .68, Y - s * .18]); blob([[X + s * .73, Y - s * .12, 9, 5]], ink(c, d)); } }); } },
  lighthouse: { f: L3, where: ['coast'], when: h => true, r: 75, up: 75, name: 'lighthouse', say: ['A lighthouse, keeping its appointment.', 'A lighthouse, with its door painted red.'],
    draw(g, x, y, d) { box(g, ink([226, 224, 216], d), x + 14, y - 26, 46, 30); poly([x + 10, y - 26, x + 20, y - 42, x + 54, y - 42, x + 64, y - 26], ink([120, 66, 58], d));
      poly([x - 17, y + 4, x - 11, y - 124, x + 11, y - 124, x + 17, y + 4], ink([242, 238, 230], d)); poly([x - 14.6, y - 48, x - 13, y - 82, x + 13, y - 82, x + 14.6, y - 48], ink([196, 62, 56], d)); box(g, ink([196, 62, 56], d), x - 5, y - 14, 10, 18);
      box(g, ink([60, 62, 74], d), x - 15, y - 128, 30, 5); box(g, V.dark > .2 ? '#ffe9a8' : ink([170, 196, 204], d), x - 8, y - 144, 16, 16); poly([x - 11, y - 144, x, y - 157, x + 11, y - 144], ink([196, 62, 56], d));
      if (V.dark > .2) { glow(x, y - 136, 90, [255, 226, 150], .7 * V.dark); const s = Math.sin(V.T * .7), len = 620 * s; g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(x, 0, x + len, 0); q.addColorStop(0, `rgba(255,232,170,${.42 * V.dark})`); q.addColorStop(1, 'rgba(255,232,170,0)'); if (Math.abs(len) > 5) poly([x, y - 139, x + len, y - 178, x + len, y - 104, x, y - 133], q); g.restore(); } } },
  windmill: { f: L3, where: ['farm', 'fen'], when: h => true, r: 75, up: 70, name: 'windmill', say: ['A windmill, turning slower than we were.', 'A windmill with one sail patched.'],
    draw(g, x, y, d) { poly([x - 26, y + 4, x - 15, y - 84, x + 15, y - 84, x + 26, y + 4], ink([232, 222, 204], d)); blob([[x, y - 85, 17, 13]], ink([92, 70, 66], d)); box(g, ink([92, 70, 66], d), x - 6, y - 18, 12, 22); box(g, awake(3) ? '#ffc868' : ink([70, 80, 96], d), x - 4, y - 56, 8, 11);
      g.save(); g.translate(x, y - 86); g.rotate(V.T * .45); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); line(g, 3, ink([84, 64, 56], d), [0, 0, 0, -66]); box(g, rgb(lit(k ? [240, 234, 220] : [204, 120, 90], d), .85), 1, -64, 13, 48); } g.restore(); } },
  balloon: { f: .1, layer: 1, where: ['farm', 'moor', 'fen', 'mountain'], when: h => h > 6.4 && h < 18.8, clear: 1, r: 70, up: 0, y: 220, name: 'balloon', say: ['A balloon, going nowhere in particular.', 'A striped balloon, very high and quite silent.'],
    draw(g, x, y, d) { y += Math.sin(V.T * .3) * 8; const C = [[204, 70, 62], [240, 204, 96], [52, 104, 142]]; for (let k = 0; k < 5; k++) blob([[x, y, 46 * (1 - k * .22), 50]], ink(C[k % 3], .12));
      poly([x - 34, y + 34, x + 34, y + 34, x + 9, y + 66, x - 9, y + 66], ink(C[0], .12)); line(g, 1.3, ink([70, 56, 52], .1), [x - 9, y + 66, x - 7, y + 82]); line(g, 1.3, ink([70, 56, 52], .1), [x + 9, y + 66, x + 7, y + 82]); box(g, ink([128, 88, 58], .1), x - 9, y + 81, 18, 13); } },
  kite: { f: L4, where: ['coast', 'farm', 'moor'], when: isDay, dry: 1, r: 100, up: 90, name: 'kite', say: ['A child with a kite, leaning back against the sky.', 'A red kite, the paper kind, winning.'],
    draw(g, x, y, d) { const kx = x + 118 + Math.sin(V.T) * 16, ky = y - 210 + Math.sin(V.T * 1.7) * 13; person(g, x, y, 62, [64, 112, 160], d); line(g, 5, ink([64, 112, 160], d), [x + 5, y - 42, x + 22, y - 52]); g.strokeStyle = ink([240, 236, 226], d); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + 22, y - 52); g.quadraticCurveTo(x + 84, y - 90, kx, ky); g.stroke();
      poly([kx, ky - 32, kx + 20, ky - 4, kx, ky + 30, kx - 20, ky - 4], ink([212, 62, 56], .02)); poly([kx, ky - 32, kx + 20, ky - 4, kx, ky - 4], ink([244, 200, 84], .02)); const t = []; for (let k = 0; k < 9; k++) t.push(kx - k * 5, ky + 30 + k * 6 + Math.sin(V.T * 4 + k) * 4); line(g, 2.5, ink([244, 200, 84], .02), t); } },
  scarecrow: { f: L4, where: ['farm'], when: h => true, r: 55, up: 45, name: 'scarecrow', say: ['A scarecrow with a crow on its arm.', 'A scarecrow, better dressed than I am.'],
    draw(g, x, y, d) { line(g, 5, ink([112, 82, 58], d), [x, y, x, y - 82]); line(g, 5, ink([112, 82, 58], d), [x - 40, y - 62, x + 40, y - 62]); poly([x - 34, y - 68, x + 34, y - 68, x + 31, y - 54, x + 15, y - 52, x + 18, y - 22, x - 18, y - 22, x - 15, y - 52, x - 31, y - 54], ink([72, 92, 142], d)); blob([[x, y - 80, 11]], ink([230, 204, 144], d)); blob([[x, y - 88, 21, 4]], ink([92, 62, 52], d)); box(g, ink([92, 62, 52], d), x - 11, y - 104, 22, 16);
      blob([[x + 32, y - 73, 10, 6], [x + 41, y - 79, 5]], ink([34, 34, 46], d)); } },
  bonfire: { f: L4, where: ['farm', 'moor', 'coast', 'forest'], when: isNight, dry: 1, r: 65, up: 25, name: 'bonfire', say: ['A bonfire, and people standing round it.', 'A fire in a field, with nobody hurrying home.'],
    draw(g, x, y, d) { person(g, x - 64, y + 2, 66, [96, 70, 84], d); person(g, x + 66, y + 4, 62, [72, 84, 96], d, [60, 50, 54]); person(g, x + 92, y, 48, [130, 72, 60], d); glow(x, y - 22, 230, [255, 140, 50], .75); for (let k = 0; k < 5; k++) { const w = Math.sin(V.T * (3 + k * .7) + k * 2), h = 38 + 12 * w - Math.abs(k - 2) * 8, X = x - 20 + k * 10; poly([X - 11, y, X + w * 4, y - h, X + 11, y], k % 2 ? '#ffd46a' : '#f58a36'); } line(g, 6, '#4a2c22', [x - 26, y + 1, x + 24, y - 6]); line(g, 6, '#4a2c22', [x - 24, y - 6, x + 26, y + 1]);
      for (let k = 0; k < 9; k++) { const t = (V.T * .35 + k / 9) % 1; box(g, `rgba(255,190,90,${1 - t})`, x + Math.sin(k * 3 + t * 5) * 22, y - 34 - t * 110, 3, 3); } } },
  stones: { f: L3, where: ['moor'], when: h => true, r: 80, up: 25, name: 'stone circle', say: ['Standing stones. Nobody had moved them.', 'A ring of stones on the moor, one leaning in to listen.'],
    draw(g, x, y, d) { [[-70, 34, 0], [-42, 46, .06], [-12, 52, -.04], [20, 50, 0], [48, 42, .2], [76, 34, -.05]].forEach(([o, h, r], k) => { g.save(); g.translate(x + o, y + 4 + (k % 2) * 7); g.rotate(r); poly([-9, 3, -8, -h + 6, -2, -h, 7, -h + 3, 10, 3], ink([132, 130, 140], d)); poly([2, 3, 1, -h + 2, 7, -h + 3, 10, 3], ink([98, 96, 112], d)); g.restore(); }); } },
  boat: { f: .1, layer: 1, water: 1, where: ['coast', 'fen'], when: h => true, r: 55, up: 30, y: 506, name: 'sail', say: ['One small sail, a long way out.', 'A boat with a rust-coloured sail, making for somewhere.'],
    draw(g, x, y, d) { y += Math.sin(V.T * .8) * 1.6; box(g, rgb(lit([188, 92, 62], .2), .3), x - 14, y + 4, 26, 16); poly([x - 27, y - 5, x + 27, y - 5, x + 18, y + 5, x - 19, y + 5], ink([48, 58, 80], .1)); line(g, 2, ink([70, 56, 52], .1), [x, y - 5, x, y - 62]); poly([x + 2, y - 60, x + 27, y - 11, x + 2, y - 10], ink([200, 98, 62], .1)); poly([x - 2, y - 54, x - 20, y - 11, x - 2, y - 11], ink([232, 206, 170], .1)); if (V.dark > .4) glow(x, y - 62, 26, [255, 230, 170], .9); } },
  castle: { f: L3, where: ['mountain', 'moor', 'coast'], when: h => true, r: 85, up: 50, name: 'ruin', say: ['A castle with no roof and a fine view.', 'A ruined tower, with a tree growing where the stairs were.'],
    draw(g, x, y, d) { const a = ink([152, 144, 142], d), b = ink([120, 112, 118], d); poly([x - 68, y + 4, x - 68, y - 34, x - 52, y - 40, x - 38, y - 26, x - 10, y - 32, x - 10, y + 4], b); box(g, a, x - 14, y - 98, 40, 102); for (const o of [-14, 0, 14]) box(g, a, x + o, y - 108, 9, 12); poly([x + 26, y + 4, x + 26, y - 44, x + 42, y - 52, x + 48, y - 30, x + 68, y - 24, x + 76, y + 4], b); box(g, rgb(V.haze), x + 2, y - 78, 7, 16); box(g, rgb(V.haze), x + 2, y - 46, 7, 14); blob([[x - 38, y, 9, 17]], ink([84, 80, 90], d)); tree(x + 52, y + 2, 46, { con: 0, autumn: .1, snow: 0, name: '' }, 9, d); } },
  reader: { f: L4, where: ['farm', 'moor', 'coast', 'forest', 'mountain', 'fen'], when: h => h > 19.4 || h < 4.5, r: 80, up: 50, name: 'lit window', say: ['One lit window, and someone in it, reading.', 'A house with one lamp on. Someone else is awake.'],
    draw(g, x, y, d) { box(g, ink([150, 140, 136], d), x - 78, y - 78, 156, 88); poly([x - 90, y - 78, x - 56, y - 132, x + 56, y - 132, x + 90, y - 78], ink([74, 66, 80], d)); box(g, ink([128, 116, 116], d), x + 34, y - 154, 18, 34); box(g, ink([70, 54, 54], d), x + 40, y - 50, 24, 60); glow(x - 22, y - 42, 190, WARM, .6); box(g, '#ffcf7a', x - 52, y - 66, 60, 44); blob([[x - 20, y - 46, 8, 9]], '#5a3426'); poly([x - 34, y - 22, x - 31, y - 34, x - 20, y - 39, x - 9, y - 34, x - 6, y - 22], '#5a3426'); poly([x - 16, y - 30, x - 3, y - 37, x + 1, y - 28, x - 12, y - 24], '#fff3d6'); box(g, ink([70, 54, 54], d), x - 24, y - 66, 3, 14); } },
  cyclist: { f: L4, where: ['farm', 'fen', 'coast', 'forest'], when: h => h > 6 && h < 20.5, dry: 1, r: 60, up: 35, move: 26, name: 'cyclist', say: ['A cyclist, racing us and briefly believing it.', 'Someone in a yellow jacket, pedalling home.'],
    draw(g, x, y, d) { const k = ink([44, 46, 60], d), a = V.T * 5; g.strokeStyle = k; g.lineWidth = 3; for (const o of [-23, 23]) { g.beginPath(); g.arc(x + o, y - 16, 16, 0, 7); g.stroke(); } line(g, 3.5, ink([196, 62, 56], d), [x - 23, y - 16, x - 8, y - 38, x + 15, y - 38, x + 23, y - 16]); line(g, 3.5, ink([196, 62, 56], d), [x - 8, y - 38, x, y - 16, x + 15, y - 38, x + 18, y - 46]); for (const p of [0, Math.PI]) line(g, 5, k, [x - 8, y - 44, x + 6 + Math.cos(a + p) * 3, y - 28 + Math.sin(a + p) * 4, x + Math.cos(a + p) * 7, y - 14 + Math.sin(a + p) * 7]); line(g, 12, ink([232, 176, 64], d), [x - 8, y - 47, x + 5, y - 68]); line(g, 4.5, ink([232, 176, 64], d), [x + 5, y - 66, x + 19, y - 48]); blob([[x + 11, y - 81, 8, 9]], ink([214, 168, 138], d)); if (V.dark > .3) glow(x + 30, y - 38, 60, [255, 240, 190], .8); } },
  washing: { f: L4, where: ['farm', 'coast', 'fen'], when: isDay, dry: 1, r: 90, up: 40, name: 'washing line', say: ['Washing on a line, all of it waving.', 'Four things on a washing line, and one odd sock.'],
    draw(g, x, y, d) { const k = ink([104, 84, 68], d); line(g, 5, k, [x - 92, y + 4, x - 92, y - 76]); line(g, 5, k, [x + 92, y + 4, x + 92, y - 76]); g.strokeStyle = ink([240, 236, 226], d); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 92, y - 74); g.quadraticCurveTo(x, y - 56, x + 92, y - 74); g.stroke(); [[-70, 30, 40, [244, 242, 236]], [-32, 20, 28, [210, 78, 70]], [-4, 32, 42, [146, 184, 208]], [36, 20, 26, [242, 204, 104]], [62, 8, 17, [92, 128, 96]]].forEach(([o, w, h, c], i) => { const q = Math.sin(V.T * 2.4 + i) * 7 - 8, t = y - 66 - Math.abs(o) * .07; poly([x + o, t, x + o + w, t, x + o + w + q, t + h - q * .3, x + o + q, t + h], ink(c, d)); }); } },
  sheep: { f: L4, where: ['farm', 'moor', 'mountain'], when: h => true, r: 95, up: 18, name: 'flock', say: ['Sheep, one of them on the wrong side of the others.', 'Sheep. I counted five and stayed awake.'],
    draw(g, x, y, d) { [[-84, 8], [-36, -4], [2, 12], [46, 0], [88, 9]].forEach(([o, e], i) => { const X = x + o, Y = y + e, s = i === 3 ? -1 : 1; for (const q of [-10, -4, 6, 11]) line(g, 3, ink([56, 50, 58], d), [X + q, Y - 9, X + q, Y]); blob([[X, Y - 17, 17, 10], [X - 9, Y - 20, 9], [X + 3, Y - 23, 9], [X + 10, Y - 17, 8]], ink([238, 232, 220], d)); blob([[X + s * 20, Y - 15, 7, 5]], ink([56, 50, 58], d)); }); } },
  whale: { f: .1, layer: 1, water: 1, rare: 1, where: ['coast'], when: isDay, r: 70, up: 15, y: 514, name: 'whale', say: ['I am nearly certain that was a whale.', 'The whale again, or its cousin.'],
    draw(g, x, y, d) { const b = Math.sin(V.T * .55), c = ink([54, 70, 92], .12); g.save(); g.beginPath(); g.rect(x - 120, y - 120, 240, 120); g.clip(); blob([[x, y + 9 - b * 6, 46, 20]], c); g.translate(x - 62, y + 6 - b * 9); poly([-4, 14, 0, -12, -20, -27, 0, -20, 4, -20, 21, -30, 7, -10, 6, 14], c); g.restore(); if (b > 0) { g.strokeStyle = `rgba(240,246,250,${b * .85})`; g.lineWidth = 3; g.beginPath(); for (const o of [-13, -5, 5, 13]) { g.moveTo(x + 24, y - 14); g.quadraticCurveTo(x + 24 + o * .4, y - 56 * b, x + 24 + o * 1.4, y - 34 * b); } g.stroke(); } } },
  snowman: { f: L4, where: ['mountain'], when: h => true, snow: 1, r: 50, up: 40, name: 'snowman', say: ['A snowman, miles from any house.', 'A snowman wearing what I think was a guard’s cap.'],
    draw(g, x, y, d) { const c = ink([246, 248, 252], d), s = ink([206, 216, 232], d); blob([[x, y - 18, 25, 22]], s); blob([[x - 3, y - 20, 22, 19]], c); blob([[x, y - 50, 17]], s); blob([[x - 2, y - 51, 15]], c); blob([[x, y - 76, 13]], c); poly([x + 4, y - 77, x + 24, y - 73, x + 4, y - 71], ink([232, 128, 48], d)); blob([[x + 2, y - 80, 2], [x + 9, y - 80, 2]], '#26222c'); box(g, ink([44, 52, 92], d), x - 12, y - 95, 24, 9); box(g, ink([30, 34, 60], d), x - 12, y - 88, 31, 4); line(g, 6, ink([196, 62, 56], d), [x - 13, y - 63, x + 12, y - 62, x + 15, y - 42]); line(g, 3, ink([92, 66, 54], d), [x - 16, y - 52, x - 42, y - 68]); line(g, 3, ink([92, 66, 54], d), [x + 16, y - 52, x + 40, y - 62]); } },
  moon: { name: 'moon', say: ['The moon, keeping pace with us.', 'The moon again. It hasn’t bought a ticket either.'] },
  wave: { name: 'wave', say: ['Someone on the platform waved. I waved back.', 'A stranger waving at the whole train.'] }
};
const KINDS = Object.keys(SIGHTS).length;

// One sight per stretch of line, chosen just before it comes into view
const SLOT = 6800, chosen = new Map(), recent = [], noted = {};
function choose(k) {
  const J = (k + .15 + .7 * hash(k, 601)) * SLOT, i = legOf(J), t = tunnelOf(i);
  if (Math.min(J - stationJ(i), stationJ(i + 1) - J) < 4300 || (t && J > t[0] - 1800 && J < t[1] + 1800)) return null;
  const p = country(J), pool = [];
  for (const [type, s] of Object.entries(SIGHTS)) {
    if (!s.f || !s.where.includes(p.name) || !s.when(V.hour) || recent.includes(type)) continue;
    if ((s.dry && p.rain + p.snow > .3) || (s.clear && p.cloud > .65) || (s.snow && p.snow < .5) || (s.water && p.water < .75)) continue;
    if (s.rare && hash(k, 603) > .35) continue;
    pool.push(type); if (!noted[type]) pool.push(type, type);
  }
  if (!pool.length) return null;
  const type = pool[Math.floor(hash(k, 602) * pool.length)], s = SIGHTS[type];
  recent.push(type); if (recent.length > 4) recent.shift();
  return { k, type, J, f: s.f, lx: J * s.f, layer: s.layer || (s.f === L3 ? 3 : 4), born: V.T, key: 's' + k };
}
function findSights() {
  const reach = (V.W / 2 + 300) / .1, a = Math.floor((V.pos - reach) / SLOT), b = Math.floor((V.pos + reach) / SLOT);
  V.sights = [];
  for (let k = a; k <= b; k++) { if (!chosen.has(k)) chosen.set(k, choose(k)); const s = chosen.get(k); if (s) V.sights.push(s); }
}
function drawSights(layer) {
  for (const s of V.sights) {
    if (s.layer !== layer) continue;
    const S = SIGHTS[s.type], x = toX(s.lx + (S.move ? (V.T - s.born) * S.move : 0), s.f);
    if (x < -700 || x > V.W + 700) continue;
    const p = country(s.J), y = S.y || topY(layer, s.lx, p) + (layer === 4 ? 26 : 8);
    S.draw(V.g, x, y, DEPTH[layer] * .7);
    if (x > -20 && x < V.W + 20) V.hits.push({ type: s.type, key: s.key, x: x + (s.type === 'kite' ? 50 : 0), y: y - S.up, r: S.r });
  }
}
