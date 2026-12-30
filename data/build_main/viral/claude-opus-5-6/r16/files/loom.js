const $ = id => document.getElementById(id);
const canvas = $('loom'), ctx = canvas.getContext('2d');
const INK = '#182727', LINE = '#a5b5af', MARK = '#a83424';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clone = d => ({ thr: [...d.thr], tie: [...d.tie], tr: [...d.tr], wc: [...d.wc], fc: [...d.fc] });

let draft = decode(location.hash.slice(1)) || clone(PATTERNS[0]);
let dye = 2, back = false, sound = false;
let E = 0, P = 0, D = 10, dpr = 1;            // ends, picks, device px per square
let cloth = null;                             // cached renderings
let layers = [];
let woven = 0, weaving = false, rate = 0;     // picks woven so far
let lift = 0, liftTo = 0;
let hover = null, cursor = null, dirty = true;
const history = [];

/* ---------- thread drawing ---------- */

const sprites = new Map();
function shade(hex, k) { // k<0 darkens, k>0 lightens
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join()})`;
}
// One square of thread. a/b say whether it dives under at its start/end.
function sprite(col, vertical, a, b, S) {
  const key = [col, vertical, a, b, S].join();
  if (sprites.has(key)) return sprites.get(key);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), hex = DYES[col][1];
  if (!vertical) { g.translate(0, S); g.rotate(-Math.PI / 2); g.translate(S, 0); g.scale(-1, 1); }
  // drawn as a vertical thread; the transform lays it on its side
  const m = S * .05, w = S - 2 * m, r = w * .42;
  g.beginPath();
  g.roundRect(m, a ? S * .02 : -S, w, S * 3 - (a ? S * 1.02 : 0) - (b ? S * 1.02 : 0), [a ? r : 0, a ? r : 0, b ? r : 0, b ? r : 0]);
  g.clip();
  let gr = g.createLinearGradient(m, 0, m + w, 0);
  gr.addColorStop(0, shade(hex, -.3)); gr.addColorStop(.3, shade(hex, .14));
  gr.addColorStop(.6, hex); gr.addColorStop(1, shade(hex, -.45));
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  if (S > 7) { // the twist of the yarn
    g.strokeStyle = shade(hex, -.6); g.globalAlpha = .2; g.lineWidth = Math.max(.7, S * .055);
    g.beginPath();
    for (let y = -S; y < S * 2; y += S / 3) { g.moveTo(0, y + S * .45); g.lineTo(S, y); }
    g.stroke(); g.globalAlpha = 1;
  }
  for (const [on, y0, y1] of [[a, 0, S * .5], [b, S, S * .5]]) if (on) {
    gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, 'rgba(8,14,16,.5)'); gr.addColorStop(1, 'rgba(8,14,16,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  sprites.set(key, c);
  return c;
}

function drawLayer(g, d, L, ends, picks, S, flip) {
  const R = d.thr.length, T = d.tr.length;
  const hasW = i => (L.shafts >> d.thr[i % R]) & 1, hasF = p => (L.treadles >> d.tr[p % T]) & 1;
  const up = (i, p) => warpUp(d, i, p) ^ (flip ? 1 : 0);
  const end = j => flip ? j : ends - 1 - j;
  for (let p = 0; p < picks; p++) for (let j = 0; j < ends; j++) {
    const i = end(j), w = hasW(i), f = hasF(p);
    if (!w && !f) continue;
    const wc = d.wc[i % d.wc.length], fc = d.fc[p % d.fc.length], x = j * S, y = p * S;
    if (w && !f) { g.drawImage(sprite(wc, true, false, false, S), x, y); continue; }
    if (f && !w) { g.drawImage(sprite(fc, false, false, false, S), x, y); continue; }
    if (up(i, p)) {
      g.drawImage(sprite(fc, false, false, false, S), x, y);
      const a = p > 0 && hasF(p - 1) && !up(i, p - 1), b = hasF(p + 1) && !up(i, p + 1);
      g.drawImage(sprite(wc, true, !!a, !!b, S), x, y);
    } else {
      g.drawImage(sprite(wc, true, false, false, S), x, y);
      const a = j > 0 && hasW(end(j - 1)) && up(end(j - 1), p);
      const b = j < ends - 1 && hasW(end(j + 1)) && up(end(j + 1), p);
      g.drawImage(sprite(fc, false, !!a, !!b, S), x, y);
    }
  }
}
const ALL = { shafts: 255, treadles: 255 };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function buildCloth() {
  const w = E * D, h = P * D;
  const whole = sheet(w, h), g = whole.getContext('2d');
  g.fillStyle = '#141c1e'; g.fillRect(0, 0, w, h);
  drawLayer(g, draft, ALL, E, P, D, back);
  const bare = sheet(w, h);
  drawLayer(bare.getContext('2d'), draft, { shafts: 255, treadles: 0 }, E, P, D, back);
  cloth = { whole, bare, parts: null };
}
function buildParts() {
  const order = back ? layers.slice().reverse() : layers;
  cloth.parts = order.map(L => {
    const c = sheet(E * D, P * D);
    drawLayer(c.getContext('2d'), draft, L, E, P, D, back);
    return c;
  });
}

/* ---------- the draft ---------- */

const TOP = 10.5; // squares above the cloth
const shaftY = s => 1.5 + (7 - s), treadleX = t => E + 1 + t;

function box(x, y, w = 1, h = 1) {
  const x0 = Math.round(x * D), y0 = Math.round(y * D);
  return [x0, y0, Math.round((x + w) * D) - x0, Math.round((y + h) * D) - y0];
}
function gridlines(x, y, w, h) {
  ctx.fillStyle = 'rgba(238,244,241,.55)'; ctx.fillRect(...box(x, y, w, h));
  ctx.fillStyle = LINE;
  const t = Math.max(1, Math.round(dpr * .75)), [X, Y, W, H] = box(x, y, w, h);
  for (let i = 0; i <= w; i++) ctx.fillRect(X + i * D, Y, t, H);
  for (let i = 0; i <= h; i++) ctx.fillRect(X, Y + i * D, W + t, t);
}
function mark(x, y, color, strong) {
  const [X, Y, W, H] = box(x, y), g = Math.max(1, Math.round(D * .14));
  ctx.globalAlpha = strong ? 1 : .42; ctx.fillStyle = color;
  ctx.fillRect(X + g, Y + g, W - 2 * g + 1, H - 2 * g + 1);
  ctx.globalAlpha = 1;
}
function ring(x, y, w, h) {
  const [X, Y, W, H] = box(x, y, w, h), t = Math.max(2, Math.round(1.6 * dpr));
  ctx.strokeStyle = MARK; ctx.lineWidth = t; ctx.strokeRect(X, Y, W, H);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { thr, tie, tr, wc, fc } = draft;
  const f = cursor || hover;
  let pick = -1, end = -1;
  if (weaving) pick = Math.min(P - 1, Math.floor(woven));
  else if (f && f.zone === 'cloth') { pick = f.p; end = f.i; }
  else if (f && (f.zone === 'treadling' || f.zone === 'weftdye')) pick = f.p;
  const treadle = pick >= 0 ? tr[pick % tr.length] : -1;
  const lifted = treadle >= 0 ? tie[treadle] : 0;

  gridlines(0, 1.5, E, 8); gridlines(E + 1, 1.5, 8, 8); gridlines(E + 1, TOP, 8, P);

  for (let i = 0; i < E; i++) {
    const x = E - 1 - i, s = thr[i % thr.length];
    ctx.fillStyle = DYES[wc[i % wc.length]][1]; ctx.fillRect(...box(x, 0));
    mark(x, shaftY(s), (lifted >> s) & 1 ? MARK : INK, i < thr.length || (lifted >> s) & 1);
  }
  for (let t = 0; t < 8; t++) for (let s = 0; s < 8; s++)
    if ((tie[t] >> s) & 1) mark(treadleX(t), shaftY(s), t === treadle ? MARK : INK, true);
  for (let p = 0; p < P; p++) {
    ctx.fillStyle = DYES[fc[p % fc.length]][1]; ctx.fillRect(...box(E + 9.5, TOP + p));
    mark(treadleX(tr[p % tr.length]), TOP + p, p === pick ? MARK : INK, p < tr.length || p === pick);
  }

  // cloth
  const y0 = Math.round(TOP * D), w = E * D, h = P * D;
  if (lift > .001 && layers.length > 1) {
    if (!cloth.parts) buildParts();
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0, w, h); ctx.clip();
    ctx.globalAlpha = Math.max(0, 1 - lift * 3); ctx.fillStyle = '#141c1e'; ctx.fillRect(0, y0, w, h); ctx.globalAlpha = 1;
    const n = cloth.parts.length, span = Math.min(E, P) * .36 * lift;
    for (let k = n - 1; k >= 0; k--) {
      const o = Math.round((k / (n - 1) - .5) * span * D);
      ctx.shadowColor = 'rgba(10,25,25,.5)'; ctx.shadowBlur = 5 * dpr * lift; ctx.shadowOffsetX = ctx.shadowOffsetY = 4 * dpr * lift;
      ctx.drawImage(cloth.parts[k], o, y0 + o);
    }
    ctx.restore();
  } else {
    const full = Math.floor(woven), part = woven - full;
    if (full < P) ctx.drawImage(cloth.bare, 0, full * D, w, h - full * D, 0, y0 + full * D, w, h - full * D);
    if (full > 0) ctx.drawImage(cloth.whole, 0, 0, w, full * D, 0, y0, w, full * D);
    if (full < P && part > 0) { // the shuttle goes left, then right
      const len = Math.max(1, Math.round(w * part)), x = full % 2 ? w - len : 0;
      ctx.drawImage(cloth.whole, x, full * D, len, D, x, y0 + full * D, len, D);
      const sx = Math.max(0, Math.min(w - 4 * D, full % 2 ? x - 2 * D : len - 2 * D));
      ctx.fillStyle = '#3a2a20'; ctx.beginPath();
      ctx.ellipse(sx + 2 * D, y0 + (full + .5) * D, 2 * D, D * .55, 0, 0, 7); ctx.fill();
      ctx.fillStyle = DYES[fc[full % fc.length]][1]; ctx.fillRect(sx + 1.2 * D, y0 + (full + .28) * D, 1.6 * D, D * .44);
    }
  }

  if (end >= 0) { ring(E - 1 - end, 1.5, 1, 8); ring(treadleX(treadle), 1.5, 1, 8); ring(E + 1, TOP + pick, 8, 1); }
  if (f) {
    if (f.zone === 'cloth') ring(back ? f.i : E - 1 - f.i, TOP + f.p, 1, 1);
    else if (f.zone === 'threading') ring(E - 1 - f.i, shaftY(f.s), 1, 1);
    else if (f.zone === 'tieup') ring(treadleX(f.t), shaftY(f.s), 1, 1);
    else if (f.zone === 'treadling') ring(treadleX(f.t), TOP + f.p, 1, 1);
    else if (f.zone === 'warpdye') ring(E - 1 - f.i, 0, 1, 1);
    else if (f.zone === 'weftdye') ring(E + 9.5, TOP + f.p, 1, 1);
  }
}

/* ---------- state changes ---------- */

function changed() {
  layers = layersOf(draft);
  if (layers.length < 2) { lift = liftTo = 0; }
  buildCloth(); report(); syncPanel();
  window.history.replaceState(null, '', '#' + encode(draft));
  dirty = true;
}
function remember() {
  const e = encode(draft);
  if (history[history.length - 1] !== e) history.push(e);
  if (history.length > 200) history.shift();
}
function load(d, animate = true) {
  remember(); draft = clone(d); lift = liftTo = 0; changed();
  if (animate) startWeave(42);
}

function report() {
  const v = $('verdict'), fl = longestFloat(draft), cloths = layers.filter(l => l.woven).length;
  const loose = layers.filter(l => !l.woven);
  let msg;
  if (layers.length === 1) {
    msg = `Yes. Every thread is locked to every other. The longest float skips ${fl} thread${fl === 1 ? '' : 's'}` +
      (fl === 1 ? ', as tight as weaving gets.' : fl > 7 ? ', long enough to snag on a ring.' : '.');
  } else if (!loose.length) {
    msg = `No. This is ${cloths} separate cloths, one lying on top of the other, with nothing joining them.`;
  } else {
    const kinds = [...new Set(loose.map(l => l.kind ? 'warp' : 'weft'))].join(' and ');
    msg = cloths ? `No. Some ${kinds} threads never cross to the other face, so they would slide right off.`
      : 'No. Nothing interlaces. This is a pile of string.';
  }
  v.textContent = msg;
  $('lift').hidden = layers.length < 2;
  $('lift').textContent = liftTo ? 'Lay it back' : 'Pull it apart';
}

const REPS = [['thr', 'Threading'], ['tr', 'Treadling'], ['wc', 'Warp colours'], ['fc', 'Weft colours']];
function syncPanel() {
  const now = encode(draft);
  document.querySelectorAll('#patterns button').forEach((b, i) => b.setAttribute('aria-pressed', encode(PATTERNS[i]) === now));
  document.querySelectorAll('#dyes button').forEach((b, i) => b.setAttribute('aria-pressed', i === dye));
  $('dyename').textContent = DYES[dye][0];
  for (const [k] of REPS) {
    $('n-' + k).textContent = draft[k].length;
    $('dec-' + k).disabled = draft[k].length <= 1; $('inc-' + k).disabled = draft[k].length >= MAXREP;
  }
  $('undo').disabled = !history.length;
  $('back').setAttribute('aria-pressed', back); $('sound').setAttribute('aria-pressed', sound);
  $('weave').textContent = weaving ? 'Stop' : 'Weave';
}

/* ---------- pointing at squares ---------- */

function hit(gx, gy) {
  const i = E - 1 - Math.floor(gx), p = Math.floor(gy - TOP), s = 7 - Math.floor(gy - 1.5), t = Math.floor(gx - E - 1);
  const inE = gx >= 0 && gx < E, inS = gy >= 1.5 && gy < 9.5, inP = p >= 0 && p < P, inT = t >= 0 && t < 8;
  if (inE && gy >= 0 && gy < 1.25) return { zone: 'warpdye', i };
  if (inE && inS) return { zone: 'threading', i, s };
  if (inT && inS) return { zone: 'tieup', t, s };
  if (inT && inP) return { zone: 'treadling', t, p };
  if (gx >= E + 9.25 && gx < E + 10.6 && inP) return { zone: 'weftdye', p };
  if (inE && inP) return { zone: 'cloth', i: back ? E - 1 - i : i, p };
  return null;
}
const list = m => { const a = seq(8, s => s).filter(s => (m >> s) & 1).map(s => s + 1);
  return !a.length ? 'nothing' : a.length === 1 ? 'shaft ' + a[0] : 'shafts ' + a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };

const IDLE = 'Point at the cloth to see why a thread is on top.';
function describe(f) {
  if (!f) return IDLE;
  const sh = f.i !== undefined && draft.thr[f.i % draft.thr.length] + 1;
  if (f.zone === 'cloth') {
    const t = draft.tr[f.p % draft.tr.length], up = warpUp(draft, f.i, f.p);
    return `Treadle ${t + 1} lifts ${list(draft.tie[t])}. This warp thread is on shaft ${sh}, so ` +
      `${up ? 'it rises over the weft' : 'it stays down and the weft covers it'}${back ? '. From the back, that is reversed.' : '.'}`;
  }
  return {
    threading: () => `Threading. Warp thread ${f.i + 1} is on shaft ${sh}.` + (sh === f.s + 1 ? '' : ` Click to move it to shaft ${f.s + 1}.`),
    tieup: () => `Tie-up. Treadle ${f.t + 1} lifts ${list(draft.tie[f.t])}. Click to ${(draft.tie[f.t] >> f.s) & 1 ? 'untie' : 'tie'} shaft ${f.s + 1}.`,
    treadling: () => `Treadling. Weft row ${f.p + 1} presses treadle ${draft.tr[f.p % draft.tr.length] + 1}.` + (draft.tr[f.p % draft.tr.length] === f.t ? '' : ` Click to use treadle ${f.t + 1}.`),
    warpdye: () => `Warp thread ${f.i + 1} is ${DYES[draft.wc[f.i % draft.wc.length]][0].toLowerCase()}. Click to dye it ${DYES[dye][0].toLowerCase()}.`,
    weftdye: () => `Weft row ${f.p + 1} is ${DYES[draft.fc[f.p % draft.fc.length]][0].toLowerCase()}. Click to dye it ${DYES[dye][0].toLowerCase()}.`,
  }[f.zone]();
}
function say() { const s = describe(cursor || hover); if ($('readout').textContent !== s) $('readout').textContent = s; }

let stroke = null;
function apply(f) {
  const before = encode(draft), n = clone(draft);
  if (f.zone === 'threading') n.thr[f.i % n.thr.length] = f.s;
  if (f.zone === 'treadling') n.tr[f.p % n.tr.length] = f.t;
  if (f.zone === 'warpdye') n.wc[f.i % n.wc.length] = dye;
  if (f.zone === 'weftdye') n.fc[f.p % n.fc.length] = dye;
  if (f.zone === 'tieup') {
    if (stroke.on === undefined) stroke.on = !((n.tie[f.t] >> f.s) & 1);
    n.tie[f.t] = stroke.on ? n.tie[f.t] | (1 << f.s) : n.tie[f.t] & ~(1 << f.s);
  }
  if (encode(n) === before) return;
  if (!stroke.saved) { remember(); stroke.saved = true; }
  draft = n; changed();
}
function at(e) {
  const r = canvas.getBoundingClientRect(), k = dpr / D;
  return hit((e.clientX - r.left) * k, (e.clientY - r.top) * k);
}
canvas.addEventListener('pointerdown', e => {
  if (e.button) return;
  cursor = null; hover = at(e);
  if (hover && hover.zone !== 'cloth') { stroke = { zone: hover.zone }; canvas.setPointerCapture(e.pointerId); apply(hover); }
  say(); dirty = true;
});
canvas.addEventListener('pointermove', e => {
  const f = at(e); cursor = null;
  if (JSON.stringify(f) === JSON.stringify(hover)) return;
  hover = f;
  if (stroke && f && f.zone === stroke.zone) apply(f);
  canvas.style.cursor = f && f.zone !== 'cloth' ? 'pointer' : f ? 'crosshair' : 'default';
  say(); dirty = true;
});
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { stroke = null; });
canvas.addEventListener('pointerleave', () => { hover = null; say(); dirty = true; });
canvas.addEventListener('blur', () => { cursor = null; say(); dirty = true; });

let kx = 0, ky = 0; // keyboard position, in squares: columns 0..E+8, rows 0..P+8
const keyHit = () => hit(kx < E ? kx + .5 : kx < E + 8 ? kx + 1.5 : E + 10, ky === 0 ? .5 : ky < 9 ? ky + 1 : ky - 9 + TOP + .5);
canvas.addEventListener('focus', () => {
  if (!canvas.matches(':focus-visible')) return;
  kx = E; ky = 1; cursor = keyHit(); say(); dirty = true;
});
canvas.addEventListener('keydown', e => {
  const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (mv) {
    e.preventDefault();
    const nx = Math.max(0, Math.min(E + 8, kx + mv[0])), ny = Math.max(0, Math.min(P + 8, ky + mv[1]));
    const ox = kx, oy = ky; kx = nx; ky = ny;
    const f = keyHit(); if (f) cursor = f; else { kx = ox; ky = oy; }
    say(); dirty = true;
  } else if ((e.key === 'Enter' || e.key === ' ') && cursor) {
    e.preventDefault(); stroke = {}; apply(cursor); stroke = null; say();
  }
});

/* ---------- weaving, and what it sounds like ---------- */

let audio = null;
const SCALE = [0, 2, 5, 7, 9, 12, 14, 17]; // one note per shaft
function pluck(lifted) {
  if (!audio || audio.state !== 'running') return;
  let k = 0; const t0 = audio.currentTime;
  for (let s = 0; s < 8; s++) if ((lifted >> s) & 1) {
    const o = audio.createOscillator(), g = audio.createGain(), t = t0 + k++ * .022;
    o.type = 'triangle'; o.frequency.value = 146.83 * 2 ** (SCALE[s] / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + .6);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .65);
  }
}
function startWeave(r) {
  if (calm && r > 10) { woven = P; weaving = false; dirty = true; syncPanel(); return; }
  lift = liftTo = 0; report(); woven = 0; rate = r; weaving = true;
  if (r <= 10) pluck(draft.tie[draft.tr[0]]);
  syncPanel();
}
function stopWeave() { weaving = false; woven = P; dirty = true; syncPanel(); }

let last = performance.now();
function frame(now) {
  // the first frame's timestamp can predate `last`, so never step backwards
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (weaving) {
    const was = Math.floor(woven); woven += dt * rate; dirty = true;
    if (woven >= P) stopWeave();
    else if (rate <= 10 && Math.floor(woven) !== was) pluck(draft.tie[draft.tr[Math.floor(woven) % draft.tr.length]]);
  }
  if (lift !== liftTo) {
    lift = calm || Math.abs(liftTo - lift) < .002 ? liftTo : lift + (liftTo - lift) * (1 - Math.exp(-dt * 5));
    dirty = true;
  }
  if (dirty) { dirty = false; draw(); }
  requestAnimationFrame(frame);
}

/* ---------- controls ---------- */

PATTERNS.forEach(p => {
  const b = document.createElement('button'), c = sheet(156, 104);
  const g = c.getContext('2d'); g.fillStyle = '#141c1e'; g.fillRect(0, 0, 156, 104);
  drawLayer(g, p, ALL, 26, 18, 6, false);
  b.append(c, p.name); b.onclick = () => load(p); $('patterns').append(b);
});
DYES.forEach(([name, hex], i) => {
  const b = document.createElement('button');
  b.style.setProperty('--c', hex); b.title = name; b.setAttribute('aria-label', name);
  b.onclick = () => { dye = i; syncPanel(); }; $('dyes').append(b);
});
for (const [k, label] of REPS) {
  const name = document.createElement('span'); name.textContent = label;
  const box = document.createElement('div'); box.className = 'step';
  const out = document.createElement('output'); out.id = 'n-' + k;
  const mk = (id, text, aria, step) => {
    const b = document.createElement('button'); b.id = id + k; b.textContent = text; b.setAttribute('aria-label', `${aria} ${label.toLowerCase()} repeat`);
    b.onclick = () => {
      const a = draft[k], n = a.length + step; if (n < 1 || n > MAXREP) return;
      remember(); draft = clone(draft); draft[k] = seq(n, i => a[i % a.length]); changed();
    };
    return b;
  };
  box.append(mk('dec-', '−', 'Shorten', -1), out, mk('inc-', '+', 'Lengthen', 1));
  $('repeats').append(name, box);
}
$('random').onclick = () => { let d; do d = randomDraft(); while (layersOf(d).length > 1); load(d); };
$('weave').onclick = () => weaving ? stopWeave() : startWeave(7);
$('sound').onclick = async () => {
  sound = !sound; syncPanel();
  if (!audio && sound) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio) await (sound ? audio.resume() : audio.suspend());
  if (sound) pluck(draft.tie[draft.tr[0]]);
};
$('back').onclick = () => { back = !back; cursor = null; buildCloth(); syncPanel(); dirty = true; };
$('lift').onclick = () => { if (weaving) stopWeave(); liftTo = liftTo ? 0 : 1; report(); };
function undo() { if (!history.length) return; draft = decode(history.pop()); changed(); say(); }
$('undo').onclick = undo;
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } });
addEventListener('hashchange', () => { const d = decode(location.hash.slice(1)); if (d) load(d); });
$('save').onclick = () => {
  const c = sheet(1600, 1600), g = c.getContext('2d');
  g.fillStyle = '#141c1e'; g.fillRect(0, 0, 1600, 1600); drawLayer(g, draft, ALL, 80, 80, 20, back);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cloth.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
};

function resize() {
  const st = $('stage'), w = st.clientWidth, h = st.clientHeight, css = w < 500 ? 10 : w < 1100 ? 12 : 14;
  dpr = Math.min(3, window.devicePixelRatio || 1); D = Math.round(css * dpr);
  const nE = Math.max(12, Math.floor(w * dpr / D - 10.6)), nP = Math.max(12, Math.floor(h * dpr / D - TOP - .1));
  const whole = woven >= P; E = nE; P = nP; if (whole) woven = P;
  canvas.width = Math.ceil((E + 10.5) * D) + 2; canvas.height = Math.ceil((TOP + P) * D) + 2;
  canvas.style.width = canvas.width / dpr + 'px'; canvas.style.height = canvas.height / dpr + 'px';
  document.querySelector('footer').style.width = canvas.style.width;
  sprites.clear(); hover = cursor = null; buildCloth(); dirty = true;
}
layers = layersOf(draft);
resize(); changed(); say(); startWeave(42);
new ResizeObserver(resize).observe($('stage'));
requestAnimationFrame(frame);
