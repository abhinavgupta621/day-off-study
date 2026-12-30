/* app.js: writes the pilot notes (every figure measured, none invented) and runs the page. */
const $ = s => document.querySelector(s);
const PT = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'];
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const span = h => { const m = Math.max(1, Math.round(h * 60)), H = Math.floor(m / 60); return H ? `${H} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const clock = t => { const m = Math.round(t * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const num = v => v < 10 ? v.toFixed(1) : Math.round(v) + '';
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const count = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || n + '';

let isl, refs = [];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const st = { hour: 15.25, now: 0, route: null, mark: null, k: 1, still: reduced.matches };
const ref = (o, t) => { refs.push(o); return `<button class="ref" data-r="${refs.length - 1}">${esc(t || o.name)}</button>`; };
const when = t => `<button class="ref" data-t="${t.toFixed(3)}">${clock(t)}</button>`;

function opening(rays) { // widest run of clear bearings
  let best = [0, 0]; if (rays.every(Boolean)) return [0, 16];
  for (let s = 0; s < 16; s++) { if (!rays[s] || rays[(s + 15) % 16]) continue; let n = 0; while (rays[(s + n) % 16]) n++; if (n > best[1]) best = [s, n]; }
  return best;
}
function onFoot(o) { const t = isl.walk.time[o.i]; if (!isFinite(t)) return null; const p = trail(isl.walk.prev, o.i); let d = 0; for (let k = 1; k < p.length; k++) d += dist(at(p[k]), at(p[k - 1])) * CELL / 1000; return { t, d }; }

function notes() {
  refs = []; const out = [], hb = isl.harbour, name = esc(isl.name), pk = isl.peaks[0], sec = (h, p) => p.length && out.push(`<h2>${h}</h2><p>${p.join(' ')}</p>`);
  const n = isl.islets.length, named = isl.islets.filter(i => i.name);
  const p1 = [`${name} is ${isl.length.toFixed(1)} km from end to end and covers ${num(isl.area)} km².`];
  if (n) p1.push(`${n === 1 ? 'One smaller island lies' : `${count(n)[0].toUpperCase() + count(n).slice(1)} smaller islands lie`} off it${named.length ? `, ${n > 1 ? 'the largest being ' : ''}${ref(named[0])}` : ''}.`);
  if (pk) p1.push(`The summit, ${ref(pk)}, stands ${Math.round(pk.m)} m above the sea and can lift over the horizon ${Math.round(2.08 * (Math.sqrt(pk.m) + Math.sqrt(3)))} nautical miles away.`);
  out.push(`<p>${p1.join(' ')}</p>`);

  const [s, len] = opening(isl.anchor.rays), a = [];
  if (!len) a.push(`${ref(hb)} is hidden: land closes the ${ref(isl.anchor, 'anchorage')} on every bearing within 3 km.`);
  else if (len === 16) a.push(`${ref(hb)} has no shelter to speak of. The ${ref(isl.anchor, 'anchorage')} is open on every bearing.`);
  else {
    a.push(`Come in to ${ref(hb)} from the ${PT[(s + Math.floor((len - 1) / 2)) % 16]}.`);
    a.push(`The ${ref(isl.anchor, 'anchorage')} has ${num(isl.anchor.depth)} m at low water and lies open ${len === 1 ? `only to the ${PT[s]}` : `from ${PT[s]} round to ${PT[(s + len - 1) % 16]}`}, so ${len > 7 ? 'use it in settled weather' : 'other winds should leave you in peace'}.`);
  }
  if (isl.light) { const L = isl.light; a.push(`The light on ${ref(L)} gives ${L.n === 1 ? 'one flash' : `${count(L.n)} flashes`} every ${L.T} seconds and is seen for ${L.range} nautical miles.`); }
  sec('Coming in', a);

  const w = isl.villages.slice(1).map(v => [v, onFoot(v)]).filter(v => v[1]).sort((x, y) => x[1].t - y[1].t), b = [];
  if (w.length) b.push(`From ${esc(hb.name)} it is ${list(w.map(([v, f], i) => `${span(f.t)}${i ? '' : ' on foot'} to ${ref(v)} (${f.d.toFixed(1)} km)`))}.`);
  const up = pk && onFoot(pk); if (up) b.push(`The climb to ${esc(pk.name)} takes ${span(up.t)}.`);
  let far = -1; for (const i of isl.land.list[isl.main]) if (isFinite(isl.walk.time[i]) && (far < 0 || isl.walk.time[i] > isl.walk.time[far])) far = i;
  if (far >= 0) b.push(`The ${ref({ i: far, ...at(far) }, 'remotest spot')} is ${span(isl.walk.time[far])} away.`);
  const td = isl.islets.filter(i => i.tidal && i.name); if (td.length) b.push(`At low water you can cross dry-shod to ${list(td.map(i => ref(i)))}.`);
  sec('Ashore', b);

  const f = [], r = isl.rivers[0], l = isl.lakes[0];
  if (r && r.name) f.push(`${ref({ ...at(r.pts[Math.floor(r.pts.length / 2)]) }, r.name)} is the longest stream, ${r.km.toFixed(1)} km from its head to the sea.`);
  if (l) f.push(`${ref(l)} lies ${Math.round(l.level)} m up, covers ${Math.round(l.area * 100)} hectares and is ${Math.max(1, Math.round(l.deep))} m deep.`);
  sec('Fresh water', f);

  const vs = [...isl.villages].sort((x, y) => x.sunOff - y.sunOff), v0 = vs[0], v1 = vs[vs.length - 1], g = [];
  if (v0.sunOff < 17.6 && v1 !== v0) g.push(`At the equinox the hills take the sun from ${ref(v0)} at ${when(v0.sunOff)}, while ${ref(v1)} keeps it until ${when(v1.sunOff)}.`);
  else g.push(`At the equinox every village keeps the sun until at least ${when(v0.sunOff)}.`);
  const m = [...isl.villages].sort((x, y) => y.sunOn - x.sunOn)[0]; if (m.sunOn > 6.4) g.push(`Mornings come latest to ${ref(m)}, at ${when(m.sunOn)}.`);
  sec('Daylight', g);
  $('#notes').innerHTML = out.join('');
}

/* ---------- running the page ---------- */
let drawnK = 0;
function paint() {
  const cw = $('#sheet').clientWidth; st.k = clamp(960 / cw, 1, 2.5); drawnK = st.k;
  drawChart($('#chart'), isl, st.k, cw < 700 ? 1.5 : 2);
}
let shadeAt = null;
function light() { if (shadeAt !== st.hour) { shade($('#shade'), isl, st.hour); shadeAt = st.hour; } overlay($('#over'), isl, st); $('#clock').textContent = clock(st.hour); $('#hour').setAttribute('aria-valuetext', clock(st.hour)); }
function setHour(h) { st.hour = h; $('#hour').value = h; light(); }

function show(name) {
  name = name.trim().slice(0, 28) || 'Skerrow'; const next = survey(name); if (!next) return;
  isl = next; st.route = st.mark = null; $('#tip').hidden = true; $('#name').value = name; document.title = `${name}, a chart`;
  paint(); shadeAt = null; light(); notes(); $('#over').setAttribute('aria-label', `Chart of the island of ${name}. The notes describe it in words.`);
}

const A = ['Sker', 'Hal', 'Osk', 'Mor', 'Ven', 'Tarn', 'Lys', 'Quill', 'Ember', 'Wren', 'Fen', 'Cor', 'Ist', 'Aud', 'Brin', 'Sol', 'Mar', 'Il', 'Ner', 'Thol'], B = ['ay', 'holm', 'ra', 'oe', 'mere', 'ock', 'is', 'une', 'ary', 'en', 'ona', 'ey', 'istra', 'ova'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const go = n => { const h = '#' + encodeURIComponent(n.trim()); if (location.hash === h) show(n); else location.hash = h; };
const fromHash = () => { let n = ''; try { n = decodeURIComponent(location.hash.slice(1)); } catch (e) { } show(n || 'Skerrow'); };
addEventListener('hashchange', fromHash);
$('#ask').addEventListener('submit', e => { e.preventDefault(); if ($('#name').value.trim()) go($('#name').value); });
$('#another').addEventListener('click', () => go(pick(A) + pick(B)));
$('#hour').addEventListener('input', e => { stop(); st.hour = +e.target.value; light(); });

let playing = false, last = 0;
function stop() { playing = false; $('#play').textContent = 'Run the day'; }
$('#play').addEventListener('click', () => { if (playing) stop(); else { playing = true; $('#play').textContent = 'Stop the sun'; } });
function frame(t) {
  const dt = Math.min(.1, (t - last) / 1000); last = t; st.now = t;
  if (playing) setHour((st.hour + dt * .8) % 24);
  else if (isl && !st.still && sunAt(st.hour, isl.lat).alt < 3) overlay($('#over'), isl, st);
  requestAnimationFrame(frame);
}

const over = $('#over'), tip = $('#tip');
function probe(e) {
  const b = over.getBoundingClientRect(), fx = (e.clientX - b.left) / b.width, fy = (e.clientY - b.top) / b.height, x = clamp(Math.floor(fx * GW), 0, GW - 1), y = clamp(Math.floor(fy * GH), 0, GH - 1), i = y * GW + x, z = isl.h[i];
  st.mark = null; st.route = null; let t;
  if (isl.lakeOf[i] >= 0) t = `Fresh water, ${Math.max(.1, isl.filled[i] - z).toFixed(1)} m deep`;
  else if (z <= 0) t = z > -TIDE ? 'Dries at low water' : `${num(-z - TIDE)} m of water`;
  else if (isFinite(isl.walk.time[i])) { st.route = trail(isl.walk.prev, i); t = `${Math.round(z)} m up, ${span(isl.walk.time[i])} from ${isl.harbour.name}`; if (st.route.length < 2) { st.route = null; t = isl.harbour.name; } }
  else t = `${Math.round(z)} m up, reached by boat`;
  tip.textContent = t; tip.hidden = false; tip.style.left = fx * 100 + '%'; tip.style.top = fy * 100 + '%';
  tip.style.transform = `translate(${fx > .6 ? 'calc(-100% - 14px)' : '14px'}, ${fy > .85 ? '-130%' : '14px'})`; overlay(over, isl, st);
}
const clear = () => { st.route = st.mark = null; tip.hidden = true; overlay(over, isl, st); };
over.addEventListener('pointermove', probe); over.addEventListener('pointerdown', probe);
over.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') clear(); });

const mark = e => { const b = e.target.closest('.ref'); if (!b || !b.dataset.r) return; const o = refs[b.dataset.r]; tip.hidden = true; st.mark = o; st.route = o.i !== undefined && !isl.wet[o.i] && isFinite(isl.walk.time[o.i]) && o !== isl.harbour ? trail(isl.walk.prev, o.i) : null; overlay(over, isl, st); };
$('#notes').addEventListener('mouseover', mark); $('#notes').addEventListener('focusin', mark);
$('#notes').addEventListener('mouseout', clear); $('#notes').addEventListener('focusout', clear);
$('#notes').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { stop(); setHour(+b.dataset.t); } else mark(e); });

$('#save').addEventListener('click', () => {
  const src = $('#chart'), c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'), z = src.width / (W + 2 * M); x.drawImage(src, 0, 0); x.imageSmoothingQuality = 'high';
  overlay(over, isl, { ...st, clean: true, still: true });
  x.globalCompositeOperation = 'multiply'; x.drawImage($('#shade'), M * z, M * z, W * z, H * z);
  x.globalCompositeOperation = 'source-over'; x.drawImage(over, M * z, M * z, W * z, H * z); overlay(over, isl, st);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${isl.name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(clamp(960 / $('#sheet').clientWidth, 1, 2.5) / drawnK - 1) > .1) paint(); }, 200); });
over.width = W * 1.5; over.height = H * 1.5;
fromHash(); setHour(st.hour); requestAnimationFrame(frame);
