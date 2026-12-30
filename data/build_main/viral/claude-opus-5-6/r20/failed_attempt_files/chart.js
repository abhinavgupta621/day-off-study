/* chart.js: draws the survey the way a hydrographic office would. */
const W = 1300, H = 1000, M = 34, S = W / GW;     // logical size, frame margin, px per cell
const INK = '#1f2b31', MAGENTA = '#a3216a', BLUE = '#2c6d92', BROWN = '#94692f';
const SANS = '"Gill Sans","Gill Sans MT",Optima,Candara,"Noto Sans","Segoe UI",sans-serif';
const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua","Noto Serif",Georgia,serif';
const P = o => [(o.x + .5) * S, (o.y + .5) * S];
const PI2 = Math.PI * 2;

function refine(h) { // Catmull-Rom to a 25 m grid
  const FW = GW * 2, FH = GH * 2, f = new Float32Array(FW * FH), g = (x, y) => h[clamp(y, 0, GH - 1) * GW + clamp(x, 0, GW - 1)];
  const mid = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * 2 * FW + x * 2; f[i] = g(x, y);
    f[i + 1] = mid(g(x - 1, y), g(x, y), g(x + 1, y), g(x + 2, y));
  }
  for (let y = 0; y < GH; y++) for (let X = 0; X < FW; X++) {
    const v = k => f[clamp(y + k, 0, GH - 1) * 2 * FW + X];
    f[(y * 2 + 1) * FW + X] = mid(v(-1), v(0), v(1), v(2));
  }
  return { f, FW, FH };
}

function contour(ctx, { f, FW, FH }, level) {
  const s = S / 2, o = S / 2;
  ctx.beginPath();
  for (let y = 0; y < FH - 1; y++) for (let x = 0; x < FW - 1; x++) {
    const i = y * FW + x, a = f[i] - level, b = f[i + 1] - level, c = f[i + FW + 1] - level, d = f[i + FW] - level;
    const k = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (d > 0) << 3; if (!k || k === 15) continue;
    const e = [];
    if ((a > 0) !== (b > 0)) e.push(x + a / (a - b), y);
    if ((b > 0) !== (c > 0)) e.push(x + 1, y + b / (b - c));
    if ((d > 0) !== (c > 0)) e.push(x + d / (d - c), y + 1);
    if ((a > 0) !== (d > 0)) e.push(x, y + a / (a - d));
    for (let q = 0; q < e.length; q += 4) { ctx.moveTo(e[q] * s + o, e[q + 1] * s + o); ctx.lineTo(e[q + 2] * s + o, e[q + 3] * s + o); }
  }
  ctx.stroke();
}

function tints(fine) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data, { f, FW, FH } = fine;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const u = clamp((px - S / 2) / S * 2, 0, FW - 1.01), v = clamp((py - S / 2) / S * 2, 0, FH - 1.01), a = u | 0, b = v | 0, s = u - a, t = v - b, i = b * FW + a;
    const z = (f[i] * (1 - s) + f[i + 1] * s) * (1 - t) + (f[i + FW] * (1 - s) + f[i + FW + 1] * s) * t;
    let r, g, l;
    if (z > 0) { const k = clamp(z / 700, 0, 1); r = 245 - 14 * k; g = 224 - 28 * k; l = 163 - 26 * k; }
    else if (z > -TIDE) { r = 176; g = 200; l = 150; }
    else if (z > -5 - TIDE) { r = 153; g = 208; l = 229; }
    else if (z > -20 - TIDE) { r = 206; g = 232; l = 242; }
    else { r = 250; g = 252; l = 251; }
    const o = (py * W + px) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = l; D[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}

const chaikin = p => { for (let r = 0; r < 2; r++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; o.push([a * .75 + c * .25, b * .75 + d * .25], [a * .25 + c * .75, b * .25 + d * .75]); } o.push(p[p.length - 1]); p = o; } return p; };
const relax = p => { for (let r = 0; r < 3; r++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q); return p; };
const cellLine = pts => chaikin(relax(pts.map(i => P(at(i)))));
/* Smooth a set of branching lines, main stems first, keeping every junction joined. */
function network(lines) {
  const pos = new Map();
  return lines.map(pts => {
    const n = pts.length - 1, raw = pts.map(i => P(at(i)));
    for (const e of [0, n]) if (pos.has(pts[e])) raw[e] = pos.get(pts[e]);
    const p = relax(raw); pts.forEach((c, i) => { if (!pos.has(c)) pos.set(c, p[i]); });
    return chaikin(p);
  });
}
const stroke = (ctx, p) => { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); };

/* Labels claim space in order of importance; whatever does not fit is left off. */
class Claims {
  constructor() { this.r = []; }
  free(x, y, w, h) { return x > 6 && y > 6 && x + w < W - 6 && y + h < H - 6 && !this.r.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]); }
  take(x, y, w, h) { this.r.push([x, y, w, h]); }
}

function drawChart(cv, isl, k, dpr) {   // k enlarges type on small screens
  cv.width = (W + 2 * M) * dpr; cv.height = (H + 2 * M) * dpr;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  ctx.fillStyle = '#fbfcfa'; ctx.fillRect(0, 0, W + 2 * M, H + 2 * M);
  ctx.translate(M, M); ctx.lineJoin = ctx.lineCap = 'round';
  const fine = refine(isl.h), { h } = isl;
  ctx.drawImage(tints(fine), 0, 0);

  ctx.strokeStyle = 'rgba(44,109,146,.55)'; ctx.lineWidth = .8;
  for (const d of [5, 20, 50]) contour(ctx, fine, -d - TIDE);
  ctx.strokeStyle = 'rgba(80,110,70,.6)'; ctx.lineWidth = .6; contour(ctx, fine, -TIDE);
  const step = isl.top > 420 ? 50 : isl.top > 200 ? 25 : 10; isl.step = step;
  ctx.strokeStyle = BROWN;
  for (let z = step, n = 1; z < isl.top; z += step, n++) { ctx.globalAlpha = n % 5 ? .5 : .85; ctx.lineWidth = n % 5 ? .7 : 1.25; contour(ctx, fine, z); }
  ctx.globalAlpha = 1;

  // fresh water
  ctx.strokeStyle = BLUE;
  const streams = network(isl.rivers.map(r => r.pts)), ways = network(isl.roads.map(r => r.pts));
  for (const [n, r] of isl.rivers.entries()) {
    const p = streams[n];
    for (let i = 1; i < p.length; i++) {
      ctx.lineWidth = clamp(.35 + Math.sqrt(r.acc[Math.min(r.acc.length - 1, Math.floor(i / p.length * r.acc.length))]) * .045, .8, 3.4);
      ctx.beginPath(); ctx.moveTo(...p[i - 1]); ctx.lineTo(...p[i]); ctx.stroke();
    }
  }
  for (const l of isl.lakes) {
    const m = new Float32Array(N).fill(-1); for (const i of l.cells) m[i] = 1;
    const F = refine(m), o = document.createElement('canvas'); o.width = F.FW; o.height = F.FH;
    const q = o.getContext('2d'), im = q.createImageData(F.FW, F.FH);
    F.f.forEach((v, i) => { if (v > 0) im.data.set([153, 208, 229, 255], i * 4); }); q.putImageData(im, 0, 0);
    ctx.drawImage(o, S / 4, S / 4, W, H); ctx.lineWidth = 1.2; contour(ctx, F, 0);
  }

  // paths
  for (const [n, r] of isl.roads.entries()) {
    ctx.strokeStyle = INK; ctx.lineWidth = r.kind === 'road' ? 1.5 : 1.1; ctx.setLineDash(r.kind === 'road' ? [] : [5, 4.5]);
    stroke(ctx, ways[n]); ctx.setLineDash([]);
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5; contour(ctx, fine, 0);

  // symbols
  const claims = new Claims(), claimAt = (x, y, r) => claims.take(x - r, y - r, 2 * r, 2 * r);
  for (const v of isl.villages) for (const o of v.houses) {
    const [x, y] = P(o); ctx.save(); ctx.translate(x, y); ctx.rotate(o.a); ctx.fillStyle = INK; ctx.fillRect(-2.3, -1.7, 4.6, 3.4); ctx.restore(); claimAt(x, y, 3.5);
  }
  for (const p of isl.peaks) { const [x, y] = P(p); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x, y - 5.5 * k ** .5); ctx.lineTo(x + 5 * k ** .5, y + 3.5); ctx.lineTo(x - 5 * k ** .5, y + 3.5); ctx.fill(); claimAt(x, y, 6); }
  if (isl.light) {
    const [x, y] = P(isl.light); ctx.save(); ctx.translate(x, y); ctx.scale(k ** .5, k ** .5);
    ctx.fillStyle = MAGENTA; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(16, 3, 25, 17); ctx.quadraticCurveTo(12, 17, 0, 0); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.4 : 6.2, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); claims.take(x - 7, y - 7, 32, 26);
  }
  { const [x, y] = P(isl.anchor); ctx.save(); ctx.translate(x, y); ctx.scale(k ** .5, k ** .5); ctx.strokeStyle = MAGENTA; ctx.lineWidth = 1.7; ctx.beginPath();
    ctx.arc(0, -7, 2.3, 0, PI2); ctx.moveTo(0, -4.7); ctx.lineTo(0, 8); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.moveTo(-7, 3); ctx.quadraticCurveTo(-5, 8, 0, 8); ctx.quadraticCurveTo(5, 8, 7, 3); ctx.stroke(); ctx.restore(); claimAt(x, y, 11); }

  drawLabels(ctx, isl, k, claims);
  drawFurniture(ctx, isl, k, claims);
  drawSoundings(ctx, isl, k, claims);
  drawFrame(ctx, isl, k);
}
