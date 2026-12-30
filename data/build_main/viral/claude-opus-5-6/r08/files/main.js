'use strict';
const $ = id => document.getElementById(id);
const canvas = $('view'), g = V.g = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PACES = [['steady', 700], ['slow', 280], ['held at a signal', 0]];

// ---- the train ----
let leg = 0, pace = calm ? 1 : 0, speed = 0, dwell = 3.5, atStation = true, leaving = 0, lamp = 1, lampOn = true, tun = 0, joints = 0;
V.pos = stationJ(0); V.hour = Q.has('t') ? +Q.get('t') : 16.6;
if (Q.has('p')) { const p = +Q.get('p'); leg = Math.floor(p); V.pos = lerp(stationJ(leg), stationJ(leg + 1), p - leg); atStation = p === leg; if (!atStation) speed = PACES[pace][1]; }

function drive(dt) {
  const want = PACES[pace][1];
  if (atStation) {
    speed = 0; dwell -= dt;
    if (dwell <= 0 && want) { atStation = false; leaving = 1; write(`Left ${stationName(leg)}.`, 'stop'); ticket(); }
    return;
  }
  const d = stationJ(leg + 1) - V.pos, cap = Math.min(want, Math.sqrt(2 * 60 * Math.max(d, 0)) + 6);
  speed = speed < cap ? Math.min(cap, speed + 60 * dt) : Math.max(cap, speed - 190 * dt);
  V.pos += Math.min(speed * dt, d);
  const j = Math.floor(V.pos / 880); if (j !== joints) { joints = j; Sound.joint(speed); }
  if (d < 1.5) { leg++; atStation = true; dwell = 9; leaving = 0; write(`Arrived at ${stationName(leg)}.`, 'stop'); ticket(); }
}

// ---- stations and the tunnel ----
const COATS = [[164, 62, 58], [58, 92, 128], [86, 108, 78], [206, 158, 72], [96, 76, 108], [188, 176, 160]];
function drawStation(i) {
  const S = stationJ(i), x0 = toX(S, 1); if (x0 < -3200 || x0 > V.W + 3200) return;
  const brick = [[168, 92, 74], [198, 178, 144], [142, 134, 138]][Math.floor(hash(i, 401) * 3)], trim = [[62, 104, 88], [134, 52, 58], [52, 84, 126]][Math.floor(hash(i, 402) * 3)], night = V.dark > .22;
  const X = o => x0 + o;
  // the building, to the left of the sign
  const bx = X(-1560), bw = 1080;
  box(g, ink(brick), bx, 470, bw, 340); poly([bx - 30, 470, bx + 70, 340, bx + bw - 70, 340, bx + bw + 30, 470], ink([84, 80, 94]));
  for (const o of [170, 800]) { box(g, ink(brick.map(v => v * .8)), bx + o, 270, 64, 130); box(g, ink([70, 60, 62]), bx + o - 6, 262, 76, 12); }
  for (let k = 0; k < 6; k++) {
    const wx = bx + 60 + k * 172, door = k === 2;
    box(g, ink([232, 224, 208]), wx - 8, door ? 566 : 574, 104, door ? 240 : 146);
    box(g, night ? rgb([255, 204, 124]) : ink([86, 104, 120]), wx, door ? 574 : 582, 88, door ? 232 : 130);
    if (door) box(g, ink(trim), wx, 690, 88, 116);
    box(g, ink([232, 224, 208]), wx + 41, door ? 574 : 582, 6, 130); box(g, ink([232, 224, 208]), wx, 640, 88, 6);
    if (night) glow(wx + 44, 650, 190, WARM, .3);
  }
  poly([bx - 50, 520, bx + bw + 50, 520, bx + bw + 80, 552, bx - 80, 552], ink(trim));
  g.beginPath(); for (let k = 0; k < 62; k++) { const u = bx - 80 + k * 20; g.moveTo(u, 552); g.lineTo(u + 20, 552); g.lineTo(u + 10, 568); g.closePath(); } g.fillStyle = ink([236, 228, 210]); g.fill();
  for (let k = 0; k < 5; k++) box(g, ink(trim), bx - 40 + k * 284, 552, 12, 256);
  // platform
  box(g, ink([176, 168, 160]), X(-2700), 804, 5400, 100); box(g, ink([206, 198, 188]), X(-2700), 804, 5400, 7); box(g, ink([240, 226, 172]), X(-2700), 862, 5400, 10);
  g.fillStyle = ink([150, 142, 138]); for (let o = -2700; o < 2700; o += 120) if (X(o) > -10 && X(o) < V.W + 10) g.fillRect(X(o), 811, 2, 51);
  for (let o = -2600; o < 2700; o += 22) if ((o > -400 || o < -1680) && X(o) > -10 && X(o) < V.W + 10) { box(g, ink([228, 222, 208]), X(o), 716, 9, 88); }
  for (const [a, b] of [[-2600, -1690], [-398, 2690]]) for (const y of [734, 778]) box(g, ink([228, 222, 208]), X(a), y, b - a, 7);
  for (const o of [-2250, -300, 430, 1300, 2150]) {
    box(g, ink([48, 58, 60]), X(o) - 6, 500, 12, 306); box(g, ink([48, 58, 60]), X(o) - 34, 498, 68, 8); poly([X(o) - 20, 506, X(o) + 20, 506, X(o) + 13, 540, X(o) - 13, 540], night ? '#ffe2a0' : ink([206, 214, 210]));
    if (night) glow(X(o), 524, 330, [255, 206, 128], .6);
  }
  // bench, trunk, flower tubs
  box(g, ink(trim), X(620), 746, 210, 9); box(g, ink(trim), X(620), 716, 210, 8); for (const o of [634, 806]) box(g, ink([48, 58, 60]), X(o), 716, 8, 92);
  box(g, ink([132, 88, 58]), X(880), 758, 92, 50); box(g, ink([206, 168, 96]), X(880), 776, 92, 5);
  for (const o of [-250, 270, 1100]) { poly([X(o) - 34, 768, X(o) + 34, 768, X(o) + 26, 808, X(o) - 26, 808], ink([124, 84, 62])); blob([[X(o), 760, 38, 17]], ink([84, 124, 68])); blob([-24, -8, 9, 25].map((q, k) => [X(o) + q, 750 + (k % 2) * 9, 7]), ink([[226, 90, 98], [246, 214, 110], [236, 228, 240]][Math.floor(hash(i * 3 + o, 403) * 3)])); }
  // sign
  const name = stationName(i); g.font = '600 62px "Gill Sans","Gill Sans MT",Optima,Candara,"Trebuchet MS",sans-serif';
  const w = Math.min(g.measureText(name).width + 90, 760);
  for (const o of [-w / 2 + 30, w / 2 - 42]) box(g, ink([232, 226, 214]), X(o), 580, 12, 226);
  const sl = c => rgb(mix(lit(c), c, V.dark * .55)); box(g, sl([240, 236, 224]), X(-w / 2), 590, w, 98); box(g, sl([30, 58, 104]), X(-w / 2) + 7, 597, w - 14, 84);
  g.fillStyle = sl([246, 243, 232]); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, X(0), 641, w - 50);
  // people
  const n = 3 + Math.floor(hash(i, 404) * 4), late = V.hour > 23 || V.hour < 5;
  for (let k = 0; k < (late ? 1 : n); k++) { const o = [980, -760, 720, -480, -1220, 1480, -1000][k]; person(g, X(o), 826, 172 * (.88 + hash(i * 7 + k, 405) * .16), COATS[Math.floor(hash(i * 7 + k, 406) * 6)], 0, hash(i * 7 + k, 407) < .5 ? [60, 54, 66] : null); }
  const wx = X(345), coat = COATS[Math.floor(hash(i, 408) * 6)], waving = i === leg && !atStation && V.pos - S < 1800;
  person(g, wx, 830, 164, coat, 0, [206, 168, 96]);
  if (waving) { const a = Math.sin(V.T * 7) * .35; line(g, 15, ink(coat), [wx + 17, 722, wx + 40, 690, wx + 40 + Math.sin(a) * 46, 690 - Math.cos(a) * 46]); blob([[wx + 40 + Math.sin(a) * 54, 690 - Math.cos(a) * 54, 9]], ink([214, 168, 138])); if (wx > 0 && wx < V.W) V.hits.push({ type: 'wave', key: 'w' + i, x: wx + 10, y: 725, r: 85 }); }
}
function drawTunnel() {
  tun = 0; const t = tunnelOf(legOf(V.pos)); if (!t) return;
  const a = toX(t[0], 1), b = toX(t[1], 1); if (b < -80 || a > V.W + 80) return;
  tun = clamp((Math.min(b, V.W) - Math.max(a, 0)) / V.W);
  box(g, '#0c0d13', a, 0, b - a, 902);
  for (const [x, s] of [[a, -1], [b, 1]]) for (let y = 0, k = 0; y < 900; y += 60, k++) box(g, ink([150 - (k % 3) * 9, 142 - (k % 3) * 9, 140]), x + (s < 0 ? -70 - (k % 2) * 26 : 0), y, 70 + (k % 2) * 26, 57);
  for (const y of [560, 584, 610]) box(g, '#1c1d26', a, y, b - a, 5);
  for (let x = a + 700; x < b - 300; x += 1500) if (x > -300 && x < V.W + 300) { glow(x, 400, 300, [255, 180, 100], .3); box(g, '#ffdca0', x - 12, 392, 24, 12); }
}

// ---- weather, glass, curtains ----
const drops = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), v: .4 + Math.random(), r: Math.random() }));
function drawWeather(p, dt) {
  const k = speed / 700, wet = p.rain * (1 - tun), W = V.W;
  if (p.snow > .05 && tun < 1) {
    g.fillStyle = rgb(mix(V.haze, [255, 255, 255], .7), .85 * p.snow * (1 - tun));
    for (const d of drops) { d.x -= dt * (.02 + k * .5) * d.v; d.y += dt * (.07 + .05 * d.v); if (d.x < 0) d.x++; if (d.y > 1) d.y--; const r = 2 + d.r * 4; g.beginPath(); g.ellipse(d.x * W, d.y * 900, r * (1 + k * 1.6), r, 0, 0, 7); g.fill(); }
  } else if (wet > .03) {
    g.fillStyle = rgb(V.haze, .12 * wet); g.fillRect(0, 0, W, 900);
    g.strokeStyle = rgb(mix(V.hor, [255, 255, 255], .5), .42 * wet); g.lineCap = 'round';
    for (const d of drops) {
      d.x -= dt * k * .34 * d.v; d.y += dt * (.03 + .2 * d.v * (1 - k * .5)) * (.3 + d.r); if (d.x < -.05) { d.x = 1.02; d.y = Math.random(); } if (d.y > 1.02) { d.y = -.02; d.x = Math.random(); }
      const L = 14 + d.r * 34, ang = Math.atan2(.35, k * 1.5); g.lineWidth = 1.5 + d.r * 2.6; g.beginPath(); g.moveTo(d.x * W, d.y * 900); g.lineTo(d.x * W + Math.cos(ang) * L * k, d.y * 900 - Math.sin(ang) * L); g.stroke();
    }
  }
}
function drawGlass() {
  const W = V.W, dim = Math.max(V.dark, tun), r = dim * lamp;
  if (r > .02) { // at night the window starts to show the carriage instead
    const lx = W * .74; glow(lx, 250, 420, [255, 190, 110], .34 * r);
    g.fillStyle = `rgba(255,214,150,${.34 * r})`; g.beginPath(); g.moveTo(lx - 74, 292); g.lineTo(lx - 40, 206); g.lineTo(lx + 40, 206); g.lineTo(lx + 74, 292); g.fill();
    const px = W * .3, a = .13 * r + .16 * tun * lamp; // you, faintly
    g.fillStyle = `rgba(236,178,136,${a})`; g.beginPath(); g.ellipse(px, 545, 78, 100, 0, 0, 7); g.fill();
    g.fillStyle = `rgba(150,110,110,${a})`; g.beginPath(); g.moveTo(px - 250, 900); g.quadraticCurveTo(px - 220, 690, px - 60, 662); g.lineTo(px + 60, 662); g.quadraticCurveTo(px + 220, 690, px + 250, 900); g.fill();
    g.fillStyle = `rgba(90,60,60,${a * 1.3})`; g.beginPath(); g.ellipse(px, 490, 92, 72, 0, Math.PI, 0); g.fill();
  }
  const il = mix(mix(V.amb, [.12, .13, .2], tun), [1, .8, .6], lamp * dim * .75), cw = W < 1000 ? 54 : 118, sway = calm ? 0 : Math.sin(V.T * 1.3) * 3 * (speed / 700);
  for (const s of [0, 1]) for (let k = 5; k >= 0; k--) {
    const u = cw * k / 6, w = cw / 6 + 1.5, sh = [.78, 1.05, .9, 1.12, .84, .98][k], X = v => s ? W - v : v, b = (k + 1) / 6 * sway;
    poly([X(u), 0, X(u + w), 0, X(u + w * 1.0 + b), 902, X(u + b * .8), 902], rgb([126 * sh * il[0], 48 * sh * il[1], 68 * sh * il[2]]));
  }
}

// ---- the notebook ----
const notes = $('notes'), taken = new Set(), rings = [], log = []; let kinds = 0;
const clock = () => { const m = Math.floor(V.hour * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
function write(text, cls) {
  const li = document.createElement('li'), t = document.createElement('time'), s = document.createElement('span');
  t.textContent = clock(); s.textContent = text; if (cls) li.className = cls;
  li.append(t, s); notes.append(li); notes.scrollTop = notes.scrollHeight; log.push(`${t.textContent}  ${text}`);
}
function tally() { $('tally').textContent = `${kinds} of ${KINDS} kinds`; }
function note(h) {
  if (taken.has(h.key)) return;
  if (h.key !== 'moon') taken.add(h.key); else { if (V.T < (note.moon || 0)) return; note.moon = V.T + 60; }
  const S = SIGHTS[h.type], n = noted[h.type] = (noted[h.type] || 0) + 1;
  if (n === 1) { kinds++; tally(); }
  write(n <= 2 ? S.say[n - 1] : h.type === 'moon' ? 'The moon, still there.' : `Another ${S.name}.`);
  rings.push({ key: h.key, x: h.x, y: h.y, r: h.r, t: 0 }); Sound.scratch();
  if (kinds === KINDS && !note.all) { note.all = 1; write('That is one of everything. I might stay on anyway.'); }
}
function nearest(x, y, slack) {
  if (tun > .5) return null;
  let best = null, bd = 1e9;
  for (const h of V.hits) { const d = Math.hypot(h.x - x, h.y - y) - h.r; if (d < slack && d < bd) { bd = d; best = h; } }
  return best;
}
function drawRings(dt) {
  for (let i = rings.length; i--;) {
    const q = rings[i], h = V.hits.find(v => v.key === q.key); q.t += dt; if (h) { q.x = h.x; q.y = h.y; } else if (!q.miss) q.t += dt * 3;
    if (q.t > 3.2) { rings.splice(i, 1); continue; }
    const a = clamp(3.2 - q.t), end = smooth(q.t * 2) * 6.7; g.strokeStyle = `rgba(255,248,226,${.95 * a})`; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
    for (let u = 0; u <= end; u += .15) { const r = q.r * (1.02 + u * .015 + Math.sin(u * 2) * .03), X = q.x + Math.cos(u - 2) * r * 1.08, Y = q.y + Math.sin(u - 2) * r; u ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
  }
}
function ticket() {
  $('legLabel').textContent = atStation ? 'Standing at' : 'Next stop'; $('legName').textContent = stationName(atStation ? leg : leg + 1);
  $('endA').textContent = stationName(leg); $('endB').textContent = stationName(leg + 1);
}

// ---- controls ----
canvas.addEventListener('pointerdown', e => {
  const b = canvas.getBoundingClientRect(), k = 900 / b.height, h = nearest((e.clientX - b.left) * k, (e.clientY - b.top) * k, 45);
  if (h) note(h);
});
$('bNote').onclick = () => { // whatever un-noted thing is nearest the middle of the glass
  const c = V.hits.filter(h => !taken.has(h.key) && !(h.key === 'moon' && V.T < (note.moon || 0)) && tun < .5).sort((a, b) => (a.key === 'moon') - (b.key === 'moon') || Math.abs(a.x - V.W / 2) - Math.abs(b.x - V.W / 2))[0];
  const b = $('bNote'); if (c) note(c); else { b.textContent = 'Nothing just now'; clearTimeout(b.t); b.t = setTimeout(() => b.textContent = 'Note it down', 1300); }
};
$('bSound').onclick = e => { const on = Sound.toggle(); e.target.textContent = on ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', on); };
$('bLamp').onclick = e => { lampOn = !lampOn; e.target.textContent = lampOn ? 'Lamp on' : 'Lamp off'; e.target.setAttribute('aria-pressed', lampOn); };
const showPace = () => $('bPace').textContent = 'Pace: ' + ['steady', 'slow', 'stopped'][pace];
$('bPace').onclick = () => { pace = (pace + 1) % 3; showPace(); };
$('bSave').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['Seen from the window\n\n' + log.join('\n') + '\n'], { type: 'text/plain' }));
  a.download = 'window-seat-notebook.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// ---- frame ----
let scale = 1;
function resize() {
  const b = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.max(1, b.width * dpr); canvas.height = Math.max(1, b.height * dpr); scale = canvas.height / 900; V.W = canvas.width / scale;
}
new ResizeObserver(resize).observe(canvas); resize();
let last = 0, ui = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000 || 0, .05); last = now;
  V.T += dt; V.hour = (V.hour + dt / 30) % 24; drive(dt); V.speed = speed; V.hits = [];
  const p = country(V.pos); setLight(p); findSights();
  lamp += ((lampOn ? 1 : 0) - lamp) * Math.min(1, dt * 7);
  const bob = calm ? 0 : (Math.sin(V.T * 9) + Math.sin(V.T * 5.3)) * .7 * speed / 700;
  g.setTransform(scale, 0, 0, scale, 0, bob * scale); g.globalAlpha = 1;
  drawSky(p); drawLand(0); drawLand(1); drawWater(); drawSights(1);
  for (const L of [2, 3, 4]) {
    V.fog = null; drawLand(L); drawObjects(L); drawSights(L);
    if (V.fog) { g.fillStyle = V.fog[0]; g.globalAlpha = .7; g.fillRect(0, V.fog[1], V.W, V.fog[2] - V.fog[1]); g.globalAlpha = 1; }
  }
  drawLand(5); drawTrackside(); drawWires();
  const i = legOf(V.pos); drawStation(i); drawStation(i + 1);
  drawRings(dt); drawTunnel();
  g.setTransform(scale, 0, 0, scale, 0, 0); drawWeather(p, dt); drawGlass();
  Sound.update(speed, p, tun, V.T);
  if ((ui -= dt) < 0) {
    ui = .25; $('clock').textContent = clock();
    $('dot').style.left = clamp((V.pos - stationJ(leg)) / (stationJ(leg + 1) - stationJ(leg))) * 100 + '%';
    $('shade').style.opacity = (Math.max(V.dark, tun) * (.42 - .3 * lamp)).toFixed(3);
    if (!calm) $('tea').setAttribute('transform', `rotate(${(Math.sin(V.T * 2) * 1.2 * speed / 700).toFixed(2)} 86 68)`);
  }
  requestAnimationFrame(frame);
}
showPace(); tally(); ticket();
write('When something out there catches your eye, click it.');
requestAnimationFrame(frame);
