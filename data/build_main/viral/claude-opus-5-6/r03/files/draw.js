// Everything that puts ink on the chart. Coordinates are in cells; k is pixels per cell.
const TW = 1440, TH = 960, UP = TW / W;
const FONT = '"Gill Sans","Gill Sans MT","Gill Sans Nova","Avenir Next",Calibri,"Trebuchet MS",sans-serif';
const INK = '#1c2b38', MAG = '#a81f68';

// Bilinear enlargement of the height field, plus relief shading; done once per chart
function enlarge(w) {
  const hi = new Float32Array(TW * TH), lk = new Float32Array(TW * TH), sh = new Float32Array(TW * TH), slope = new Float32Array(N);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, gx = (w.h[i + 1] - w.h[i - 1]) / 2, gy = (w.h[i + W] - w.h[i - W]) / 2;
    slope[i] = clamp((gx + gy) * .022, -.2, .2);
  }
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const fx = Math.min(x / UP, W - 1.001), fy = Math.min(y / UP, H - 1.001), a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, i = b * W + a, o = y * TW + x;
    const mix = f => (f[i] * (1 - u) + f[i + 1] * u) * (1 - v) + (f[i + W] * (1 - u) + f[i + W + 1] * u) * v;
    hi[o] = mix(w.h); lk[o] = mix(w.lake); sh[o] = 1 + mix(slope);
  }
  return { hi, lk, sh };
}

function tint(ctx, big, tide) {
  const img = ctx.createImageData(TW, TH), d = img.data, { hi, lk, sh } = big;
  for (let i = 0, p = 0; i < hi.length; i++, p += 4) {
    const h = hi[i]; let r, g, b;
    if (lk[i] > .3) { r = 150; g = 199; b = 208; }
    else if (h > HW) { const t = Math.min(1, h / 190), s = sh[i]; r = (238 - 22 * t) * s; g = (219 - 38 * t) * s; b = (166 - 38 * t) * s; }
    else if (h > tide) { r = 176; g = 192; b = 136; }
    else { const w = tide - h;
      if (w < KEEL) { r = 122; g = 181; b = 197; } else if (w < 6) { r = 163; g = 208; b = 217; }
      else if (w < 12) { r = 195; g = 224; b = 228; } else if (w < 22) { r = 217; g = 234; b = 233; } else { r = 234; g = 242; b = 238; } }
    d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

// Marching squares
function contour(f, level) {
  const path = new Path2D();
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, a = f[i] - level, b = f[i + 1] - level, c = f[i + W + 1] - level, d = f[i + W] - level;
    const s = (a > 0) + (b > 0) + (c > 0) + (d > 0); if (s === 0 || s === 4) continue;
    const pts = [];
    if (a > 0 !== b > 0) pts.push([x + a / (a - b), y]);
    if (b > 0 !== c > 0) pts.push([x + 1, y + b / (b - c)]);
    if (c > 0 !== d > 0) pts.push([x + d / (d - c), y + 1]);
    if (d > 0 !== a > 0) pts.push([x, y + a / (a - d)]);
    for (let q = 0; q + 1 < pts.length; q += 2) { path.moveTo(...pts[q]); path.lineTo(...pts[q + 1]); }
  }
  return path;
}
function curve(cells) {
  const p = new Path2D(), n = cells.length; p.moveTo(X(cells[0]), Y(cells[0]));
  for (let i = 3; i < n - 1; i += 3) { const j = Math.min(n - 1, i + 3); p.quadraticCurveTo(X(cells[i]), Y(cells[i]), (X(cells[i]) + X(cells[j])) / 2, (Y(cells[i]) + Y(cells[j])) / 2); }
  p.lineTo(X(cells[n - 1]), Y(cells[n - 1]));
  return p;
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill();
}

function rose(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ctx.fillStyle = MAG; ctx.lineWidth = .8;
  for (const q of [1, .8]) { ctx.beginPath(); ctx.arc(0, 0, r * q, 0, 7); ctx.stroke(); }
  ctx.font = `${Math.max(9, r * .13)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let a = 0; a < 360; a += 5) {
    ctx.save(); ctx.rotate(a * Math.PI / 180); ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r * (a % 10 ? .96 : a % 30 ? .92 : .88)); ctx.stroke();
    if (a % 30 === 0) ctx.fillText(String(a).padStart(3, '0'), 0, -r * 1.12);
    ctx.restore();
  }
  for (let i = 0; i < 8; i++) {
    const long = i % 2 ? r * .42 : r * .76;
    ctx.save(); ctx.rotate(i * Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, -long); ctx.lineTo(r * .085, -r * .13); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -long); ctx.lineTo(-r * .085, -r * .13); ctx.lineTo(0, 0); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

function drawLines(ctx, w, k) {
  const PW = W * k, PH = H * k, rng = mulberry(w.no + 5), boxes = [];
  const surf = w.h.map((v, i) => v + w.lake[i]);
  const ink = (path, colour, px) => { ctx.save(); ctx.scale(k, k); ctx.strokeStyle = colour; ctx.lineWidth = px / k; ctx.stroke(path); ctx.restore(); };
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const l of [-5, -10, -20, -30, -45]) ink(contour(w.h, l), 'rgba(52,104,128,.5)', .7);
  ink(contour(w.h, 0), 'rgba(28,43,56,.45)', .7);
  for (let l = 20; l < 420; l += 20) ink(contour(surf, l), l % 100 ? 'rgba(125,88,42,.45)' : 'rgba(125,88,42,.85)', l % 100 ? .7 : 1.1);
  for (const r of w.rivers) ink(curve(r.cells), '#3f86a0', clamp(Math.sqrt(r.flow) / 26, .9, 2.6));
  for (const c of w.lakes) { const m = new Float32Array(N); for (const i of c) m[i] = w.lake[i]; ink(contour(m, .3), '#3f86a0', .9); }
  ctx.setLineDash([5 / k, 3.5 / k]); for (const r of w.roads) ink(curve(r), 'rgba(90,48,30,.9)', 1.1); ctx.setLineDash([]);
  ink(contour(surf, HW + .05), INK, 1.5);

  // Houses
  ctx.fillStyle = INK;
  for (const t of w.towns) for (let n = 0, tries = 0; n < 13 && tries < 200; tries++) {
    const a = rng() * 6.28, r = rng() * 5, x = X(t.i) + Math.cos(a) * r, y = Y(t.i) + Math.sin(a) * r, i = Math.round(y) * W + Math.round(x);
    if (w.sea[i] || w.lake[i] || w.h[i] < HW + .3) continue;
    ctx.save(); ctx.translate(x * k, y * k); ctx.rotate(a); ctx.fillRect(-2.2, -1.5, 4.4, 3); ctx.restore(); n++;
  }

  // --- lettering, most important first
  const hits = b => b[0] < 12 || b[1] < 12 || b[2] > PW - 12 || b[3] > PH - 12 || boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  // Tries spots around a point; prefers those lying wholly on water or on land
  function label(text, x, y, { size = 13, italic = false, weight = 400, colour = INK, off = 9, wants = null, centre = false, space = 0, sub = null }) {
    ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`; ctx.letterSpacing = space + 'px';
    const tw = Math.max(ctx.measureText(text).width, sub ? ctx.measureText(sub).width : 0), th = size * (sub ? 2.1 : 1.1), spots = [];
    if (centre) for (const dy of [0, -14, 14, -28, 28, -44, 44]) for (const dx of [0, -24, 24, -52, 52]) spots.push([x - tw / 2 + dx, y - th / 2 + dy]);
    else for (const m of [1, 1.8, 3]) { const o = off * m; spots.push([x + o, y - th / 2], [x - o - tw, y - th / 2], [x - tw / 2, y - o - th], [x - tw / 2, y + o], [x + o, y - o - th / 2], [x + o, y + o - th / 2], [x - o - tw, y - o - th / 2], [x - o - tw, y + o - th / 2]); }
    let best = null, low = 1e9;
    spots.forEach(([a, b], n) => {
      const box = [a - 2, b - 1, a + tw + 2, b + th + 1]; if (hits(box)) return;
      let wrong = 0, all = 0;
      if (wants) for (let q = 0; q <= 1; q += .1) for (const e of [.1, .9]) { all++; const i = clamp(Math.round((b + th * e) / k), 0, H - 1) * W + clamp(Math.round((a + tw * q) / k), 0, W - 1); if ((wants === 'sea') !== !!w.sea[i]) wrong++; }
      const cost = (all ? wrong / all * 40 : 0) + n; if (cost < low) { low = cost; best = box; }
    });
    if (!best) { ctx.letterSpacing = '0px'; return false; }
    boxes.push(best); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(240,240,222,.8)';
    ctx.strokeText(text, best[0] + 2, best[1] + 1); ctx.fillStyle = colour; ctx.fillText(text, best[0] + 2, best[1] + 1);
    ctx.letterSpacing = '0px';
    if (sub) { ctx.font = `${size - 1.5}px ${FONT}`; ctx.strokeText(sub, best[0] + 2, best[1] + 1 + size * 1.1); ctx.fillText(sub, best[0] + 2, best[1] + 1 + size * 1.1); }
    return true;
  }
  const block = (x, y, r) => boxes.push([x - r, y - r, x + r, y + r]);

  // Compass rose goes in the emptiest water
  let spot = null, low = 1e9; const R = 21;
  for (let y = R + 10; y < H - R - 9; y += 6) for (let x = R + 10; x < W - R - 9; x += 6) {
    let s = 0; for (let a = 0; a < 6.28; a += .5) for (const r of [R * 1.2, R * .6]) { const i = clamp(Math.round(y + Math.sin(a) * r), 0, H - 1) * W + clamp(Math.round(x + Math.cos(a) * r), 0, W - 1); s += w.sea[i] ? Math.max(0, w.h[i] + 12) : 60; }
    if (s < low) { low = s; spot = [x, y]; }
  }
  rose(ctx, spot[0] * k, spot[1] * k, R * k); block(spot[0] * k, spot[1] * k, R * k * 1.2);

  // Scale bar in the first clear corner
  const bar = NM * k;
  for (const [x, y] of [[24, PH - 34], [PW - bar - 34, PH - 34], [24, 38], [PW - bar - 34, 38]]) {
    const b = [x - 6, y - 18, x + bar + 14, y + 12]; if (hits(b)) continue; boxes.push(b);
    ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(x, y, bar, 5);
    for (const q of [0, 2]) ctx.fillRect(x + bar * q / 4, y, bar / 4, 5);
    ctx.font = `12px ${FONT}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText('0', x, y - 4); ctx.textAlign = 'right'; ctx.fillText('1 nautical mile', x + bar, y - 4); break;
  }

  const L = w.light, lx = X(L.i) * k, ly = Y(L.i) * k;
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(.6); ctx.fillStyle = MAG; ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(16, -8, 27, 0); ctx.quadraticCurveTo(16, 8, 4, 0); ctx.fill(); ctx.restore();
  ctx.fillStyle = INK; star(ctx, lx, ly, 6.5); block(lx, ly, 6); block(lx + 11, ly + 7, 7); block(lx + 19, ly + 13, 6);
  for (const t of w.towns) block(X(t.i) * k, Y(t.i) * k, 9);
  for (const p of w.peaks) block(X(p.i) * k, Y(p.i) * k, 4);
  for (const t of w.towns) label(t.name, X(t.i) * k, Y(t.i) * k, { size: 16, weight: 600, off: 12, wants: 'land' });
  label(L.name, lx, ly, { off: 12, wants: 'sea', sub: `Fl${L.flashes > 1 ? `(${L.flashes})` : ''} ${L.period}s ${L.elev}m ${L.miles}M` });
  let cx = 0, cy = 0; for (const i of w.islands[0]) { cx += X(i); cy += Y(i); } cx /= w.islands[0].length; cy /= w.islands[0].length;
  label(w.name.toUpperCase(), cx * k, cy * k, { size: 21, space: 7, centre: true, wants: 'land', colour: 'rgba(28,43,56,.85)' });
  for (const p of w.peaks) { const x = X(p.i) * k, y = Y(p.i) * k; ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3.6, y + 2.6); ctx.lineTo(x - 3.6, y + 2.6); ctx.fill(); label(`${p.name} ${Math.round(w.h[p.i])}`, x, y, { size: 13, off: 7 }); }
  for (const o of w.islets) label(o.name, o.x * k, o.y * k, { size: 14, off: 14, centre: true });
  for (const b of w.bays) label(b.name, X(b.i) * k, Y(b.i) * k, { size: 14, italic: true, centre: true, wants: 'sea', colour: '#1d5570' });
  for (const c of w.capes) label(c.name, X(c.i) * k, Y(c.i) * k, { off: 7, wants: 'sea' });
  if (w.rivers[0]) { const c = w.rivers[0].cells, m = c[c.length >> 1]; label(w.riverName, X(m) * k, Y(m) * k, { size: 12.5, italic: true, off: 7, colour: '#1d5570', wants: 'land' }); }
  if (w.lakes[0]) { const c = w.lakes[0], m = c[c.length >> 1]; label(w.lakeName, X(m) * k, Y(m) * k, { size: 12.5, italic: true, off: 8, colour: '#1d5570' }); }

  // Soundings: metres, with a small decimal; underlined where the bottom dries
  for (let y = 9; y < H - 6; y += 12) for (let x = 9; x < W - 6; x += 13) {
    const a = Math.round(x + (rng() - .5) * 8), b = Math.round(y + (rng() - .5) * 7), i = b * W + a, v = -w.h[i];
    if (!w.sea[i] || v < -4.6) continue;
    const m = Math.abs(v), whole = m >= 15 ? Math.round(m) : Math.floor(m), dec = m >= 15 ? '' : String(Math.floor(m * 10) % 10);
    ctx.font = `10.5px ${FONT}`; const tw = ctx.measureText(whole).width, px = a * k - tw / 2, py = b * k, box = [px - 3, py - 7, px + tw + 8, py + 8];
    if (hits(box)) continue; boxes.push(box);
    ctx.fillStyle = 'rgba(28,43,56,.82)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(whole, px, py);
    if (dec) { ctx.font = `8px ${FONT}`; ctx.fillText(dec, px + tw + .5, py + 3.5); }
    if (v < 0) ctx.fillRect(px, py + 6, tw, .9);
  }

  // Border, half a mile to each block
  ctx.fillStyle = 'rgba(240,244,238,.95)'; for (const r of [[0, 0, PW, 7], [0, PH - 7, PW, 7], [0, 0, 7, PH], [PW - 7, 0, 7, PH]]) ctx.fillRect(...r);
  ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = 1; const s = NM / 10 * k * 5;
  for (let x = 0, n = 0; x < PW; x += s, n++) if (n % 2) { ctx.fillRect(x, 2, Math.min(s, PW - x), 3); ctx.fillRect(x, PH - 5, Math.min(s, PW - x), 3); }
  for (let y = 0, n = 0; y < PH; y += s, n++) if (n % 2) { ctx.fillRect(2, y, 3, Math.min(s, PH - y)); ctx.fillRect(PW - 5, y, 3, Math.min(s, PH - y)); }
  ctx.strokeRect(7, 7, PW - 14, PH - 14);
}
