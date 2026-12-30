'use strict';
const $ = id => document.getElementById(id);
cv = $('scene'); g = cv.getContext('2d');
let lampOn = true, paused = false, last = 0, roomKey = '', dozing = false, lastAt = -1;
Object.assign(F, { now: 0, lampMix: 1, tunnel: 0, passing: 0, rain: 0, snow: 0, aurora: 0 });

/* A link such as index.html#at=3.4 starts part-way along: legs travelled, so 3 is Hush */
const q = new URLSearchParams(location.hash.slice(1));
if (q.has('seed')) SEED = +q.get('seed') | 0;
if (q.get('lamp') === '0') { lampOn = false; F.lampMix = 0; }
if (q.has('at')) placeAt(clamp(+q.get('at') || 0, 0, 7));
function placeAt(x) {
  const k = Math.floor(x), T = train; T.cam = x * LEG; T.acc = 0; drops = [];
  if (x - k < .002) { T.cam = k * LEG; T.at = T.next = k; T.dwell = DWELL; T.v = 0; }
  else { T.at = k; T.next = k + 1; T.v = Math.min(VMAX, Math.sqrt(2 * ACC * ((k + 1) * LEG - T.cam))); }
}

const route = $('route');
STOPS.forEach((s, i) => {
  const li = document.createElement('li'), b = document.createElement('button');
  b.innerHTML = `<b></b><span>${s.name}</span>`; b.setAttribute('aria-label', `Doze until ${s.name}, ${hhmm(s.arr)}`); b.title = `Doze until ${s.name}`;
  b.onclick = () => doze(i); li.append(b); route.append(li);
});
function doze(i) {
  if (dozing) return; dozing = true; document.body.classList.add('doze');
  setTimeout(() => { placeAt(i ? i - (calm ? 720 : 4300) / LEG : 0); if (paused) pause(false); }, 850);
  setTimeout(() => { document.body.classList.remove('doze'); dozing = false; }, 1250);
}
function lamp(on) { lampOn = on; $('lamp').setAttribute('aria-pressed', on); }
function pause(on) { paused = on; $('bPause').setAttribute('aria-pressed', on); if (Snd.ac) on ? Snd.ac.suspend() : Snd.ac.resume(); }
$('lamp').onclick = () => lamp(!lampOn);
$('bPause').onclick = () => pause(!paused);
$('bSound').onclick = () => { const on = !Snd.on; toggleSound(on); $('bSound').setAttribute('aria-pressed', on); if (on && paused) Snd.ac.suspend(); };
$('again').onclick = () => { SEED = Math.random() * 1e6 | 0; doze(0); };

const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); fingerDown(...pos(e)); };
cv.onpointermove = e => { for (const v of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) fingerMove(...pos(v)); };
cv.onpointerup = cv.onpointercancel = fingerUp;
cv.oncontextmenu = e => e.preventDefault();

function resize() {
  layout(); const W = L.win; let k = Math.min(devicePixelRatio || 1, 1.6);
  k = Math.min(k, Math.sqrt(2.2e6 / (W.w * W.h)));
  Object.assign(cv.style, { left: W.x + 'px', top: W.y + 'px', width: W.w + 'px', height: W.h + 'px' });
  cv.width = W.w * k; cv.height = W.h * k; WU = 600 * W.w / W.h; roomKey = ''; drops = [];
  sizeGlass(W.w, W.h);
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (Snd.ac && !paused) document.hidden ? Snd.ac.suspend() : Snd.ac.resume(); });

function setText(el, s) { if (el.textContent !== s) el.textContent = s; }
function tellTicket() {
  const T = train, stopped = T.at === T.next, k = clamp(Math.floor(F.x), 0, 6), near = !stopped && T.next * LEG - T.cam < 6500;
  if (stopped) { setText($('next'), STOPS[T.at].name); setText($('say'), STOPS[T.at].say); }
  else { setText($('next'), `${near ? 'Arriving at' : 'Next stop'} ${STOPS[T.next].name}, ${hhmm(STOPS[T.next].arr)}`); setText($('say'), LEGS[k]); }
  $('again').hidden = !(stopped && T.at === 7); $('hint').classList.toggle('gone', usedGlass || T.at === 7);
  setText($('clock'), hhmm(F.t)); $('done').style.transform = `scaleX(${F.x / 7})`;
  [...route.children].forEach((li, i) => { const n = stopped ? i === T.at : i === T.next; li.className = n ? 'next' : i * LEG < T.cam ? 'past' : ''; });
  if (stopped && lastAt !== T.at && lastAt !== -1) chime();
  lastAt = stopped ? T.at : -2;
}

function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms;
  F.lampMix += ((lampOn ? 1 : 0) - F.lampMix) * Math.min(1, dt * 9); if (Math.abs(F.lampMix - lampOn) < .004) F.lampMix = +lampOn;
  const step = paused ? 0 : dt; F.now += step; if (step) moveTrain(step);
  F.x = train.cam / LEG; F.t = hour(); F.sky = skyAt(F.t); F.awake = awake(F.t);
  F.rain = bump(F.x, 1.5, 1.75, 2.62, 2.85); F.snow = bump(F.x, 4.1, 4.3, 4.88, 5.08); F.aurora = bump(F.x, 3.25, 3.6, 4.15, 4.4);
  F.passing = MEET.some(M => train.cam > M - WU / 4 && train.cam < M + 2500 + WU / 4) ? 1 : 0;

  const k = cv.height / 600, shake = train.v / 900;
  g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  drawSky(); drawLand();
  if (!calm) g.translate(0, (noise(F.now * 7, 5) - .5) * 1.6 * shake);
  drawNear(); drawStation(); drawBlur(); drawTunnel();
  g.setTransform(k, 0, 0, k, 0, 0);
  if (F.tunnel < 1) drawWeather();
  drawReflection(); drawDrops(step); drawBreath(dt);

  const key = `${F.lampMix.toFixed(2)}|${(F.t * 12) | 0}`;
  if (key !== roomKey) { roomKey = key; drawRoom(F.lampMix, F.sky); document.documentElement.style.setProperty('--lit', Math.max(F.lampMix, .75 * (1 - F.sky.dark)).toFixed(2)); }
  drawCup(dt); tellTicket(); tickSound();
}
resize(); requestAnimationFrame(frame);
