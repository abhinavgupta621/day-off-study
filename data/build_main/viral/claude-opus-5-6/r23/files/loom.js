'use strict';
/* A draft is: S shafts (and S treadles), thr[end]=shaft, tre[pick]=treadle,
   tie[treadle]=bitmask of lifted shafts, wc/fc = warp and weft yarn indexes. */
const W = 64, H = 48;
const YARN = [
  ['Undyed wool', '#ebe2cc'], ['Weld', '#d9a82a'], ['Madder', '#b23a2b'], ['Cochineal', '#bf4a6c'], ['Woad', '#83a5b8'],
  ['Indigo', '#29426f'], ['Weld over indigo', '#5b7543'], ['Walnut', '#6a4731'], ['Logwood', '#46315a'], ['Iron black', '#23252b']
];
const $ = id => document.getElementById(id);
const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
const mix = (a, b, t) => 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * t)) + ')';
const SH = YARN.map(([, h]) => { const c = rgb(h), k = [14, 14, 26], w = [255, 250, 235];
  return { base: h, hi: mix(c, w, .2), lo: mix(c, k, .28), end: mix(c, k, .38), under: mix(c, k, .62) }; });

const rep = (a, n) => Array.from({ length: n }, (_, i) => a[i % a.length]);
const bits = a => a.reduce((m, s) => m | 1 << s, 0);
const twill = (S, base) => Array.from({ length: S }, (_, t) => bits(base.map(b => (b + t) % S)));
const runs = (...p) => p.flatMap(([c, n]) => Array(n).fill(c));
const make = (S, thr, tie, tre, wc, fc) => ({ S, thr: rep(thr, W), tie: rep(tie, S), tre: rep(tre, H), wc: rep(wc, W), fc: rep(fc, H) });
const up4 = [0, 1, 2, 3], up8 = [0, 1, 2, 3, 4, 5, 6, 7], pt4 = [0, 1, 2, 3, 2, 1], pt8 = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
const tabby = [bits([0, 2]), bits([1, 3]), 0, 0];
const advance = (S, run, step, n) => Array.from({ length: n }, (_, i) => (i % run + Math.floor(i / run) * step) % S);
const steps = (S, st, n) => { let t = 0; return Array.from({ length: n }, (_, i) => { const v = t % S; t += st[i % st.length]; return v; }); };
const cabin = (a, b) => [...rep([a, b], 16), ...rep([b, a], 16)];
const sett = runs([2, 10], [9, 2], [2, 2], [9, 6], [1, 2], [6, 10], [1, 2], [9, 6], [2, 2], [9, 2], [2, 4]);

const BOOK = [
  ['Gingham', make(4, up4, tabby, [0, 1], runs([2, 8], [0, 8]), runs([2, 8], [0, 8]))],
  ['Denim', make(4, up4, twill(4, [0, 1, 2]), up4, [5], [0])],
  ['Houndstooth', make(4, up4, twill(4, [0, 1]), up4, runs([9, 4], [0, 4]), runs([9, 4], [0, 4]))],
  ['Herringbone', make(4, [0, 1, 2, 3, 0, 1, 2, 3, 1, 0, 3, 2, 1, 0, 3, 2], twill(4, [0, 1]), up4, [0], [7])],
  ['Log cabin', make(4, up4, tabby, [0, 1], cabin(8, 1), cabin(8, 1))],
  ['Goose-eye', make(4, pt4, twill(4, [0, 1]), pt4, [0], [6])],
  ['Tartan', make(4, up4, twill(4, [0, 1]), up4, sett, sett)],
  ['Diamond twill', make(8, pt8, twill(8, [0, 1, 2, 5]), pt8, [0], [3])],
  ['Undulating twill', make(8, up8, twill(8, [0, 1, 2, 5]), steps(8, [1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 2, 2], H), [4], [5])],
  ['Advancing twill', make(8, advance(8, 4, 1, W), twill(8, [0, 1, 4]), advance(8, 4, 1, H), [5], [1])],
  ['Satin', make(8, up8, up8.map(t => 1 << t * 3 % 8), up8, [8], runs([3, 12], [2, 12]))],
  ['Double cloth', make(4, up4, [bits([0]), bits([0, 1, 2]), bits([2]), bits([0, 2, 3])], up4, [1, 5], [1, 5])]
];
const clone = d => JSON.parse(JSON.stringify(d));
const lifted = (d, i, j) => d.tie[d.tre[j]] >> d.thr[i] & 1;

/* ---------- drawing cloth ---------- */
function drawCloth(g, d, c, w, h) {
  const p = c >= 7 ? Math.max(.5, c * .07) : 0, e = Math.max(.8, c * .16);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i * c, y = j * c, u = lifted(d, i, j), a = SH[d.wc[i]], b = SH[d.fc[j]];
    const top = u ? a : b, low = u ? b : a;
    g.fillStyle = low.under; g.fillRect(x, y, c, c);
    // does the float carry on into the neighbouring crossing?
    const before = u ? j > 0 && lifted(d, i, j - 1) : i > 0 && !lifted(d, i - 1, j);
    const after = u ? j < h - 1 && lifted(d, i, j + 1) : i < w - 1 && !lifted(d, i + 1, j);
    const s0 = before ? 0 : p, len = c - s0 - (after ? 0 : p), wid = c - 2 * p;
    const bar = (col, along, l, across, k) => { g.fillStyle = col; u ? g.fillRect(x + across, y + along, k, l) : g.fillRect(x + along, y + across, l, k); };
    bar(top.base, s0, len, p, wid);
    if (c >= 4) {
      bar(top.hi, s0, len, p + wid * .2, wid * .26);
      bar(top.lo, s0, len, p + wid * .8, wid * .2);
    }
    if (!before) bar(top.end, s0, e, p, wid);
    if (!after) bar(top.end, s0 + len - e, e, p, wid);
    if (c >= 9) {
      g.strokeStyle = 'rgba(10,10,25,.16)'; g.lineWidth = .8; g.beginPath();
      for (const q of [.3, .75]) {
        if (u) { g.moveTo(x + p, y + c * q + c * .12); g.lineTo(x + c - p, y + c * q - c * .12); }
        else { g.moveTo(x + c * q - c * .12, y + p); g.lineTo(x + c * q + c * .12, y + c - p); }
      }
      g.stroke();
    }
  }
}

/* ---------- checking cloth ---------- */
function longestFloat(d) {
  let best = 0;
  const scan = (n, m, f) => { for (let a = 0; a < n; a++) { let run = 0, last = -1; for (let b = 0; b < m; b++) { const v = f(a, b); run = v === last ? run + 1 : 1; last = v; if (run > best) best = run; } } };
  scan(W, H, (i, j) => lifted(d, i, j)); scan(H, W, (j, i) => lifted(d, i, j));
  return best;
}
/* Draw an arrow from each thread to every thread it passes over. The cloth is
   one piece exactly when you can follow arrows from any thread to any other. */
function looseThreads(d) {
  const N = W + H;
  const over = (a, b) => a < W ? b >= W && !!lifted(d, a, b - W) : b < W && !lifted(d, b, a - W);
  const flood = (start, seen, back) => { const q = [start]; seen[start] = 1; while (q.length) { const a = q.pop(); for (let b = 0; b < N; b++) if (!seen[b] && (back ? over(b, a) : over(a, b))) { seen[b] = 1; q.push(b); } } };
  // threads that can reach each other are bound together; count all those outside the largest piece
  const done = new Uint8Array(N); let largest = 0;
  for (let v = 0; v < N; v++) if (!done[v]) {
    const to = new Uint8Array(N), from = new Uint8Array(N); let n = 0;
    flood(v, to, false); flood(v, from, true);
    for (let k = 0; k < N; k++) if (to[k] && from[k]) { done[k] = 1; n++; }
    largest = Math.max(largest, n);
  }
  return N - largest;
}

/* ---------- state ---------- */
let d = clone(BOOK[9][1]), chosen = 9, yarn = 2, past = [];
let cell = 10, vw = W, S = d.S, hover = null, cursor = { col: 0, row: 1 }, keyed = false;
let weaving = false, pos = H, lastT = 0, lastPick = -1;
const cv = $('loom'), g = cv.getContext('2d'), cloth = document.createElement('canvas');
let dpr = 1, geo = {};

function layout() {
  const avail = $('wrap').clientWidth;
  dpr = Math.min(3, window.devicePixelRatio || 1);
  vw = avail >= 640 ? W : 32; S = d.S;
  cell = Math.min(13, Math.floor(avail / (vw + 8 + 2.4) * 2) / 2);
  const gap = cell * .7;
  geo = { thrY: cell + gap, clothY: cell + 2 * gap + S * cell, treX: vw * cell + gap, colX: vw * cell + 2 * gap + S * cell };
  const w = geo.colX + cell + 1, h = geo.clothY + H * cell + 1;
  cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  recloth();
}
function recloth() {
  cloth.width = Math.ceil(vw * cell * dpr); cloth.height = Math.ceil(H * cell * dpr);
  const k = cloth.getContext('2d'); k.scale(dpr, dpr); drawCloth(k, d, cell, vw, H);
  draw();
}

/* ---------- drawing the loom ---------- */
function grid(x, y, cols, rows) {
  g.fillStyle = '#f3f5f1'; g.fillRect(x, y, cols * cell, rows * cell);
  g.strokeStyle = '#c3ccc9'; g.lineWidth = 1; g.beginPath();
  for (let i = 0; i <= cols; i++) { const q = Math.round(x + i * cell) + .5; g.moveTo(q, y); g.lineTo(q, y + rows * cell); }
  for (let j = 0; j <= rows; j++) { const q = Math.round(y + j * cell) + .5; g.moveTo(x, q); g.lineTo(x + cols * cell, q); }
  g.stroke();
}
function mark(x, y, col) { g.fillStyle = col; g.fillRect(x + 1.5, y + 1.5, cell - 2, cell - 2); }
function draw() {
  const c = cell, { thrY, clothY, treX, colX } = geo, INK = '#1b2436', RED = '#a93426';
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const pick = weaving ? Math.min(H - 1, Math.floor(pos)) : hover && hover.j !== undefined ? hover.j : -1;
  const treadle = pick >= 0 ? d.tre[pick] : hover && hover.a === 'tie' ? hover.t : -1;
  const mask = treadle >= 0 ? d.tie[treadle] : 0;
  const endI = !weaving && hover && hover.i !== undefined ? hover.i : -1;

  for (let i = 0; i < vw; i++) { g.fillStyle = SH[d.wc[i]].base; g.fillRect(i * c + .5, 0, c - 1, c); }
  for (let j = 0; j < H; j++) { g.fillStyle = SH[d.fc[j]].base; g.fillRect(colX, clothY + j * c + .5, c, c - 1); }

  grid(0, thrY, vw, S); grid(treX, thrY, S, S); grid(treX, clothY, S, H);
  g.fillStyle = 'rgba(217,168,42,.36)';
  for (let s = 0; s < S; s++) if (mask >> s & 1) g.fillRect(0, thrY + (S - 1 - s) * c, vw * c, c);
  if (treadle >= 0) g.fillRect(treX + treadle * c, thrY, c, S * c);
  if (pick >= 0) g.fillRect(treX, clothY + pick * c, S * c, c);
  if (endI >= 0) g.fillRect(endI * c, thrY, c, S * c);

  for (let i = 0; i < vw; i++) mark(i * c, thrY + (S - 1 - d.thr[i]) * c, mask >> d.thr[i] & 1 ? RED : INK);
  for (let t = 0; t < S; t++) for (let s = 0; s < S; s++) if (d.tie[t] >> s & 1) mark(treX + t * c, thrY + (S - 1 - s) * c, t === treadle ? RED : INK);
  for (let j = 0; j < H; j++) mark(treX + d.tre[j] * c, clothY + j * c, j === pick ? RED : INK);

  // finished cloth, then the open warp below it while weaving
  const row = Math.min(H, Math.floor(pos)), full = vw * c;
  if (pos >= H) g.drawImage(cloth, 0, clothY, full, H * c);
  else {
    const y = clothY + row * c, frac = pos - row, ltr = row % 2 === 0;
    g.fillStyle = '#151b29'; g.fillRect(0, clothY, full, H * c);
    for (let i = 0; i < vw; i++) {
      const u = mask >> d.thr[i] & 1, q = SH[d.wc[i]];
      g.fillStyle = u ? q.base : q.under; g.fillRect(i * c + c * .22, y, c * .56, (H - row) * c);
      if (u) { g.fillStyle = q.hi; g.fillRect(i * c + c * .34, y, c * .16, (H - row) * c); }
    }
    const thrown = Math.min(1, frac / .8) * full;
    g.save(); g.beginPath(); g.rect(0, clothY, full, row * c); g.rect(ltr ? 0 : full - thrown, y, thrown, c); g.clip();
    g.drawImage(cloth, 0, clothY, full, H * c); g.restore();
    const sx = ltr ? thrown : full - thrown, sy = y + c / 2, L = c * 3.2;
    g.save(); g.beginPath(); g.rect(0, clothY, full, H * c); g.clip();
    g.fillStyle = '#c99a62'; g.beginPath(); g.moveTo(sx - L, sy); g.quadraticCurveTo(sx, sy - c * 1.7, sx + L, sy); g.quadraticCurveTo(sx, sy + c * 1.7, sx - L, sy); g.fill();
    g.fillStyle = SH[d.fc[row]].base; g.fillRect(sx - c * 1.2, sy - c * .32, c * 2.4, c * .64);
    g.restore();
  }
  if (!weaving && hover && hover.a === 'cloth') {
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(hover.i * c, clothY + hover.j * c, c, c);
    g.strokeStyle = INK; g.lineWidth = 1.2; g.strokeRect(hover.i * c, clothY + hover.j * c, c, c);
  } else if (keyed && hover) {
    const x = cursor.col < vw ? cursor.col * c : cursor.col < vw + S ? treX + (cursor.col - vw) * c : colX;
    const y = cursor.row === 0 ? 0 : cursor.row <= S ? thrY + (cursor.row - 1) * c : clothY + (cursor.row - S - 1) * c;
    g.strokeStyle = RED; g.lineWidth = 2.5; g.strokeRect(x + 1, y + 1, c - 1, c - 1);
  }
}

/* ---------- words ---------- */
const list = m => { const a = []; for (let s = 0; s < S; s++) if (m >> s & 1) a.push(s + 1); return !a.length ? 'nothing' : a.length === 1 ? 'shaft ' + a[0] : 'shafts ' + a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
function explain() {
  const h = hover; let t = 'Point at any crossing in the cloth to trace it back to the grids around it.';
  if (weaving) t = 'The bright threads are lifted. The shuttle passes beneath them and over the dark ones.';
  else if (h) {
    if (h.a === 'cloth') { const u = lifted(d, h.i, h.j);
      t = `Warp thread ${h.i + 1} is on shaft ${d.thr[h.i] + 1}. Row ${h.j + 1} presses treadle ${d.tre[h.j] + 1}, which lifts ${list(d.tie[d.tre[h.j]])}. So the ${u ? 'warp' : 'weft'} is on top here.`; }
    if (h.a === 'thr') t = `Warp thread ${h.i + 1} is on shaft ${d.thr[h.i] + 1}. Click to move it to shaft ${h.s + 1}.`;
    if (h.a === 'tre') t = `Row ${h.j + 1} presses treadle ${d.tre[h.j] + 1}. Click to press treadle ${h.t + 1} instead.`;
    if (h.a === 'tie') t = `Treadle ${h.t + 1} lifts ${list(d.tie[h.t])}. Click to ${d.tie[h.t] >> h.s & 1 ? 'untie' : 'tie'} shaft ${h.s + 1}.`;
    if (h.a === 'wc') t = `Warp thread ${h.i + 1}: ${YARN[d.wc[h.i]][0]}. Click to change it to ${YARN[yarn][0]}.`;
    if (h.a === 'fc') t = `Weft row ${h.j + 1}: ${YARN[d.fc[h.j]][0]}. Click to change it to ${YARN[yarn][0]}.`;
  }
  if ($('why').textContent !== t) $('why').textContent = t;
}
function judge() {
  const n = looseThreads(d), f = longestFloat(d), v = $('verdict'); v.className = n || f > 9 ? 'bad' : '';
  const [head, body] = n
    ? ['No, it comes apart.', n === W + H - 1 ? 'No thread is bound to any other, so there is no cloth yet.' : `${n} of its ${W + H} threads ${n === 1 ? 'is' : 'are'} not bound to the largest piece, and would lift or drop away.`]
    : f > 9 ? ['Yes, but it would snag.', `It is one piece, but one thread skips ${f} crossings in a row.`]
    : ['Yes, it is one piece.', `Every thread is bound in. The longest float spans ${f} threads${f <= 2 ? ', so it is firm' : f >= 6 ? ', so it is smooth and loose' : ''}.`];
  v.innerHTML = `<b>${head}</b>${body}`;
}

/* ---------- editing ---------- */
const pack = () => [d.S, d.thr.join(''), d.tie.map(m => m.toString(16).padStart(2, '0')).join(''), d.tre.join(''), d.wc.join(''), d.fc.join('')].join('.');
function unpack(str) {
  const p = str.split('.'); if (p.length !== 6) return null;
  const s = +p[0]; if (s !== 4 && s !== 8) return null;
  const dig = (q, n, max) => q.length === n && /^\d+$/.test(q) && [...q].every(x => +x < max) ? [...q].map(Number) : null;
  if (!new RegExp(`^[0-9a-f]{${s * 2}}$`).test(p[2])) return null;
  const o = { S: s, thr: dig(p[1], W, s), tie: p[2].match(/../g).map(x => parseInt(x, 16) & (1 << s) - 1), tre: dig(p[3], H, s), wc: dig(p[4], W, 10), fc: dig(p[5], H, 10) };
  return o.thr && o.tre && o.wc && o.fc ? o : null;
}
let hashTimer;
function changed() {
  $('shafts').value = d.S; $('undo').disabled = !past.length;
  [...$('book').children].forEach((b, k) => b.setAttribute('aria-pressed', k === chosen));
  if (S !== d.S) { hover = null; cursor = { col: 0, row: 1 }; layout(); } else recloth();
  explain(); judge();
  clearTimeout(hashTimer); hashTimer = setTimeout(() => { try { history.replaceState(null, '', '#' + pack()); } catch (e) { } }, 300);
}
function remember() { past.push({ d: clone(d), chosen }); if (past.length > 100) past.shift(); }
function load(n, k) { remember(); d = clone(n); chosen = k; changed(); }

function locate(col, row) {
  if (row < 0 || col < 0 || row > S + H || col > vw + S) return null;
  if (row === 0) return col < vw ? { a: 'wc', i: col } : null;
  if (row <= S) return col < vw ? { a: 'thr', i: col, s: S - row } : col < vw + S ? { a: 'tie', t: col - vw, s: S - row } : null;
  const j = row - S - 1;
  return col < vw ? { a: 'cloth', i: col, j } : col < vw + S ? { a: 'tre', t: col - vw, j } : { a: 'fc', j };
}
function hit(ev) {
  const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, c = cell;
  const col = x < vw * c ? Math.floor(x / c) : x >= geo.treX && x < geo.treX + S * c ? vw + Math.floor((x - geo.treX) / c) : x >= geo.colX && x < geo.colX + c ? vw + S : -1;
  const row = y < c ? Math.floor(y / c) : y >= geo.thrY && y < geo.thrY + S * c ? 1 + Math.floor((y - geo.thrY) / c) : y >= geo.clothY ? S + 1 + Math.floor((y - geo.clothY) / c) : -1;
  if (col >= 0 && row >= 0) cursor = { col: Math.min(col, vw + S), row: Math.min(row, S + H) };
  return locate(col, row);
}
function spread(arr, at, v) {
  const n = +$('every').value; let ch = false;
  for (let k = n ? at % n : at; k < arr.length; k += n || arr.length) if (arr[k] !== v) { arr[k] = v; ch = true; }
  return ch;
}
let stroke = null;
function apply(h, first) {
  if (!h || h.a === 'cloth') return;
  if (first) stroke = { a: h.a, saved: false, before: { d: clone(d), chosen }, on: h.a === 'tie' ? !(d.tie[h.t] >> h.s & 1) : true };
  if (!stroke || stroke.a !== h.a) return;
  let ch = false;
  if (h.a === 'thr') ch = spread(d.thr, h.i, h.s);
  if (h.a === 'tre') ch = spread(d.tre, h.j, h.t);
  if (h.a === 'wc') ch = spread(d.wc, h.i, yarn);
  if (h.a === 'fc') ch = spread(d.fc, h.j, yarn);
  if (h.a === 'tie') { const m = stroke.on ? d.tie[h.t] | 1 << h.s : d.tie[h.t] & ~(1 << h.s); ch = m !== d.tie[h.t]; d.tie[h.t] = m; }
  if (!ch) return;
  if (!stroke.saved) { past.push(stroke.before); if (past.length > 100) past.shift(); stroke.saved = true; }
  chosen = -1; changed();
}
const point = h => { hover = h; explain(); if (!weaving) draw(); };
cv.addEventListener('pointerdown', e => { if (e.button) return; keyed = false; const h = hit(e); point(h); if (h && h.a !== 'cloth') { try { cv.setPointerCapture(e.pointerId); } catch (_) { } } apply(h, true); });
cv.addEventListener('pointermove', e => { keyed = false; const h = hit(e); if (JSON.stringify(h) !== JSON.stringify(hover)) point(h); if (stroke) apply(h, false); });
['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { stroke = null; }));
cv.addEventListener('pointerleave', e => { if (!stroke && e.pointerType === 'mouse') point(null); });
cv.addEventListener('blur', () => { if (keyed) { keyed = false; point(null); } });
cv.addEventListener('keydown', e => {
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (m) { e.preventDefault(); keyed = true; const n = { col: cursor.col + m[0], row: cursor.row + m[1] }; if (locate(n.col, n.row)) cursor = n; point(locate(cursor.col, cursor.row)); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keyed = true; const h = locate(cursor.col, cursor.row); point(h); apply(h, true); stroke = null; }
});

function undo() { const p = past.pop(); if (p) { d = p.d; chosen = p.chosen; changed(); } }
$('undo').onclick = undo;
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } });
$('shafts').onchange = e => {
  const n = +e.target.value; if (n === d.S) return; remember();
  d.tie = Array.from({ length: n }, (_, t) => (d.tie[t] || 0) & (1 << n) - 1);
  d.thr = d.thr.map(x => x % n); d.tre = d.tre.map(x => x % n); d.S = n; chosen = -1; changed();
};

/* ---------- random drafts, kept only if they would hold together ---------- */
const any = a => a[Math.floor(Math.random() * a.length)];
function randomDraft() {
  let n;
  for (let k = 0; k < 200; k++) {
    const s = any([4, 8, 8]), up = s === 4 ? up4 : up8, pt = s === 4 ? pt4 : pt8;
    const line = () => any([() => up, () => pt, () => advance(s, any([3, 4, 5, 6]), any([1, 2, 3]), W),
      () => steps(s, [...Array(any([5, 8, 13])).fill(1), ...Array(any([5, 8, 13])).fill(s - 1)], W)])();
    const base = s === 4 ? any([[0, 1], [0, 1], [0]]) : any([[0, 1, 2, 5], [0, 1, 4], [0, 1, 4, 6], [0, 1, 2, 3], [0, 3, 4, 6], [0, 1, 3, 6]]);
    const a = any([0, 0, 1, 4, 9, 5]); let b, c3; do b = any([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); while (b === a); do c3 = any([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); while (c3 === a || c3 === b);
    const w = any([4, 8, 12]), stripes = runs([a, w], [c3, any([2, 4])], [a, w], [b, 4]);
    const [wc, fc] = any([[[a], [b]], [[a], [b]], [stripes, [b]], [stripes, stripes], [[a, b], [a, b]], [[a], runs([b, w], [c3, w])]]);
    const thr = line(); n = make(s, thr, twill(s, base), Math.random() < .5 ? thr : line(), wc, fc);
    if (!looseThreads(n) && longestFloat(n) <= 7) break;
  }
  return n;
}
$('random').onclick = () => load(randomDraft(), -1);

/* ---------- weaving and sound ---------- */
let ac, out;
const NOTES = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392];
function ready() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); }
  ac.resume(); return true;
}
function tone(f0, f1, at, dur, vol, type) {
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(vol, at + .006); v.gain.exponentialRampToValueAtTime(.0001, at + dur);
  o.connect(v).connect(out); o.start(at); o.stop(at + dur + .02);
}
function chord(j) {
  if (!$('sound').checked || !ready()) return;
  const m = d.tie[d.tre[j]], now = ac.currentTime; let n = 0, tot = 0;
  for (let s = 0; s < S; s++) tot += m >> s & 1;
  for (let s = 0; s < S; s++) if (m >> s & 1) tone(NOTES[s], NOTES[s], now + n++ * .03, .75, .2 / Math.sqrt(tot), 'triangle');
  tone(95, 48, now, .1, .16, 'sine');
}
function tick(t) {
  if (!weaving) return;
  pos += Math.min(100, t - lastT) / 60000 * $('speed').value; lastT = t;
  if (pos >= H) return stop();
  const p = Math.floor(pos); if (p !== lastPick) { lastPick = p; chord(p); }
  draw(); requestAnimationFrame(tick);
}
function stop() { weaving = false; pos = H; $('weave').textContent = 'Weave'; explain(); draw(); }
$('weave').onclick = () => {
  if (weaving) return stop();
  if ($('sound').checked) ready();
  weaving = true; pos = 0; lastPick = -1; hover = null; lastT = performance.now(); $('weave').textContent = 'Stop'; explain(); requestAnimationFrame(tick);
};
$('sound').onchange = e => { if (e.target.checked) ready(); };

/* ---------- saving ---------- */
const say = t => { $('status').textContent = t; };
$('save').onclick = () => {
  const k = document.createElement('canvas'); k.width = W * 24; k.height = H * 24; drawCloth(k.getContext('2d'), d, 24, W, H);
  k.toBlob(b => { if (!b) return say('The image could not be made.'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cloth.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); say('Saved as cloth.png.'); });
};
$('link').onclick = async () => {
  const url = location.href.split('#')[0] + '#' + pack();
  try { await navigator.clipboard.writeText(url); say('Link copied. It holds the whole draft.'); }
  catch (e) { try { history.replaceState(null, '', '#' + pack()); } catch (_) { } say('Copying was blocked. The link is in the address bar.'); }
};

/* ---------- start ---------- */
BOOK.forEach(([name, n], k) => {
  const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 240; c.height = 180;
  drawCloth(c.getContext('2d'), n, 5, 48, 36); b.append(c, name); b.onclick = () => load(n, k); $('book').append(b);
});
function pickYarn(k, focus) {
  yarn = k; [...$('yarns').children].forEach((b, q) => { b.setAttribute('aria-checked', q === k); b.tabIndex = q === k ? 0 : -1; if (focus && q === k) b.focus(); });
  $('yarnName').textContent = YARN[k][0];
}
YARN.forEach(([name, h], k) => {
  const b = document.createElement('button'); b.style.backgroundColor = h; b.title = name; b.setAttribute('aria-label', name); b.setAttribute('role', 'radio');
  b.onclick = () => pickYarn(k);
  b.onkeydown = e => { const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 9, ArrowUp: 9 }[e.key]; if (m) { e.preventDefault(); pickYarn((k + m) % 10, true); } };
  $('yarns').append(b);
});
pickYarn(2);
const readHash = () => { const n = unpack(location.hash.slice(1)); if (n) { d = n; chosen = -1; } return !!n; };
readHash(); layout(); changed();
addEventListener('hashchange', () => { if (readHash()) changed(); });
addEventListener('resize', layout);
