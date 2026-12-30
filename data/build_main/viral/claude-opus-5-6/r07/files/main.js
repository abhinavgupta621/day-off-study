const $ = id => document.getElementById(id);
const canvas = $('scene'), slider = $('hour'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
g = canvas.getContext('2d');
slider.style.setProperty('--day', daySky);

const HOURS_PER_SECOND = 1 / 20; // a day takes eight minutes
const start = parseFloat(location.hash.slice(1));
let T = Number.isFinite(start) ? clamp(start, 0, 23.99) : 5.25; // hours since the first midnight
let playing = !calm, time = 40, last = 0, view = { s: 1, x: 0, y: 0 }, W = 0, H = 0, camX = null;
let catHop = -9, spoken = '', bellHour = Math.floor(T);
const ripples = [], shooting = [], puffs = [];
const hourNow = () => ((T % 24) + 24) % 24;

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  canvas.width = W * d; canvas.height = H * d; view.d = d; camX = null;
}
addEventListener('resize', resize); resize();

function setPlaying(on) { playing = on; $('play').textContent = on ? 'Pause' : 'Play'; }
setPlaying(playing);
$('play').onclick = () => setPlaying(!playing);
$('sound').onclick = e => { const on = Sound.toggle(); e.target.textContent = on ? 'Mute' : 'Play sound'; };
slider.oninput = () => { T = Math.floor(T / 24) * 24 + Math.min(23.99, +slider.value); bellHour = Math.floor(T); };

function clockText(h) {
  const m = Math.floor(h * 12) * 5, hh = Math.floor(m / 60) % 24;
  return `${hh % 12 || 12}:${String(m % 60).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
}

// ---------- hands on ----------
let drag = null;
const toWorld = e => [(e.clientX - view.x) / view.s, (e.clientY - view.y) / view.s];
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, T, moved: false }; };
canvas.onpointermove = e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 6) { drag.moved = true; canvas.classList.add('dragging'); }
  if (drag.moved) { T = drag.T + dx / Math.max(W, 600) * 10; if (T < 0) { T += 24; drag.T += 24; } bellHour = Math.floor(T); }
};
canvas.onpointerup = e => { if (drag && !drag.moved) poke(...toWorld(e)); drag = null; canvas.classList.remove('dragging'); };
canvas.onpointercancel = () => { drag = null; canvas.classList.remove('dragging'); };

function poke(x, y) {
  const h = hourNow(), cat = whereabouts(CAT, h);
  if (Math.hypot(x - cat.x, y - cat.y + 14) < 32) { catHop = time; Sound.mrrp(); return; }
  for (let i = HOUSES.length - 1; i >= 0; i--) {
    const o = HOUSES[i];
    if (Math.abs(x - o.x) < o.w / 2 + 2 && y < o.y + 5 && y > o.y - o.tall - o.roof) { o.flip = !o.flip; return; }
  }
  if (y < HZ) {
    if (paletteAt(h).night > .5) shooting.push({ x, y, t: time, a: .35 + Math.random() * .5, d: Math.random() < .5 ? -1 : 1 });
    else puffs.push({ x, y, t: time, s: .35 + Math.random() * .4 });
  } else if (y < groundY(x) - 6) { ripples.push({ x, y, t: time }); Sound.plop(); }
}
const prune = (list, age) => { while (list.length && time - list[0].t > age) list.shift(); };

// ---------- frame ----------
function frame(ms) {
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms;
  if (!calm || playing) time += calm ? dt * .4 : dt;
  if (playing && !drag) T += dt * HOURS_PER_SECOND;
  const h = hourNow(), t = time, p = paletteAt(h), me = whereabouts(DAY, h), cat = whereabouts(CAT, h);
  if (Math.floor(T) !== bellHour) { if (Math.floor(T) > bellHour) Sound.bell(); bellHour = Math.floor(T); }

  // Fill the window, keep the shore at the bottom; on narrow screens follow the figure
  const s = Math.max(W / 1600, H / 900), span = W / s, focus = me.act === 'row' ? boatAt(h).x : me.x;
  const want = clamp(focus + (span < 900 ? 40 : 0), span / 2, 1600 - span / 2);
  camX = camX === null || drag ? want : lerp(camX, want, 1 - Math.exp(-dt * 2.5));
  view.s = s; view.x = W / 2 - camX * s; view.y = H - 900 * s;
  const x0 = -view.x / s - 2, x1 = x0 + span + 4, y0 = -view.y / s - 2, d = view.d;
  g.setTransform(s * d, 0, 0, s * d, view.x * d, view.y * d);

  drawSky(p, h, T, t, x0, x1, y0);
  prune(puffs, 26); prune(shooting, 1.3); prune(ripples, 4);
  for (const q of puffs) { const a = t - q.t; drawCloud(q.x + a * 5, q.y, q.s * (.6 + .4 * ss(0, 1.2, a)), p, .9 * ss(0, .8, a) * (1 - ss(18, 26, a))); }
  for (const q of shooting) {
    const k = (t - q.t) / 1.3, dx = Math.cos(q.a) * q.d, dy = Math.sin(q.a), hx = q.x + dx * k * 330, hy = q.y + dy * k * 330;
    const tail = g.createLinearGradient(hx, hy, hx - dx * 130, hy - dy * 130); tail.addColorStop(0, css([255, 250, 225], 1 - k)); tail.addColorStop(1, css([255, 250, 225], 0));
    line(2.6, tail, [hx, hy], [hx - dx * 130, hy - dy * 130]);
  }
  drawIslands(p, x0, x1);
  drawGulls(p, h, t);
  drawSea(p, h, t, x0, x1);
  const drift = (T * 34) % 900; drawSail(1120 - drift, 522, .62, p, '#a8483a', '#fff6e2'); drawSail(330 + (T * 21 % 760), 512, .42, p, '#39445a', '#f3c98a');
  drawTown(p, h, t, x1);
  drawLighthouse(p, t);
  drawWhale(p, h, t);
  for (const q of ripples) for (const lag of [0, .5, 1]) {
    const a = t - q.t - lag; if (a <= 0 || a > 3) continue;
    const k = .4 + (q.y - HZ) / 300; g.lineWidth = 1.8; g.strokeStyle = css([255, 255, 255], .7 * (1 - a / 3)); g.beginPath(); g.ellipse(q.x, q.y, a * 26 * k, a * 7 * k, 0, 0, TAU); g.stroke();
  }
  drawJetty(p, false);
  drawBoat(p, h, t, me);
  drawGround(p, t, x0, x1);
  drawJetty(p, true);
  drawTufts(p, t, false);
  drawHut(p, h, t); drawTree(p, t); drawBench(p);
  drawFire(p, h, t);
  const hop = (t - catHop) / .55;
  drawCat(p, cat, t, hop < 1 ? Math.sin(hop * Math.PI) * 26 : 0);
  if (me.act !== 'row') drawFigure(p, me, h, t);
  drawTufts(p, t, true);
  drawFireflies(h, t);

  // words
  $('clock').textContent = clockText(h);
  const say = lineAt(h);
  if (say !== spoken) {
    const el = $('caption'), first = !spoken; spoken = say;
    if (first) el.textContent = say; else { el.style.opacity = 0; setTimeout(() => { el.textContent = spoken; el.style.opacity = 1; }, 450); }
  }
  document.documentElement.style.setProperty('--ink', h > 6.7 && h < 17.4 ? '#10233f' : '#fdf1dc');
  if (document.activeElement !== slider || playing) slider.value = h;
  slider.setAttribute('aria-valuetext', clockText(h));
  Sound.night(p.night);
  requestAnimationFrame(frame);
}
addEventListener('keydown', e => {
  if (e.target !== document.body) return;
  if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
  if (e.key === 'ArrowRight') T += .25;
  if (e.key === 'ArrowLeft') T = T < .25 ? T + 23.75 : T - .25;
  bellHour = Math.floor(T);
});
requestAnimationFrame(frame);
