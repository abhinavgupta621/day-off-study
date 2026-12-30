// The table: notebook, lamp, tea, ticket, blind, and falling asleep.
const $ = id => document.getElementById(id), car = document.querySelector('.car');
const params = new URLSearchParams(location.hash.slice(1));     // #t=300 starts there, &hold stops the clock
let t = +params.get('t') || 0;
const hold = params.has('hold');
let lampOn = !params.has('dark'), noted = 0, tea = 5, refillAt = -1, asleep = false, lastAt = -2, nextText = '';
const said = new Set();

const clock = t => { const m = Math.floor(START_CLOCK + Math.min(t, END)) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function write(text, once) {
  if (once) { if (said.has(once)) return; said.add(once); }
  const log = $('log'), near = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  const p = document.createElement('p'), h = document.createElement('time'), s = document.createElement('span');
  h.textContent = clock(t); s.textContent = text; p.append(h, s); log.append(p);
  if (near) log.scrollTo({ top: log.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
}
const skipNotes = () => { while (noted < NOTES.length && NOTES[noted][0] <= t) noted++; };

// lamp
function setLamp(on) { lampOn = on; car.classList.toggle('dark', !on); $('lamp').classList.toggle('off', !on); $('lamp').setAttribute('aria-pressed', on); }
$('lamp').onclick = () => { setLamp(!lampOn); if (!lampOn) write('Put the lamp out, to see better.', 'lamp'); };

// tea
function drawTea() { const y = 66 + (5 - tea) * 17; $('tealevel').setAttribute('y', y); $('teatop').setAttribute('y', y); $('steam').style.display = tea ? '' : 'none'; $('tea').setAttribute('aria-label', tea ? 'Drink some tea' : 'Tea glass, empty'); }
$('tea').onclick = () => {
  if (!tea) return;
  tea--; drawTea();
  if (!tea) { write('Finished the tea.'); refillAt = t + 45; }
};

// blind
const blind = $('blind'), tab = $('blindTab'), pane = $('pane');
let drag = null, moved = false;
const maxBlind = () => pane.clientHeight - 38;
function setBlind(h, ease) { blind.classList.toggle('ease', ease); blind.style.height = clamp(h, 14, maxBlind()) + 'px'; const shut = h > maxBlind() * .6; tab.setAttribute('aria-pressed', shut); if (shut) write('Pulled the blind. The country can manage without me for a while.', 'blind'); }
tab.onpointerdown = e => { drag = { y: e.clientY, h: blind.offsetHeight }; moved = false; tab.setPointerCapture(e.pointerId); };
tab.onpointermove = e => { if (!drag) return; const d = e.clientY - drag.y; if (Math.abs(d) > 4) moved = true; if (moved) setBlind(drag.h + d, false); };
tab.onpointerup = tab.onpointercancel = () => { drag = null; };
tab.onclick = () => { if (moved) { moved = false; return; } setBlind(blind.offsetHeight > maxBlind() / 2 ? 14 : maxBlind(), true); };

// doze: wake just before the next station that is more than a moment away
function wakeTime() {
  for (let k = 1; k <= LAST; k++) { const w = k === LAST ? 632 : arrive(k) - 8; if (w > t + 12) return w; }
  return null;
}
$('doze').onclick = () => {
  if (asleep) return;
  if (t >= END) return restart();
  const w = wakeTime(); if (w === null) return;
  asleep = true; car.classList.add('asleep');
  const from = clock(t);
  setTimeout(() => {
    const missed = STATIONS.map((s, k) => k).filter(k => k > 0 && arrive(k) > t && depart(k) < w).map(k => STATIONS[k].name);
    t = w; skipNotes();
    write(`Slept, from ${from}.` + (missed.length ? ` Missed ${missed.join(' and ')}.` : ''));
    setTimeout(() => { car.classList.remove('asleep'); asleep = false; }, 500);
  }, 1000);
};
function restart() {
  asleep = true; car.classList.add('asleep');
  setTimeout(() => { t = 0; noted = 0; said.clear(); tea = 5; refillAt = -1; drawTea(); $('log').textContent = ''; drops.length = 0; car.classList.remove('asleep'); asleep = false; }, 1100);
}
$('sound').onclick = () => { const on = Sound.toggle(); $('sound').textContent = on ? 'Sound off' : 'Sound on'; };

// watch and ticket
for (let i = 0; i < 12; i++) $('ticks').insertAdjacentHTML('beforeend', `<path d="M55 37v${i % 3 ? 4 : 8}" stroke-width="${i % 3 ? 1.5 : 3}" transform="rotate(${i * 30} 55 75)"/>`);
const sx = k => 9 + k * 28;
$('line').innerHTML = `<path d="M9 13H261" stroke="#3a1c18" stroke-width="2"/>` + STATIONS.map((s, k) => `<circle class="stop" cx="${sx(k)}" cy="13" r="4.5" stroke="#3a1c18" stroke-width="2"/>`).join('') + `<path id="here" d="M-7-12H7L0-3z" fill="#8a1f16"/>`;
const stops = [...document.querySelectorAll('.stop')], here = $('here');

function table(m, L) {
  const c = START_CLOCK + Math.min(t, END);
  $('hM').setAttribute('transform', `rotate(${c % 60 * 6} 55 75)`); $('hH').setAttribute('transform', `rotate(${c / 2 % 360} 55 75)`);
  here.setAttribute('transform', `translate(${sx(m.s / (V * (RUN - RAMP)))} 12)`);
  if (m.at !== lastAt) {
    lastAt = m.at;
    stops.forEach((s, k) => s.setAttribute('fill', arrive(k) <= t ? '#3a1c18' : '#e6a98c'));
  }
  let n;
  if (t >= END) n = 'Arrived 06:42';
  else if (m.at >= 0) n = `${STATIONS[m.at].name}, leaving ${clock(depart(m.at))}`;
  else n = `Next, ${STATIONS[m.leg + 1].name} ${clock(arrive(m.leg + 1))}`;
  if (n !== nextText) {
    $('next').textContent = nextText = n;
  }
  const over = t >= END, b = $('doze'), label = over ? 'Ride again' : 'Doze', dis = !over && wakeTime() === null;
  if (b.textContent !== label) b.textContent = label;
  if (b.disabled !== dis) b.disabled = dis;
  const amb = (lampOn ? lerp(1, .84, L.night) : lerp(.95, .42, L.night)).toFixed(2);
  if (amb !== table.amb) { document.documentElement.style.setProperty('--amb', table.amb = amb); $('glow').style.opacity = lerp(.35, 1, L.night); }
  const run = m.v > .1 ? 'running' : 'paused';
  if (run !== table.run) $('tea').style.setProperty('--run', table.run = run);
}

let prev = performance.now();
function frame(now) {
  const dt = Math.min((now - prev) / 1000, .1); prev = now;
  if (!hold && !asleep) t += dt;
  const m = motion(t), w = weather(t), L = light(t);
  while (!asleep && noted < NOTES.length && NOTES[noted][0] <= t) write(NOTES[noted++][1]);
  if (refillAt > 0 && t > refillAt && t < END) { refillAt = -1; tea = 5; drawTea(); write('Somebody has refilled my tea. I didn’t see who.'); }
  drawScene(t, dt, m, w, L, lampOn);
  table(m, L);
  Sound.update(t, m, w, m.s > TUNNEL[0] && m.s < TUNNEL[1]);
  requestAnimationFrame(frame);
}
setLamp(lampOn); drawTea();
if (t) { skipNotes(); noted = Math.max(0, noted - 2); }
requestAnimationFrame(frame);
