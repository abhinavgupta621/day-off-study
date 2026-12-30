const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const S = { w: null, big: null, tide: 1, table: [], from: 0, to: 1, spot: null, night: false, playing: false, boat: null, water: null, k: 3 };
const f1 = v => v.toFixed(1), miles = cells => cells / NM;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

// --- opening a chart
function open(no) {
  no = clamp(Math.round(no) || 1, 1, 9999);
  S.w = buildWorld(no); S.big = enlarge(S.w); S.boat = null; S.spot = null; S.playing = false;
  const w = S.w, t = w.towns;
  history.replaceState(null, '', '#' + no);
  document.title = `${w.name}, chart ${no}`; $('no').value = no; $('name').textContent = w.name;
  // Start with the pair of harbours whose passage the tide changes most
  S.from = 0; S.to = Math.min(1, t.length - 1); let best = -1;
  for (let a = 0; a < t.length; a++) for (let b = a + 1; b < t.length; b++) {
    const r = tideTable(w, t[a].anchor, t[b].anchor, [1, 2, 3, HW]), hi = r[3], s = hi ? r.find(Boolean).len / hi.len : 0;
    if (s > best) { best = s; S.from = a; S.to = b; }
  }
  fillMenus(); route();
  setTide(Math.max(1, S.table.findIndex(Boolean) * DT)); report(); resize(); notes();
  const box = $('chart').parentElement, [a, b] = ends(); // on small screens, bring the passage into view
  if (b !== undefined) box.scrollLeft = (X(a) + X(b)) / 2 * S.k - box.clientWidth / 2;
}
function fillMenus() {
  const opts = S.w.towns.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
  $('from').innerHTML = opts; $('to').innerHTML = opts + (S.spot !== null ? '<option value="spot">Marked spot</option>' : '');
  $('from').value = S.from; $('to').value = S.spot !== null ? 'spot' : S.to;
}
const ends = () => [S.w.towns[S.from]?.anchor, S.spot ?? S.w.towns[S.to]?.anchor];
const now = () => S.table[Math.floor(S.tide / DT + 1e-6)];

function route() {
  const [a, b] = ends(); S.boat = null;
  S.table = a === undefined || a === b ? [] : tideTable(S.w, a, b);
  report(); paint();
}
function report() {
  const r = now(), last = S.table[STEPS - 1], el = $('result'); $('sail').disabled = !r; drawCurve();
  if (!S.w.towns.length) { el.textContent = 'No boat can land here at any tide.'; return; }
  if (!S.table.length) { el.textContent = 'Choose two different places.'; return; }
  if (!last) { el.textContent = 'There is no way through at any tide.'; return; }
  const opens = S.table.findIndex(Boolean) * DT;
  if (!r) { el.innerHTML = `<b>Not enough water yet</b><br>The way opens when the tide reaches ${opens} m.`; return; }
  const mins = Math.round(miles(r.len) / 5 * 60);
  let s = `<b>${f1(miles(r.len))} miles</b>, ${mins} ${mins === 1 ? 'minute' : 'minutes'} at 5 knots. Least depth ${f1(S.tide - r.top)} m; the boat needs ${KEEL}.`;
  let cut = 0, at = 0;
  for (let i = 1; i < STEPS; i++) if (S.table[i - 1] && S.table[i - 1].len - S.table[i].len > cut) { cut = S.table[i - 1].len - S.table[i].len; at = i * DT; }
  if (miles(cut) >= .15) s += S.tide < at ? ` A short cut opens at ${at} m and saves ${f1(miles(cut))} miles.` : ` Below ${at} m the short cut closes and adds ${f1(miles(cut))} miles.`;
  else if (opens > 0) s += ` Below ${opens} m the way is shut.`;
  else s += ' The tide makes little difference.';
  el.innerHTML = s;
}

// Passage length against tide, lined up with the slider below it
function drawCurve() {
  const c = $('curve'), r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (!w) return;
  c.width = w * r; c.height = h * r; const g = c.getContext('2d'); g.scale(r, r);
  const css = getComputedStyle(document.body), ink = css.getPropertyValue('--soft'), mag = css.getPropertyValue('--magenta'), rule = css.getPropertyValue('--rule');
  const lens = S.table.filter(Boolean).map(t => t.len), max = Math.max(1, ...lens), step = (w - 16) / (STEPS - 1), cur = Math.floor(S.tide / DT + 1e-6);
  S.table.forEach((t, i) => {
    const x = 8 + i * step, on = i === cur, bh = t ? Math.max(2, t.len / max * (h - 24)) : h - 24;
    g.fillStyle = on ? mag : rule;
    if (t) g.fillRect(x - step / 2 + 1, h - bh, step - 2, bh);
    else { g.strokeStyle = on ? mag : rule; g.lineWidth = on ? 1.6 : 1; g.strokeRect(x - step / 2 + 1.5, h - bh, step - 3, bh + 2); }
  });
  g.fillStyle = ink; g.font = `13px ${FONT}`;
  if (lens.length) g.fillText(S.table[0] ? 'Miles to sail, by height of tide' : 'Miles to sail, by height of tide (empty: no way)', 0, 12);
}

function setTide(v) {
  S.tide = v; $('tide').value = v; $('tideOut').textContent = f1(v) + ' m'; $('tide').setAttribute('aria-valuetext', f1(v) + ' metres');
  if (!S.big) return;
  tint($('tint').getContext('2d'), S.big, v); S.water = contour(S.w.h, v);
}

// --- the moving layer: waterline, passage, boat, night
function resize() {
  const css = $('chart').clientWidth, r = Math.min(2, devicePixelRatio || 1); S.k = css / W; S.r = r;
  for (const id of ['lines', 'over']) { $(id).width = css * r; $(id).height = css * r / 1.5; }
  const g = $('lines').getContext('2d'); g.scale(r, r); drawLines(g, S.w, S.k); drawCurve(); paint();
}
function flash(t) { // brightness of the lamp, 0 to 1
  if (reduced.matches) return .8;
  const l = S.w.light; t %= l.period; const n = Math.floor(t / 2); if (n >= l.flashes) return 0;
  const q = t - n * 2; return q < .8 ? Math.sin(q / .8 * Math.PI) ** .7 : 0;
}
function paint(time = performance.now()) {
  const g = $('over').getContext('2d'), k = S.k, w = S.w; if (!w) return;
  g.setTransform(S.r * k, 0, 0, S.r * k, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
  const pool = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,224,150,${a})`); q.addColorStop(1, 'rgba(255,224,150,0)'); g.fillStyle = q; };
  if (S.night) {
    g.fillStyle = 'rgba(9,16,30,.72)'; g.fillRect(0, 0, W, H);
    const lx = X(w.light.i), ly = Y(w.light.i), b = flash(time / 1000);
    const sweep = new Path2D(); w.light.reach.forEach((o, d) => { const a = d * Math.PI / 180; sweep.lineTo(lx + Math.sin(a) * o.r, ly - Math.cos(a) * o.r); }); sweep.closePath();
    for (const op of ['destination-out', 'source-over']) {
      g.globalCompositeOperation = op; const m = op === 'source-over' ? .3 : .85;
      if (b) { pool(lx, ly, 215, b * m); g.fill(sweep); }
      for (const t of w.towns) { pool(X(t.i), Y(t.i), 9, m); g.beginPath(); g.arc(X(t.i), Y(t.i), 9, 0, 7); g.fill(); }
      if (S.boat) { const p = boatAt(S.boat); pool(p.x, p.y, 10, m); g.beginPath(); g.arc(p.x, p.y, 10, 0, 7); g.fill(); }
    }
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(lx, ly, .8 + b * 1.4, 0, 7); g.fill();
  }
  if (S.water) { g.strokeStyle = S.night ? 'rgba(150,190,205,.45)' : 'rgba(255,255,255,.85)'; g.lineWidth = 1.2 / k; g.stroke(S.water); }
  const mag = S.night ? '#f07ab4' : MAG, r = S.boat ? S.boat.route : now(), [a, b] = ends();
  const ring = i => { g.beginPath(); g.arc(X(i), Y(i), 5 / k, 0, 7); g.fillStyle = S.night ? '#101a27' : '#fff'; g.fill(); g.strokeStyle = mag; g.lineWidth = 2 / k; g.stroke(); };
  if (r && S.table.length) {
    const line = () => { g.beginPath(); r.path.forEach(i => g.lineTo(X(i), Y(i))); g.stroke(); };
    g.strokeStyle = S.night ? 'rgba(16,26,39,.7)' : 'rgba(255,255,255,.75)'; g.lineWidth = 5.5 / k; line();
    g.strokeStyle = mag; g.lineWidth = 2.4 / k; line();
  }
  if (a !== undefined) ring(a); if (b !== undefined) ring(b);
  if (S.boat) {
    const p = boatAt(S.boat), q = 1 / k; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(q, q);
    g.fillStyle = S.night ? '#fff3cf' : INK; g.strokeStyle = S.night ? INK : '#fff'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(12, 0); g.quadraticCurveTo(3, -7, -9, -4.5); g.lineTo(-9, 4.5); g.quadraticCurveTo(3, 7, 12, 0); g.fill(); g.stroke(); g.restore();
  }
}
function boatAt({ route, d }) {
  const p = route.path;
  for (let i = 1; i < p.length; i++) {
    const l = gap(p[i], p[i - 1]); if (d > l && i < p.length - 1) { d -= l; continue; }
    const t = l ? Math.min(1, d / l) : 1, dx = X(p[i]) - X(p[i - 1]), dy = Y(p[i]) - Y(p[i - 1]);
    return { x: X(p[i - 1]) + dx * t, y: Y(p[i - 1]) + dy * t, a: Math.atan2(dy, dx) };
  }
}

let running = false, before = 0, phase = 0;
function wake() { if (!running) { running = true; before = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  const dt = Math.min(.1, Math.max(0, (t - before) / 1000)); before = t;
  if (S.playing) { phase += dt * Math.PI * 2 / 18; setTide(HW / 2 * (1 - Math.cos(phase))); report(); }
  if (S.boat && S.boat.d < S.boat.route.len) S.boat.d = Math.min(S.boat.route.len, S.boat.d + dt * clamp(S.boat.route.len / 7, 14, 40));
  paint(t);
  const go = S.playing || (S.night && !reduced.matches) || (S.boat && S.boat.d < S.boat.route.len);
  if (go) requestAnimationFrame(tick); else running = false;
}
function play(on) {
  S.playing = on; $('play').setAttribute('aria-pressed', on); $('play').textContent = on ? 'Stop the tide' : 'Run the tide';
  $('result').setAttribute('aria-live', on ? 'off' : 'polite');
  if (on) { S.boat = null; phase = Math.acos(clamp(1 - S.tide / HW * 2, -1, 1)); wake(); }
}

// --- pilot notes, all measured from the chart itself
function notes() {
  const w = S.w, out = [], P = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  let span = 0; const main = w.islands[0], xs = main.map(X), ys = main.map(Y), ext = a => a.reduce((m, v) => [Math.min(m[0], v), Math.max(m[1], v)], [999, 0]);
  const [x0, x1] = ext(xs), [y0, y1] = ext(ys); span = CELL / 1000;
  out.push(`${w.name} is ${f1((x1 - x0 + 1) * span)} km from west to east and ${f1((y1 - y0 + 1) * span)} km from north to south.` + (w.peaks[0] ? ` It rises to ${Math.round(w.h[w.peaks[0].i])} m at ${w.peaks[0].name}.` : '')
    + (w.rivers[0] ? ` The longest river, ${w.riverName}, runs ${f1(pathLen(w.rivers[0].cells) * span)} km to the sea.` : ' It has no river worth the name.'));
  // Lowest tide that lets the boat out of each harbour
  const need = w.towns.map(() => HW), rim = []; for (let x = 1; x < W - 1; x++) rim.push(W + x);
  for (let s = STEPS - 1; s >= 0; s--) { const m = flood(rim, i => w.keel[i] <= s * DT - KEEL); w.towns.forEach((t, i) => { if (m[t.anchor]) need[i] = s * DT; }); }
  const free = w.towns.filter((t, i) => !need[i]).map(t => t.name), shut = w.towns.map((t, i) => [t.name, need[i]]).filter(t => t[1]).sort((a, b) => a[1] - b[1]);
  if (w.towns.length) out.push((free.length ? `${list(free)} can be entered at any tide.` : 'No harbour here can be entered at low water.') + (shut.length ? ' ' + list(shut.map(([n, v], i) => i ? `${n} ${v} m` : `${n} needs ${v} m of tide`)) + '.' : ''));
  // Widest arc from which hills hide the light
  const l = w.light, hid = l.reach.map(o => o.hidden); let best = [0, 0];
  for (let d = 0, n = 0; d < 720; d++) { if (hid[d % 360]) { n++; if (n > best[1] && n <= 360) best = [d - n + 1, n]; } else n = 0; }
  const mid = P[Math.round(((best[0] + best[1] / 2) % 360) / 45) % 8];
  out.push(`The light on ${l.name} gives ${words[l.flashes]} ${l.flashes > 1 ? 'flashes' : 'flash'} every ${l.period} seconds from ${l.elev} m up.` + (best[1] > 12 ? ` High ground hides it from boats to the ${mid}, over an arc of about ${Math.round(best[1] / 5) * 5}°.` : ' Nothing on the chart hides it.'));
  const walk = w.islets.filter(o => o.walk >= .3).sort((a, b) => b.walk - a.walk);
  if (walk.length) out.push('On foot from the main island: ' + list(walk.map(o => `${o.name} while the tide is below ${f1(o.walk)} m`)) + '.');
  else if (w.islets.length) out.push('None of the outlying islands can be reached on foot, even at the lowest tide.');
  if (w.lakes.length && w.lakes[0]) out.push(`${w.lakeName} covers ${Math.round(w.lakes[0].length * .16)} hectares.`);
  $('notes').innerHTML = out.map(p => `<p>${p}</p>`).join('');
}

// --- controls
$('pick').addEventListener('submit', e => { e.preventDefault(); play(false); open(+$('no').value); });
$('another').addEventListener('click', () => { play(false); open(1 + Math.floor(Math.random() * 9999)); });
$('from').addEventListener('change', e => { S.from = +e.target.value; route(); });
$('to').addEventListener('change', e => { if (e.target.value !== 'spot') { S.to = +e.target.value; S.spot = null; fillMenus(); } route(); });
$('tide').addEventListener('input', e => { play(false); S.boat = null; setTide(+e.target.value); report(); paint(); });
$('play').addEventListener('click', () => play(!S.playing));
$('sail').addEventListener('click', () => { play(false); const r = now(); if (r) { S.boat = { route: r, d: reduced.matches ? r.len : 0 }; wake(); } });
$('night').addEventListener('click', () => { S.night = !S.night; document.body.classList.toggle('night', S.night); document.documentElement.classList.toggle('night', S.night); $('night').setAttribute('aria-pressed', S.night); drawCurve(); wake(); });

const cellAt = e => { const b = $('over').getBoundingClientRect(); return clamp(Math.round((e.clientY - b.top) / b.height * H), 1, H - 2) * W + clamp(Math.round((e.clientX - b.left) / b.width * W), 1, W - 2); };
const townNear = i => S.w.towns.findIndex(t => gap(t.i, i) < 7 || gap(t.anchor, i) < 5);
$('over').addEventListener('pointermove', e => {
  const i = cellAt(e), w = S.w, h = w.h[i], t = townNear(i);
  $('readout').textContent = t >= 0 ? `${w.towns[t].name}. Click to sail here.` : w.lake[i] > .3 ? `Lake, ${f1(w.lake[i])} m deep` : !w.sea[i] ? `Land, ${Math.round(h)} m` : h > S.tide ? `Dry now, covered when the tide passes ${f1(h)} m` : `${f1(S.tide - h)} m of water now${S.tide - h < KEEL ? ', too shallow for the boat' : ''}`;
});
$('over').addEventListener('click', e => {
  const i = cellAt(e), t = townNear(i);
  if (t >= 0) { S.to = t; S.spot = null; }
  else if (S.w.floats[i]) S.spot = i;
  else { $('readout').textContent = S.w.sea[i] ? 'Never deep enough for the boat there, even at high water.' : 'The boat stays in the sea. Click a harbour or open water.'; return; }
  fillMenus(); route();
});
let timer; new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { if (S.w && Math.abs($('chart').clientWidth / W - S.k) > .001) resize(); else drawCurve(); }, 120); }).observe($('chart'));
addEventListener('hashchange', () => { play(false); open(+location.hash.slice(1)); });

$('tint').width = TW; $('tint').height = TH;
open(+location.hash.slice(1) || 4431);
