// The compartment: window, fogged glass, lamp, tea, sound, and the controls.
'use strict';

const $ = id => document.getElementById(id);
const canvas = $('view'), ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const start = /^#(\d+)(?:@([\d.]+))?$/.exec(location.hash) || [];
let J = buildJourney(+start[1] || 1 + Math.floor(Math.random() * 99999));
let t = +start[2] || 0, playing = !still, lampOn = true, lampV = 1;
let W, H, R, win, tableY, rooms, seen = new Map(), lastScrub = -9, ended = false;

/* ---------- layout and the room ---------- */
function layout() {
  W = innerWidth; H = innerHeight;
  R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (W * H)));
  canvas.width = Math.round(W * R); canvas.height = Math.round(H * R);
  const panel = $('panel').offsetHeight, narrow = W < 600;
  tableY = H - panel;
  const mx = narrow ? 16 : Math.max(30, W * .05), top = narrow ? 18 : Math.max(14, H * .045);
  win = { x: mx, y: top, w: W - mx * 2, h: Math.max(90, tableY - top - (H < 520 ? 10 : 26)) };
  win.s = win.h / 600; win.vw = win.w / win.s;
  rooms = [paintRoom(false), paintRoom(true)];
  resetFog();
}

function paintRoom(on) {
  const k = document.createElement('canvas'); k.width = canvas.width; k.height = canvas.height;
  const c = k.getContext('2d'); c.scale(R, R);
  const L = lampSpot();
  c.fillStyle = on ? '#1a302a' : '#0b1414'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 8; x < W; x += 46) c.fillRect(x, 0, 1.5, tableY);
  if (on) { const g = c.createRadialGradient(L.x, L.y - 60, 10, L.x, L.y - 60, W * .7); g.addColorStop(0, 'rgba(255,190,100,.42)'); g.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = g; c.fillRect(0, 0, W, tableY); }
  // window frame
  const f = W < 600 ? 9 : 15, rr = (d, r) => { c.beginPath(); c.roundRect(win.x - d, win.y - d, win.w + d * 2, win.h + d * 2, r); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 18; c.shadowOffsetY = 5; rr(f, 32); c.fillStyle = on ? '#5d3620' : '#24160f'; c.fill(); c.restore();
  rr(f - 2, 30); c.strokeStyle = on ? 'rgba(255,205,140,.35)' : 'rgba(150,170,200,.1)'; c.lineWidth = 1; c.stroke();
  rr(3, 22); c.fillStyle = on ? '#b58543' : '#3a2f22'; c.fill();
  c.globalCompositeOperation = 'destination-out'; rr(0, 20); c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over';
  // curtains, tied back
  const cw = clamp(W * .062, 22, 92), low = win.y + win.h * .62, bot = tableY - 6;
  for (const side of [0, 1]) {
    c.save(); if (side) { c.translate(W, 0); c.scale(-1, 1); }
    const x0 = win.x - f - cw * .3, n = 6;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n + .01, q = u => [x0 + cw * 1.25 * u, x0 + cw * .62 * u, x0 + cw * .9 * u];
      const [a0, a1, a2] = q(a), [b0, b1, b2] = q(b);
      const g = c.createLinearGradient(a0, 0, b0, 0), hi = on ? (side ? '#8b3a3b' : '#6e2c33') : '#231319', lo = on ? (side ? '#4d1c23' : '#3b151d') : '#14090e';
      g.addColorStop(0, lo); g.addColorStop(.5, hi); g.addColorStop(1, lo); c.fillStyle = g;
      c.beginPath(); c.moveTo(a0, 0); c.lineTo(b0, 0); c.quadraticCurveTo(b0, low * .7, b1, low); c.quadraticCurveTo(b2, low + 24, b2, bot); c.lineTo(a2, bot); c.quadraticCurveTo(a2, low + 24, a1, low); c.quadraticCurveTo(a0, low * .7, a0, 0); c.fill();
    }
    c.fillStyle = on ? '#c89b52' : '#33291c'; c.fillRect(x0 - 2, low - 5, cw * .66, 10); c.restore();
  }
  // curtain rail
  c.fillStyle = on ? '#8f6a35' : '#231d15'; c.fillRect(0, 3, W, 5);
  // table
  const g = c.createLinearGradient(0, tableY, 0, H); g.addColorStop(0, on ? '#4a2a1a' : '#1b110d'); g.addColorStop(1, on ? '#22130d' : '#120b09');
  c.fillStyle = g; c.fillRect(0, tableY - 8, W, H); c.fillStyle = on ? '#9a6236' : '#2c1d15'; c.fillRect(0, tableY - 8, W, 2);
  c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1;
  for (let i = 0; i < 15; i++) { const y = tableY + 4 + i * i * 1.3; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + 9 * Math.sin(i * 2), W * .6, y - 8 * Math.cos(i), W, y + 4); c.stroke(); }
  if (on) { c.save(); c.translate(L.x, tableY); c.scale(1, .13); const p = c.createRadialGradient(0, 0, 5, 0, 0, 420); p.addColorStop(0, 'rgba(255,205,130,.5)'); p.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = p; c.fillRect(-420, -50, 840, 470); c.restore(); }
  return k;
}

const lampSpot = () => { const s = clamp(win.h / 520, .42, 1); return { x: win.x + win.w - (W < 600 ? 40 : 105 * s + 20), y: tableY, s }; };
function drawLamp(c, x, y, s, v) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = v > .5 ? '#c4934a' : '#4a3a24';
  c.beginPath(); c.ellipse(0, 0, 30, 6, 0, 0, TAU); c.fill(); c.fillRect(-3, -78, 6, 78); disc(c, 0, -24, 7); disc(c, 0, -8, 11);
  c.beginPath(); c.moveTo(-26, -128); c.lineTo(26, -128); c.lineTo(46, -72); c.lineTo(-46, -72); c.closePath();
  const g = c.createLinearGradient(0, -128, 0, -72); g.addColorStop(0, css(mix([42, 34, 28], [238, 178, 98], v))); g.addColorStop(1, css(mix([52, 42, 33], [255, 226, 160], v)));
  c.fillStyle = g; c.fill(); c.fillStyle = v > .5 ? '#a4652f' : '#241a13'; c.fillRect(-27, -130, 54, 3); c.fillRect(-46, -74, 92, 3);
  c.restore();
}
function drawTea(c, speed) {
  const s = lampSpot().s, shake = speed * Math.sin(t * 31) * .5, x = win.x + (W < 600 ? 50 : 125 * s), y = tableY + shake;
  c.save(); c.translate(x, y); c.scale(s, s);
  const b = lampV, cup = css(mix([44, 50, 60], [232, 220, 196], b));
  c.fillStyle = css(mix([33, 38, 47], [196, 180, 152], b)); c.beginPath(); c.ellipse(0, 1, 40, 6, 0, 0, TAU); c.fill();
  c.strokeStyle = cup; c.lineWidth = 5; c.beginPath(); c.arc(27, -20, 10, -1.7, 1.7); c.stroke();
  c.fillStyle = cup; c.beginPath(); c.moveTo(-27, -36); c.bezierCurveTo(-25, -4, -14, -1, 0, -1); c.bezierCurveTo(14, -1, 25, -4, 27, -36); c.closePath(); c.fill();
  c.fillStyle = css(mix([28, 46, 50], [36, 88, 78], b)); c.fillRect(-26, -30, 52, 3);
  c.beginPath(); c.ellipse(0, -36, 27, 5, 0, 0, TAU); c.fillStyle = cup; c.fill(); c.beginPath(); c.ellipse(0, -35.5, 24, 3.6, 0, 0, TAU); c.fillStyle = '#5a2f16'; c.fill();
  const hot = 1 - smooth(60, 260, t);                       // it does go cold
  c.lineCap = 'round';
  for (let i = 0; i < 3 && hot > .02; i++) {
    c.strokeStyle = `rgba(225,225,220,${.13 * hot})`; c.lineWidth = 6; c.beginPath();
    for (let k = 0; k <= 12; k++) { const u = k / 12, X = (i - 1) * 11 + Math.sin(u * 5 - t * 1.4 + i * 2) * 8 * u, Y = -42 - u * 58; k ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    c.stroke();
  }
  c.restore();
}

/* ---------- fog on the glass ---------- */
const CELL = 3;
let GW, GH, fog, grain, fogC, fogX, fogImg, blur, foggy = false, drips = [];
function resetFog() {
  GW = Math.ceil(win.w / CELL); GH = Math.ceil(win.h / CELL);
  fog = new Float32Array(GW * GH); grain = new Float32Array(GW * GH);
  for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) grain[i] = .3 * hash(i, 201) + .7 * (.5 + .5 * Math.sin(x / 31 + 2 * Math.sin(y / 23)) * Math.sin(y / 27 + Math.sin(x / 19)));
  fogC = document.createElement('canvas'); fogC.width = GW; fogC.height = GH; fogX = fogC.getContext('2d');
  fogImg = fogX.createImageData(GW, GH); blur = document.createElement('canvas'); blur.width = 56; blur.height = 34;
  drips = []; foggy = false;
  if (t < 12) { fogAll(1); writeTitle(); }
}
function fogAll(a) {
  for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) {
    const dx = (x / GW - .5) * 2, dy = (y / GH - .5) * 2; fog[i] = Math.max(fog[i], a * clamp(1.12 - .16 * (dx ** 4 + dy ** 4)));
  }
  foggy = true;
}
function stamp(cx, cy, r, f) {       // f(old value, 0 at rim .. 1 at centre)
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(GW - 1, Math.ceil(cx + r)), y1 = Math.min(GH - 1, Math.ceil(cy + r));
  for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) { const i = y * GW + x; fog[i] = f(fog[i], 1 - d); }
  }
}
const wipe = (x, y, r) => stamp(x, y, r, (v, k) => Math.min(v, 1 - smooth(0, .45, k)));
function stroke(ax, ay, bx, by, r) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (r * .35)));
  for (let i = 0; i <= n; i++) wipe(lerp(ax, bx, i / n), lerp(ay, by, i / n), r);
  if (foggy && Math.random() < .05) drips.push({ x: bx, y: by + r * .6, left: 8 + Math.random() * GH * .16, v: 5 + Math.random() * 9 });
}
const GLYPH = {
  N: [.66, [[0, 1], [.03, .02], [.62, .98], [.66, 0]]], I: [.06, [[.03, 0], [.05, 1]]],
  G: [.68, [[.64, .2], [.52, .05], [.34, 0], [.14, .1], [.02, .35], [.02, .65], [.13, .9], [.34, 1], [.55, .93], [.66, .76], [.67, .56], [.4, .57]]],
  H: [.62, [[.02, 0], [0, 1]], [[.62, 0], [.6, 1]], [[0, .52], [.61, .47]]], T: [.7, [[0, .03], [.7, 0]], [[.36, .02], [.34, 1]]],
  R: [.6, [[.03, 1], [.02, .02], [.33, 0], [.53, .1], [.57, .27], [.46, .45], [.05, .54]], [[.3, .52], [.62, 1]]],
  A: [.7, [[0, 1], [.34, 0], [.7, 1]], [[.13, .66], [.58, .63]]],
};
function curve(p) {                  // Catmull-Rom through the points
  const out = [p[0]], g = i => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let k = 1; k <= 6; k++) {
    const u = k / 6, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u)));
  }
  return out;
}
function writeTitle() {
  const wordW = w => [...w].reduce((a, ch) => a + GLYPH[ch][0] + .26, -.26);
  const size = Math.min(GW * .72 / wordW('NIGHT'), GH * .27), r = Math.max(1.9, size * .068);
  ['NIGHT', 'TRAIN'].forEach((w, row) => {
    let x = GW * .47 - wordW(w) * size / 2 + row * size * .22, y = GH * .13 + row * size * 1.32;
    [...w].forEach((ch, n) => {
      const [adv, ...strokes] = GLYPH[ch], dy = Math.sin(n * 2.3 + row) * size * .045;
      for (const raw of strokes) for (let s = raw.length > 4 ? curve(raw) : raw, i = 1; i < s.length; i++) stroke(x + s[i - 1][0] * size, y + dy + s[i - 1][1] * size, x + s[i][0] * size, y + dy + s[i][1] * size, r);
      x += (adv + .26) * size;
    });
  });
}
function updateFog(dt) {
  if (held && held.still && performance.now() - held.at > 260) {
    stamp(held.x, held.y, GH * .34, (v, k) => Math.min(1, v + dt * 1.5 * k)); foggy = true;
  }
  if (!foggy) return;
  for (const d of drips) { const y = d.y + d.v * dt; stroke2(d.x, d.y, y); d.left -= y - d.y; d.y = y; }
  drips = drips.filter(d => d.left > 0);
  const px = fogImg.data; let most = 0;
  for (let i = 0, n = fog.length; i < n; i++) {
    let v = fog[i]; if (v > 0) { v -= dt * (.011 + .026 * grain[i]); if (v < 0) v = 0; fog[i] = v; if (v > most) most = v; }
    px[i * 4 + 3] = v * (3 - 2 * v) * (.86 + .14 * grain[i]) * 246;
  }
  foggy = most > .004;
  fogX.globalCompositeOperation = 'source-over'; fogX.putImageData(fogImg, 0, 0);
}
const stroke2 = (x, a, b) => { wipe(x, a, 1.9); wipe(x, b, 1.9); };
function drawFog() {
  if (!foggy) return;
  const b = blur.getContext('2d'); b.imageSmoothingQuality = 'high'; b.filter = 'blur(2px)';
  b.drawImage(canvas, win.x * R, win.y * R, win.w * R, win.h * R, 0, 0, 56, 34);
  fogX.globalCompositeOperation = 'source-in'; fogX.imageSmoothingQuality = 'high'; fogX.drawImage(blur, 1, 1, 54, 32, 0, 0, GW, GH);
  fogX.globalCompositeOperation = 'source-atop'; fogX.fillStyle = css(mix([120, 142, 172], [196, 184, 162], lampV), .3); fogX.fillRect(0, 0, GW, GH);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(fogC, win.x, win.y, win.w, win.h);
}

let held = null;
const onGlass = e => e.clientX > win.x && e.clientX < win.x + win.w && e.clientY > win.y && e.clientY < win.y + win.h;
const onLamp = e => { const L = lampSpot(); return Math.abs(e.clientX - L.x) < 50 * L.s && e.clientY > L.y - 134 * L.s && e.clientY < L.y + 8; };
const cell = e => [(e.clientX - win.x) / CELL, (e.clientY - win.y) / CELL];
canvas.addEventListener('pointerdown', e => {
  if (onLamp(e)) return toggleLamp();
  if (!onGlass(e)) return;
  canvas.setPointerCapture(e.pointerId); const [x, y] = cell(e); held = { x, y, ox: x, oy: y, at: performance.now(), still: true };
});
canvas.addEventListener('pointermove', e => {
  canvas.style.cursor = onLamp(e) ? 'pointer' : onGlass(e) ? 'crosshair' : 'default';
  if (!held) return;
  const path = e.getCoalescedEvents?.() || [];
  for (const p of path.length ? path : [e]) {
    const [x, y] = cell(p);
    if (held.still && Math.hypot(x - held.ox, y - held.oy) < 3) continue;
    if (held.still && !foggy) fogAll(.95);                 // drawing on clear glass mists it first
    held.still = false; stroke(held.x, held.y, x, y, 4.6); held.x = x; held.y = y;
  }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => held = null);

/* ---------- rain on the glass ---------- */
function drawBeads(wet, speed) {
  if (wet < .03) return;
  const n = Math.round(win.w * win.h / 3800 * wet);
  for (let i = 0; i < n; i++) {
    const c = t * (.07 + hash(i, 300) * .11) + hash(i, 301), id = Math.floor(c), u = c - id, r = (.8 + hash(i + id * 311, 302) * 2.5) * smooth(0, .2, u);
    let x = hash(i + id * 97, 303) * win.w * 1.15, y = hash(i + id * 53, 304) * win.h; const run = Math.max(0, u - .6) / .4;
    const dx = -run * run * speed * 170, dy = run * run * 95; x += win.x + dx; y += win.y + dy;
    if (run > 0) { ctx.strokeStyle = 'rgba(200,215,240,.16)'; ctx.lineWidth = r; ctx.beginPath(); ctx.moveTo(x - dx * .35, y - dy * .35); ctx.lineTo(x, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(8,12,22,.4)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(222,232,250,.55)'; ctx.beginPath(); ctx.arc(x + r * .2, y + r * .35, r * .5, 0, TAU); ctx.fill();
  }
}

/* ---------- sound ---------- */
let audio = null, soundOn = false, lastJoint = 0, lastLeg = -1;
function startAudio() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), master = A.createGain(); master.gain.value = 0; master.connect(A.destination);
  const buf = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const bed = (type, freq, q) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(0, Math.random() * 2); return { f, g }; };
  audio = { A, master, buf, rumble: bed('lowpass', 95, .8), air: bed('bandpass', 420, .5), rain: bed('highpass', 3200, .3) };
}
function clack(when, loud) {
  const { A, master, buf } = audio, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 210 + Math.random() * 50; f.Q.value = 2.4;
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + .004); g.gain.exponentialRampToValueAtTime(.001, when + .13);
  s.connect(f).connect(g).connect(master); s.start(when, Math.random() * 2, .16);
}
function horn() {
  const { A, master } = audio, n = A.currentTime + .1, f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 750;
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.05, n + .15); g.gain.setValueAtTime(.05, n + 1.1); g.gain.linearRampToValueAtTime(0, n + 2.1); f.connect(g).connect(master);
  for (const hz of [277, 330, 415]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(n); o.stop(n + 2.2); }
}
function updateAudio(S) {
  if (!audio) return;
  const now = audio.A.currentTime, set = (p, v) => p.setTargetAtTime(v, now, .25), go = playing ? 1 : 0;
  set(audio.master.gain, soundOn ? .9 : 0); set(audio.rumble.g.gain, go * (.1 + S.speed * .75)); set(audio.air.g.gain, go * S.speed * .05); set(audio.rain.g.gain, go * S.wet * .055);
  const joint = Math.floor(S.pos / 640);
  if (joint !== lastJoint && playing && soundOn && S.speed > .05 && Math.abs(joint - lastJoint) === 1) { const gap = Math.min(.32, .1 / S.speed); clack(now + .01, .5); clack(now + .01 + gap, .38); }
  lastJoint = joint;
  const leg = J.legs.findIndex(L => t >= L.t0 - 1.5 && t < L.t0 + 1);
  if (leg >= 0 && leg !== lastLeg && soundOn && playing) horn(); lastLeg = leg;
}

/* ---------- controls ---------- */
const press = (b, v) => b.setAttribute('aria-pressed', v);
function toggleLamp() { lampOn = !lampOn; press($('bLamp'), lampOn); }
function setPlaying(v) { playing = v; press($('bHold'), !v); }
$('bLamp').onclick = toggleLamp;
$('bHold').onclick = () => setPlaying(!playing);
$('bBreathe').onclick = () => fogAll(1);
$('bSound').onclick = () => { if (!audio) startAudio(); audio.A.resume(); soundOn = !soundOn; press($('bSound'), soundOn); };
$('scrub').oninput = e => {
  const to = e.target.value / 1000 * J.total; if (Math.abs(to - t) > 15) { fog.fill(0); drips = []; }
  t = to; lastScrub = performance.now(); ended = false; if ($('end').open) $('end').close();
};
$('bStay').onclick = () => $('end').close();
$('bAgain').onclick = () => { J = buildJourney(1 + Math.floor(Math.random() * 99999)); t = 0; ended = false; seen.clear(); $('end').close(); setPlaying(true); board(); resetFog(); };

let stopEls = [], shownNote = null, shownClock = '';
function board() {
  history.replaceState(null, '', '#' + J.seed); shownNote = null;
  $('stops').replaceChildren(...stopEls = J.stations.map(s => {
    const li = document.createElement('li'), sp = document.createElement('span'); sp.textContent = s.name; li.append(sp);
    li.style.left = (s.i ? s.arrive / J.total * 100 : 0) + '%'; return li;
  }));
}
function updatePanel(now) {
  const f = clamp(t / J.total); $('scrub').value = Math.round(f * 1000); $('track').style.setProperty('--p', f * 100 + '%');
  const ck = clockAt(J, t); if (ck !== shownClock) { shownClock = ck; $('clock').textContent = ck; $('scrub').setAttribute('aria-valuetext', ck); }
  let n = J.notes[0]; for (const k of J.notes) if (k.t <= t) n = k;
  if (n !== shownNote) { shownNote = n; $('note').textContent = n.text; }
  if (n.keep && now - lastScrub > 900) seen.set(n, clockAt(J, n.t));
  J.stations.forEach((s, i) => { const li = stopEls[i]; li.classList.toggle('gone', t >= s.arrive); li.classList.toggle('here', t >= s.arrive - 3 && t < s.depart + 2); });
  if (t > J.total + 9 && !ended) {
    ended = true; $('endTitle').textContent = `06:12, ${J.stations[7].name}. Everybody off.`;
    const rows = [...seen].sort((a, b) => a[0].t - b[0].t);
    $('seen').replaceChildren(...rows.map(([k, at]) => { const li = document.createElement('li'), a = document.createElement('time'), b = document.createElement('span'); a.textContent = at; b.textContent = k.text; li.append(a, b); return li; }));
    if (!rows.length) $('seen').textContent = 'Nothing. You slept through the lot.';
    $('end').show(); $('seen').scrollTop = 0;
  }
}

/* ---------- the loop ---------- */
let then = 0;
function frame(now) {
  const dt = Math.min(.08, (now - then) / 1000 || 0); then = now;
  if (playing) t += dt;
  lampV += (lampOn - lampV) * Math.min(1, dt * 7);
  ctx.setTransform(R, 0, 0, R, 0, 0); ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.roundRect(win.x, win.y, win.w, win.h, 20); ctx.clip();
  ctx.save(); ctx.translate(win.x, win.y); ctx.scale(win.s, win.s); const S = drawScene(ctx, J, t, win.vw, lampV); ctx.restore();
  drawBeads(S.wet, S.speed);
  const L = lampSpot();
  if (lampV > .02) {                                        // the lamp, again, in the glass
    const k = lampV * (1 - S.day * .8), rx = L.x - 120 * L.s, ry = L.y - 66 * L.s;
    ctx.save(); ctx.globalAlpha = .15 * k; drawLamp(ctx, rx, ry, L.s * .72, 1); ctx.restore(); glow(ctx, rx, ry - 72 * L.s, 190 * L.s, 'warm', .3 * k);
  }
  updateFog(dt); drawFog(); ctx.restore();
  if (lampV < .99) ctx.drawImage(rooms[0], 0, 0, W, H);
  if (lampV > .01) { ctx.globalAlpha = lampV; ctx.drawImage(rooms[1], 0, 0, W, H); ctx.globalAlpha = 1; }
  drawTea(ctx, S.speed); drawLamp(ctx, L.x, L.y, L.s, lampV); if (lampV > .02) glow(ctx, L.x, L.y - 92 * L.s, 230 * L.s, 'warm', .5 * lampV);
  updatePanel(now); updateAudio(S);
  requestAnimationFrame(frame);
}

board(); setPlaying(playing); updatePanel(0); layout();
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 80); });
requestAnimationFrame(frame);
