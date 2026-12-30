'use strict';
/* The compartment: wall, window frame, table, lamp, and the glass of tea. Sizes in CSS pixels. */
const L = {};                                             // layout
const roomCv = document.getElementById('room'), cupCv = document.getElementById('cup');

function layout() {
  const w = innerWidth, h = innerHeight, small = w < 700;
  L.w = w; L.h = h; L.small = small; L.dpr = Math.min(devicePixelRatio || 1, 2);
  const low = h < 540;                                    // a phone on its side
  L.m = clamp(w * .05, 16, 90) | 0; L.top = small ? 100 : low ? 72 : 90;
  L.table = low ? 100 : clamp(h * .25, 158, 220) | 0;                 // table depth
  L.win = { x: L.m, y: L.top, w: w - 2 * L.m, h: h - L.top - L.table - 26 };
  L.lamp = { x: w - L.m - (small ? 48 : 105), y: h - L.table * .46, s: low ? .55 : small ? .72 : 1 };
  L.cup = { x: L.m + 12, y: h - L.table * .3, on: w >= 900 && !low };
  const st = document.documentElement.style;
  st.setProperty('--top', L.top + 'px'); st.setProperty('--m', L.m + 'px'); st.setProperty('--table', L.table + 'px');
  roomCv.width = w * L.dpr; roomCv.height = h * L.dpr;
  cupCv.style.display = L.cup.on ? 'block' : 'none';
  Object.assign(cupCv.style, { left: L.cup.x + 'px', top: L.cup.y - 210 + 'px', width: '170px', height: '240px' });
  cupCv.width = 170 * L.dpr; cupCv.height = 240 * L.dpr;
  const b = document.getElementById('lamp'), s = L.lamp.s;
  Object.assign(b.style, { left: L.lamp.x - 72 * s + 'px', top: L.lamp.y - 196 * s + 'px', width: 144 * s + 'px', height: 208 * s + 'px' });
  const t = document.getElementById('ticket');
  t.style.left = (L.cup.on ? L.cup.x + 196 : L.m) + 'px'; t.style.top = h - L.table + (small || low ? 12 : 30) + 'px';
}

function drawRoom(lit, sky) {
  const c = roomCv.getContext('2d'), { w, h, win: W } = L, d = L.dpr;
  c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);

  c.fillStyle = '#1c3f3a'; c.fillRect(0, 0, w, h);                                       // enamelled boards
  for (let x = (w / 2) % 74 - 74; x < w; x += 74) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x + 2, 0, 1, h); }
  let q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(.5, 'rgba(0,0,0,.05)'); q.addColorStop(1, 'rgba(0,0,0,.1)'); c.fillStyle = q; c.fillRect(0, 0, w, h);

  /* table */
  const ty = h - L.table + 6;
  q = c.createLinearGradient(0, ty, 0, h); q.addColorStop(0, '#4a2a1a'); q.addColorStop(.12, '#6e4227'); q.addColorStop(1, '#5a341f'); c.fillStyle = q; c.fillRect(0, ty, w, h - ty);
  c.save(); c.beginPath(); c.rect(0, ty, w, h - ty); c.clip(); c.lineWidth = 1;
  for (let i = 0; i < 46; i++) { const y = ty + (h - ty) * (i / 46) ** 1.25, a = 3 + 7 * i / 46; c.strokeStyle = `rgba(${i % 3 ? '30,14,6' : '170,110,66'},${.1 + .13 * hash(i, 7)})`; c.beginPath(); for (let x = 0; x <= w + 30; x += 30) c.lineTo(x, y + a * (noise(x * .0022 + i * .13, 8) - .5) * 2.4); c.stroke(); }
  c.restore();
  c.fillStyle = 'rgba(255,205,150,.3)'; c.fillRect(0, ty, w, 1.5); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, ty - 7, w, 7);

  /* window frame, then cut the pane out */
  const f = L.small ? 9 : 15, R = L.small ? 20 : 30;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 16; c.shadowOffsetY = 4; c.fillStyle = '#7d5232'; c.beginPath(); c.roundRect(W.x - f, W.y - f, W.w + 2 * f, W.h + 2 * f, R + f); c.fill(); c.restore();
  q = c.createLinearGradient(0, W.y - f, 0, W.y + W.h + f); q.addColorStop(0, 'rgba(255,215,160,.28)'); q.addColorStop(.04, 'rgba(0,0,0,.1)'); q.addColorStop(.95, 'rgba(0,0,0,.1)'); q.addColorStop(1, 'rgba(255,200,140,.4)'); c.fillStyle = q; c.beginPath(); c.roundRect(W.x - f, W.y - f, W.w + 2 * f, W.h + 2 * f, R + f); c.fill();
  c.strokeStyle = '#120d0a'; c.lineWidth = 5; c.beginPath(); c.roundRect(W.x - 1, W.y - 1, W.w + 2, W.h + 2, R); c.stroke();
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); c.roundRect(W.x, W.y, W.w, W.h, R - 1); c.fill(); c.globalCompositeOperation = 'source-over';
  if (!L.small) for (const [x, y] of [[W.x + W.w * .25, W.y - f / 2 - 1], [W.x + W.w * .75, W.y - f / 2 - 1]]) { c.fillStyle = '#c79a55'; c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); c.strokeStyle = '#4b3212'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 2.5, y - 1.5); c.lineTo(x + 2.5, y + 1.5); c.stroke(); }

  /* lamp */
  const s = L.lamp.s; c.save(); c.translate(L.lamp.x, L.lamp.y); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(5, 3, 54, 11, 0, 0, 7); c.fill();
  const br = c.createLinearGradient(-44, 0, 44, 0); br.addColorStop(0, '#5d3e18'); br.addColorStop(.3, '#e6bd74'); br.addColorStop(.55, '#a1722f'); br.addColorStop(1, '#4a3012');
  c.fillStyle = br; c.beginPath(); c.ellipse(0, -2, 44, 10, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-38, -5); c.quadraticCurveTo(-8, -14, -5, -34); c.lineTo(-4, -118); c.lineTo(4, -118); c.lineTo(5, -34); c.quadraticCurveTo(8, -14, 38, -5); c.closePath(); c.fill();
  const shade = c.createLinearGradient(0, -190, 0, -104), off = mix([140, 74, 40], [70, 40, 26], .3);
  shade.addColorStop(0, css(mix(off, [226, 112, 44], lit))); shade.addColorStop(.75, css(mix(off, [255, 186, 96], lit))); shade.addColorStop(1, css(mix(off, [255, 222, 150], lit)));
  c.beginPath(); c.moveTo(-68, -106); c.bezierCurveTo(-64, -168, -32, -188, 0, -188); c.bezierCurveTo(32, -188, 64, -168, 68, -106); c.quadraticCurveTo(0, -94, -68, -106); c.closePath();
  const shadePath = () => c.fill();
  c.fillStyle = shade; shadePath();
  c.fillStyle = br; c.fillRect(-6, -197, 12, 10); c.restore();

  /* night in the room when the lamp is out; a little of the sky always gets in */
  const amb = mix(mix(sky.gnd, sky.hor, .16), [0, 0, 0], .72), gloom = lerp(.86, .4, 1 - sky.dark);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = css(amb, gloom * (1 - lit)); c.fillRect(0, 0, w, h);
  if (lit > .01) {                                       // falloff away from the lamp
    q = c.createRadialGradient(L.lamp.x, L.lamp.y - 60, 60, L.lamp.x, L.lamp.y - 60, Math.max(w * .85, 500));
    q.addColorStop(0, `rgba(255,170,80,${.3 * lit})`); q.addColorStop(.25, `rgba(120,60,20,${.08 * lit})`); q.addColorStop(1, `rgba(2,6,12,${.6 * lit})`); c.fillStyle = q; c.fillRect(0, 0, w, h);
    q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,206,130,${.5 * lit})`); q.addColorStop(1, 'rgba(255,180,90,0)');
    c.save(); c.beginPath(); c.rect(0, ty, w, h); c.clip(); c.translate(L.lamp.x, L.lamp.y + 8); c.scale(270 * s, 78 * s); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  c.globalCompositeOperation = 'source-over';
  if (lit > .01) { const x = L.lamp.x, y = L.lamp.y - 140 * s; q = c.createRadialGradient(x, y, 20, x, y, 240 * s); q.addColorStop(0, `rgba(255,190,100,${.36 * lit})`); q.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = q; c.fillRect(x - 240, y - 240, 480, 480); }
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 6; c.beginPath(); c.roundRect(W.x + 2, W.y + 2, W.w - 4, W.h - 4, R - 3); c.stroke();
}

/* Tea in a metal holder. The surface leans when the train speeds up or brakes. */
let slosh = 0, sloshV = 0;
function drawCup(dt) {
  if (!L.cup.on) return;
  const c = cupCv.getContext('2d'), d = L.dpr, sp = train.v / 900, lit = F.lampMix, j = (Math.sin(F.now * 31) + Math.sin(F.now * 23.7)) * .35 * sp;
  const target = clamp(train.acc / 110, -1.5, 1.5) * 5 + Math.sin(F.now * 2.3) * .9 * sp;
  sloshV += ((target - slosh) * 60 - sloshV * 3.2) * dt; slosh += sloshV * dt;
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, 170, 240);
  c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(76, 209, 60, 11, 0, 0, 7); c.fill();
  c.translate(80 + j, 210); const x0 = -37, x1 = 37, top = -128;
  c.fillStyle = 'rgba(190,215,220,.13)'; c.beginPath(); c.roundRect(x0, top, 74, 122, [2, 2, 10, 10]); c.fill();
  const y = -98, a = slosh;                                // tea
  let q = c.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, '#6d2408'); q.addColorStop(.6, '#b4500f'); q.addColorStop(1, '#e08a2c'); c.fillStyle = q;
  c.beginPath(); c.moveTo(x0 + 3, y - a); c.lineTo(x1 - 3, y + a); c.lineTo(x1 - 3, -12); c.lineTo(x0 + 3, -12); c.closePath(); c.fill();
  c.fillStyle = '#d9822f'; c.beginPath(); c.ellipse(0, y, 34, 6, Math.atan2(a, 34), 0, 7); c.fill();
  c.save(); c.rotate(.0); c.strokeStyle = '#cfd6d6'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8 + j * 2, y); c.lineTo(24 + j * 5, -168); c.stroke(); c.fillStyle = '#cfd6d6'; c.beginPath(); c.ellipse(25 + j * 5, -172, 5, 9, .3, 0, 7); c.fill(); c.restore();
  c.strokeStyle = 'rgba(230,245,250,.55)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, top, 37, 6.5, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x0, top); c.lineTo(x0, -70); c.moveTo(x1, top); c.lineTo(x1, -70); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-29, top + 10, 4, 48);

  q = c.createLinearGradient(-42, 0, 42, 0); q.addColorStop(0, '#454c50'); q.addColorStop(.22, '#c5cccb'); q.addColorStop(.4, '#7d8688'); q.addColorStop(.75, '#a9a294'); q.addColorStop(.93, '#f0d3a0'); q.addColorStop(1, '#6b604f');
  c.strokeStyle = q; c.lineWidth = 7; c.beginPath(); c.moveTo(38, -62); c.bezierCurveTo(82, -70, 80, -12, 38, -18); c.stroke();
  c.fillStyle = q; c.beginPath(); c.roundRect(-41, -74, 82, 72, 4); c.moveTo(-46, -5); c.lineTo(46, -5); c.lineTo(50, 3); c.lineTo(-50, 3); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(25,28,30,.6)'; c.lineWidth = 1.3; c.strokeRect(-41, -67, 82, 58);              // engraving: hills, rails, a moon
  c.beginPath(); c.moveTo(-41, -32); c.lineTo(-22, -52); c.lineTo(-8, -36); c.lineTo(8, -56); c.lineTo(28, -33); c.lineTo(41, -42); c.moveTo(-41, -24); c.lineTo(41, -24); c.moveTo(-41, -18); c.lineTo(41, -18); for (let i = -38; i < 41; i += 8) { c.moveTo(i, -27); c.lineTo(i, -15); } c.moveTo(-24, -58); c.arc(-27, -58, 3.5, 0, 7); c.stroke();

  c.globalCompositeOperation = 'source-atop'; c.fillStyle = css(mix(F.sky.gnd, [0, 0, 0], .6), lerp(.8, .35, 1 - F.sky.dark) * (1 - lit) + .12); c.fillRect(-90, -215, 180, 240); c.globalCompositeOperation = 'source-over';
  c.lineWidth = 9; c.lineCap = 'round';                    // steam
  for (let i = 0; i < 16; i++) {
    const f = (F.now * .16 + i / 16) % 1, r = 6 + 15 * f, x = Math.sin(f * 5 + i * 2.4 + F.now * .4) * (4 + 9 * f), yy = top + 6 - f * 66;
    q = c.createRadialGradient(x, yy, 0, x, yy, r); q.addColorStop(0, `rgba(235,240,245,${.17 * Math.sin(Math.PI * f) * (.6 + .4 * lit)})`); q.addColorStop(1, 'rgba(235,240,245,0)');
    c.fillStyle = q; c.fillRect(x - r, yy - r, r * 2, r * 2);
  }
}
