'use strict';
/* What happens on the pane: rain, breath, finger marks, and the carriage reflected in it. */
const breath = document.createElement('canvas'), bx = breath.getContext('2d');      // white where fogged, at half CSS size
const tiny = document.createElement('canvas'), soft = document.createElement('canvas');
const mirror = document.createElement('canvas');
const finger = { down: false, drawing: false, x: 0, y: 0, held: 0, len: 0 };
let fogLeft = 0, fogTick = 0, drips = [], drops = [], usedGlass = false;

function sizeGlass(w, h) {
  breath.width = Math.ceil(w / 2); breath.height = Math.ceil(h / 2);
  soft.width = breath.width; soft.height = breath.height;
  tiny.width = Math.max(8, w / 22 | 0); tiny.height = Math.max(8, h / 22 | 0);
  const H = breath.height, gr = bx.createLinearGradient(0, H * .62, 0, H);           // the pane starts misted along the bottom
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.85)');
  bx.fillStyle = gr; bx.fillRect(0, 0, breath.width, H); fogLeft = 70;
  drawMirror();
}

function breathe(x, y, dt) {
  finger.held += dt;
  const r = 42 + 52 * Math.min(finger.held, 2.2), a = Math.min(.5, dt * 1.9);
  const gr = bx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.6, `rgba(255,255,255,${a * .6})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
  bx.fillStyle = gr; bx.fillRect(x - r, y - r, r * 2, r * 2); fogLeft = 75;
}
function wipe(x0, y0, x1, y1, w) {
  bx.globalCompositeOperation = 'destination-out'; bx.strokeStyle = 'rgba(0,0,0,.92)'; bx.lineWidth = w; bx.lineCap = 'round';
  bx.beginPath(); bx.moveTo(x0, y0); bx.lineTo(x1, y1 + .01); bx.stroke(); bx.globalCompositeOperation = 'source-over';
}
function fingerDown(x, y) { Object.assign(finger, { down: true, drawing: false, x: x / 2, y: y / 2, held: 0, len: 0, ox: x / 2, oy: y / 2 }); }
function fingerMove(x, y) {
  if (!finger.down) return; x /= 2; y /= 2;
  if (!finger.drawing && Math.hypot(x - finger.ox, y - finger.oy) > 4) { finger.drawing = true; finger.x = finger.ox; finger.y = finger.oy; }
  if (!finger.drawing) return;
  wipe(finger.x, finger.y, x, y, 8); finger.len += Math.hypot(x - finger.x, y - finger.y);
  if (Math.random() < .035) drips.push({ x, y, v: 3 + Math.random() * 7, left: 20 + Math.random() * 60 });
  finger.x = x; finger.y = y; if (finger.len > 40) usedGlass = true;
}
function fingerUp() { finger.down = false; }

function drawBreath(dt) {
  if (finger.down && !finger.drawing) breathe(finger.x, finger.y, dt);
  if (fogLeft <= 0) return;
  fogLeft -= dt; fogTick += dt;
  if (fogTick > 1.2) { fogTick = 0; bx.globalCompositeOperation = 'destination-out'; bx.fillStyle = `rgba(0,0,0,${fogLeft < 30 ? .1 : .028})`; bx.fillRect(0, 0, breath.width, breath.height); bx.globalCompositeOperation = 'source-over'; }
  if (fogLeft <= 0) { bx.clearRect(0, 0, breath.width, breath.height); drips = []; return; }
  drips = drips.filter(d => { const s = d.v * dt * (.6 + Math.sin(d.left) * .4); wipe(d.x, d.y, d.x, d.y + s, 2.6); d.y += s; d.left -= s; return d.left > 0; });

  const t = tiny.getContext('2d'), s = soft.getContext('2d'), w = soft.width, h = soft.height;
  t.imageSmoothingQuality = 'medium'; t.drawImage(cv, 0, 0, tiny.width, tiny.height);
  s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, w, h); s.imageSmoothingQuality = 'high'; s.drawImage(tiny, 0, 0, w, h);
  s.fillStyle = css(mix(mix(F.sky.hor, [205, 216, 226], .55), [255, 196, 130], .25 * F.lampMix), .44); s.fillRect(0, 0, w, h);
  s.globalCompositeOperation = 'destination-in'; s.drawImage(breath, 0, 0);
  g.drawImage(soft, 0, 0, WU, 600);
}

function drawDrops(dt) {
  const wet = F.rain * (1 - F.tunnel);
  if (wet > .05 && drops.length < 210 && Math.random() < dt * 75 * wet) drops.push({ x: Math.random() * (WU + 200), y: Math.random() * 560 - 10, r: 1.2 + Math.random() ** 2 * 3.4, run: 0, age: 0, trail: [] });
  const c = mix(F.sky.hor, [235, 242, 250], .6), wind = train.v / 900;
  g.lineCap = 'round';
  drops = drops.filter(d => {
    d.age += dt; d.r += dt * .1 * wet;
    if (!d.run && (d.r > 4.1 || Math.random() < dt * .02)) d.run = 1;
    if (d.run) {
      const sp = (30 + 50 * d.r) * (.45 + .55 * Math.sin(d.age * 3 + d.x) ** 2);
      d.x -= sp * wind * 1.5 * dt; d.y += sp * (1 - .55 * wind) * dt; d.r -= dt * .5;
      d.trail.push([d.x, d.y]); if (d.trail.length > 26) d.trail.shift();
      g.strokeStyle = css(c, .13); g.lineWidth = d.r * 1.1; g.beginPath(); d.trail.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
    }
    const r = d.r;
    g.fillStyle = 'rgba(4,8,18,.28)'; g.beginPath(); g.ellipse(d.x, d.y - r * .2, r, r * 1.15, 0, 0, 7); g.fill();
    g.fillStyle = css(c, .42); g.beginPath(); g.ellipse(d.x, d.y + r * .35, r * .72, r * .6, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(d.x - r * .4, d.y - r * .6, r * .34, r * .34);
    return d.r > .9 && d.y < 620 && d.x > -20 && d.age < (F.rain > .05 ? 60 : 14);
  });
}

/* The carriage behind you, drawn once and laid over the view */
function drawMirror() {
  mirror.width = Math.ceil(WU * .8); mirror.height = 480;
  const m = mirror.getContext('2d'); m.scale(.8, .8);
  let q = m.createLinearGradient(0, 0, 0, 600); q.addColorStop(0, '#5a3a20'); q.addColorStop(.4, '#2c1d12'); q.addColorStop(1, '#120b07'); m.fillStyle = q; m.fillRect(0, 0, WU, 600);
  for (let x = -60; x < WU; x += 300) { m.fillStyle = '#050607'; m.beginPath(); m.roundRect(x, 130, 210, 190, 18); m.fill(); m.strokeStyle = '#7a4f2b'; m.lineWidth = 7; m.stroke(); }
  for (let x = 90; x < WU; x += 300) { q = m.createRadialGradient(x, 40, 0, x, 40, 110); q.addColorStop(0, '#ffd9a0'); q.addColorStop(.16, '#b87436'); q.addColorStop(1, 'rgba(90,50,20,0)'); m.fillStyle = q; m.fillRect(x - 110, 0, 220, 150); }
  const sx = WU * .36;                                                                   // you
  m.fillStyle = '#6b2a24'; m.beginPath(); m.roundRect(sx - 150, 235, 300, 400, 40); m.fill();
  m.fillStyle = '#140d0b'; m.beginPath(); m.ellipse(sx, 312, 43, 54, 0, 0, 7); m.fill(); m.beginPath(); m.moveTo(sx - 25, 345); m.lineTo(sx + 25, 345); m.lineTo(sx + 44, 384); m.lineTo(sx - 44, 384); m.fill();
  m.beginPath(); m.moveTo(sx - 135, 620); m.quadraticCurveTo(sx - 130, 385, sx - 30, 372); m.lineTo(sx + 30, 372); m.quadraticCurveTo(sx + 130, 385, sx + 135, 620); m.fill();
  m.strokeStyle = '#c98246'; m.lineWidth = 4; m.lineCap = 'round'; m.beginPath(); m.ellipse(sx, 312, 42, 53, 0, -1.15, .8); m.stroke(); m.beginPath(); m.moveTo(sx + 38, 375); m.quadraticCurveTo(sx + 128, 392, sx + 134, 600); m.stroke();
  q = m.createRadialGradient(WU * .8, 420, 0, WU * .8, 420, 170); q.addColorStop(0, '#ffc27a'); q.addColorStop(.18, '#a9622a'); q.addColorStop(1, 'rgba(80,40,10,0)'); m.fillStyle = q; m.fillRect(0, 0, WU, 600);
}
function drawReflection() {
  const a = F.lampMix * lerp(.07 * F.sky.dark, .8, smooth(F.tunnel));
  if (a < .01) return;
  g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.drawImage(mirror, 1.2 * Math.sin(F.now * 7) * train.v / 900, 0, WU, 600);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
