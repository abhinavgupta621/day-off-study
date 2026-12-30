/* labels.js: names, title, rose, soundings, frame. */
const halo = (ctx, i, isl) => ctx.strokeStyle = isl.h[i] > 0 ? 'rgba(244,223,165,.85)' : 'rgba(236,246,249,.8)';

function put(ctx, isl, claims, o, lines, { size, color, font, gap = 8, water = false, force = false }) {
  // lines: [text, scale, style]; try places round the point, water names prefer water
  const [x, y] = P(o); let w = 0, hh = 0;
  const L = lines.map(([t, s = 1, st = '']) => { const f = `${st} ${size * s}px ${font}`; ctx.font = f; const m = ctx.measureText(t).width; w = Math.max(w, m); hh += size * s * 1.14; return { t, f, s, m }; });
  let best = null, bs = 1e9;
  for (let r = gap; r <= gap + size * 2.6; r += size * .65) for (let q = 0; q < 16; q++) {
    const a = q * Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
    const X = x + cx * r + (cx > .3 ? 0 : cx < -.3 ? -w : -w / 2), Y = y + cy * r + (cy > .3 ? 0 : cy < -.3 ? -hh : -hh / 2);
    if (!claims.free(X - 2, Y - 1, w + 4, hh + 2)) continue;
    let wrong = 0, n = 0, edge = 0, last = null;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 2; j++) {
      const c = clamp(Math.floor((Y + hh * j / 2) / S), 0, GH - 1) * GW + clamp(Math.floor((X + w * i / 8) / S), 0, GW - 1), land = isl.h[c] > 0;
      if (land === water) wrong++; if (last !== null && land !== last) edge++; last = land; n++;
    }
    const sc = (water !== null ? wrong / n * 3 : 0) + edge * .25 + (r - gap) / size * .45 + (cx > .9 ? 0 : .12);
    if (sc < bs) { bs = sc; best = [X, Y]; }
  }
  if (!best) return false;
  claims.take(best[0] - 2, best[1] - 1, w + 4, hh + 2);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; let yy = best[1];
  const right = best[0] + w / 2 < x - w / 3;
  for (const l of L) {
    yy += size * l.s * 1.14; ctx.font = l.f; const X = best[0] + (right ? w - l.m : 0), Y = yy - size * l.s * .24;
    const c = clamp(Math.floor((Y - 4) / S), 0, GH - 1) * GW + clamp(Math.floor((X + l.m / 2) / S), 0, GW - 1);
    halo(ctx, c, isl); ctx.lineWidth = size * .24; ctx.strokeText(l.t, X, Y); ctx.fillStyle = color; ctx.fillText(l.t, X, Y);
  }
  return true;
}

function drawLabels(ctx, isl, k, claims) {
  const T = (o, lines, opt) => put(ctx, isl, claims, o, lines, { font: SANS, ...opt });
  const sea = P(isl.harbour.coast), hb = isl.harbour;
  T(hb, [[hb.name, 1, '600']], { size: 19 * k, color: INK, gap: 26, water: null });
  if (isl.peaks[0]) T(isl.peaks[0], [[isl.peaks[0].name, 1, '600'], [Math.round(isl.peaks[0].m) + '', .85]], { size: 15.5 * k, color: INK });
  isl.villages.slice(1).forEach(v => T(v, [[v.name]], { size: 15.5 * k, color: INK, gap: 19, water: null }));
  if (isl.light) T(isl.light, [[isl.light.name], [isl.light.code, .82]], { size: 14 * k, color: MAGENTA, water: true, gap: 11 });
  isl.islets.filter(i => i.name).forEach(i => T(i, [[i.name], [Math.round(i.m) + '', .85]], { size: 13 * k, color: INK, water: null, gap: 5 + Math.sqrt(i.area * 1e6 / 3.14) / CELL * S * .8 }));
  isl.bays.forEach(b => T(b, [[b.name, 1, 'italic']], { size: 14 * k, color: '#1d5474', water: true, gap: 1 }));
  isl.heads.filter(p => p !== isl.light).forEach(p => T(p, [[p.name]], { size: 13 * k, color: INK, water: true }));
  isl.peaks.slice(1).forEach(p => T(p, [[p.name], [Math.round(p.m) + '', .85]], { size: 13 * k, color: INK }));
  if (isl.lakes[0]) { const l = isl.lakes[0]; T(l, [[l.name, 1, 'italic']], { size: 13 * k, color: '#1d5474', gap: 5 + Math.sqrt(l.area * 1e6 / 3.14) / CELL * S }); }

  // the longest river carries its name along its course
  const r = isl.rivers[0];
  if (r && r.name) {
    const p = r.pts.map(i => P(at(i))), size = 13 * k; ctx.font = `italic ${size}px ${SANS}`; const w = ctx.measureText(r.name).width;
    let best = null, bs = 1e9; const span = Math.max(4, Math.round(w / S / 1.1));
    for (let a = 2; a + span < p.length; a += 2) {
      const A = p[a], B = p[a + span], dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy); if (len < w * .8) continue;
      let bend = 0; for (let q = a; q < a + span; q++) bend = Math.max(bend, Math.abs((p[q][0] - A[0]) * dy - (p[q][1] - A[1]) * dx) / len);
      for (const side of [1, -1]) {
        const off = side * (bend + size * .75), cx = (A[0] + B[0]) / 2 + dy / len * off, cy = (A[1] + B[1]) / 2 - dx / len * off;
        const bw = Math.abs(dx / len) * w + size, bh = Math.abs(dy / len) * w + size, sc = bend + Math.abs(dy / len) * 14;
        if (sc < bs && claims.free(cx - bw / 2, cy - bh / 2, bw, bh)) { bs = sc; best = [cx, cy, Math.atan2(dy, dx), bw, bh]; }
      }
    }
    if (best) {
      let [x, y, a, bw, bh] = best; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      halo(ctx, r.pts[5], isl); ctx.lineWidth = size * .24; ctx.strokeText(r.name, 0, 0); ctx.fillStyle = '#1d5474'; ctx.fillText(r.name, 0, 0); ctx.restore();
      claims.take(x - bw / 2, y - bh / 2, bw, bh);
    }
  }
}

/* Find the emptiest water for a box: returns top-left, or null. */
function berth(isl, claims, w, h, corner) {
  let best = null, bs = 1e9;
  for (let y = 22; y + h < H - 20; y += 20) for (let x = 24; x + w < W - 22; x += 20) {
    if (!claims.free(x, y, w, h)) continue;
    let hit = 0;
    for (let j = 0; j <= 8 && !hit; j++) for (let i = 0; i <= 10; i++) if (isl.h[clamp(((y + h * j / 8) / S) | 0, 0, GH - 1) * GW + clamp(((x + w * i / 10) / S) | 0, 0, GW - 1)] > -2) { hit = 1; break; }
    if (hit) continue;
    const ex = Math.min(x, W - x - w), ey = Math.min(y, H - y - h), sc = corner ? ex + ey : ex * .6 + ey * .6;
    if (sc < bs) { bs = sc; best = [x, y]; }
  }
  return best;
}

function drawFurniture(ctx, isl, k, claims) {
  // title and scale bar
  let size = 50 * Math.min(k, 1.5); ctx.font = `${size}px ${SERIF}`;
  let tw = ctx.measureText(isl.name).width; if (tw > 420) { size *= 420 / tw; tw = 420; }
  const sm = 12.5 * k, km = W / 13, note = [`Soundings in metres, heights in metres`, `Contours every ${isl.step} m`];
  ctx.font = `${sm}px ${SANS}`; const w = Math.max(tw, ctx.measureText(note[0]).width, km * 2 + 40), h = size * 1.1 + sm * 2.8 + sm * 2.6;
  const b = berth(isl, claims, w, h, true);
  if (b) {
    const [x, y] = b; claims.take(x - 14, y - 10, w + 28, h + 20); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = INK; ctx.font = `${size}px ${SERIF}`; ctx.fillText(isl.name, x, y + size * .8);
    ctx.font = `${sm}px ${SANS}`; note.forEach((t, i) => ctx.fillText(t, x, y + size * 1.1 + sm * (1 + i * 1.3)));
    const by = y + size * 1.1 + sm * 3.4; ctx.strokeStyle = INK; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { ctx.strokeRect(x + i * km / 2, by, km / 2, 5); if (i % 2 === 0) ctx.fillRect(x + i * km / 2, by, km / 2, 5); }
    [0, 1, 2].forEach(i => ctx.fillText(i === 2 ? '2 km' : i + '', x + i * km - (i ? 4 : 0), by + 6 + sm * 1.1));
  }
  // compass rose, true and magnetic
  const R = 74 * Math.min(1.4, k ** .5), c = berth(isl, claims, R * 2 + 24, R * 2 + 24, false); if (!c) return;
  const x = c[0] + R + 12, y = c[1] + R + 12, va = -Math.round(isl.lon / 3); claims.take(c[0], c[1], 2 * R + 24, 2 * R + 24);
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ctx.fillStyle = MAGENTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ring = (r, rot, deg) => {
    ctx.save(); ctx.rotate(rot); ctx.lineWidth = .8; ctx.beginPath(); ctx.arc(0, 0, r, 0, PI2); ctx.stroke();
    for (let a = 0; a < 360; a += deg) { const l = a % 90 === 0 ? 11 : a % 30 === 0 ? 8 : a % 10 === 0 ? 5 : 2.5; ctx.save(); ctx.rotate(a * Math.PI / 180); ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r + l); ctx.stroke(); ctx.restore(); }
    ctx.restore();
  };
  ring(R, 0, 5); ring(R * .64, va * Math.PI / 180, 10);
  ctx.save(); ctx.lineWidth = 1; ctx.rotate(va * Math.PI / 180); ctx.beginPath(); ctx.moveTo(0, -R * .5); ctx.lineTo(0, R * .4); ctx.moveTo(-4, -R * .38); ctx.lineTo(0, -R * .52); ctx.lineTo(4, -R * .38); ctx.stroke(); ctx.restore();
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.6 : 6.5, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, -R - 9 + Math.sin(a) * r); } ctx.fill();
  ctx.font = `${10 * Math.min(1.5, k)}px ${SANS}`; for (const a of [90, 180, 270]) ctx.fillText(a, Math.sin(a * Math.PI / 180) * (R - 20), -Math.cos(a * Math.PI / 180) * (R - 18));
  ctx.restore();
}

function drawSoundings(ctx, isl, k, claims) {
  const rng = makeRng(isl.name + '/lead'), g = 47 * k ** .8, size = 11.5 * k ** .9; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = '#34505e';
  for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
    const X = x + (rng() - .5) * g * .75, Y = y + (rng() - .5) * g * .75, i = clamp((Y / S) | 0, 0, GH - 1) * GW + clamp((X / S) | 0, 0, GW - 1), d = -isl.h[i] - TIDE;
    if (d < .2) continue;
    const t = d < 10 ? Math.floor(d) + '' : Math.round(d) + '', sub = d < 10 ? Math.floor(d % 1 * 10) + '' : '';
    ctx.font = `${size}px ${SANS}`; const w = ctx.measureText(t).width; if (!claims.free(X - w / 2 - 3, Y - size, w + (sub ? 8 : 6), size * 1.4)) continue;
    let dry = false; for (const [a, b] of N8) if (isl.h[clamp(i + a * 2 + b * 2 * GW, 0, N - 1)] > 0) dry = true; if (dry) continue;
    ctx.fillText(t, X - w / 2, Y); if (sub) { ctx.font = `${size * .72}px ${SANS}`; ctx.fillText(sub, X + w / 2 + .5, Y + size * .22); }
  }
}

const dm = (v, p, n) => { const d = Math.floor(Math.abs(v)), m = (Math.abs(v) - d) * 60; return `${d}°${m.toFixed(p).padStart(p ? 3 + p : 2, '0')}′${v < 0 ? n[1] : n[0]}`; };

function drawFrame(ctx, isl, k) {
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(0, 0, W, H); ctx.lineWidth = .8; ctx.strokeRect(-8, -8, W + 16, H + 16); ctx.lineWidth = 2; ctx.strokeRect(-M + 3, -M + 3, W + 2 * M - 6, H + 2 * M - 6);
  const px = S / CELL, latM = 1852 * px, lonM = latM * Math.cos(isl.lat * Math.PI / 180), size = 12 * Math.min(1.5, k); ctx.font = `${size}px ${SANS}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const top = isl.lat * 60 + H / 2 / latM, left = -isl.lon * 60 - W / 2 / lonM;
  for (let q = Math.floor((top - H / latM) * 5); q <= top * 5; q++) { // fifths of a minute
    const a = clamp((top - (q + 1) / 5) * latM, 0, H), b = clamp((top - q / 5) * latM, 0, H); if (b <= a) continue;
    if (q % 2) { ctx.fillRect(-8, a, 8, b - a); ctx.fillRect(W, a, 8, b - a); }
    if (q % 5 === 0 && b > 40 && b < H - 40) for (const x of [-19, W + 19]) { ctx.save(); ctx.translate(x, b); ctx.rotate(-Math.PI / 2); ctx.fillText(dm(q / 300, 0, 'NS'), 0, 0); ctx.restore(); }
  }
  for (let q = Math.floor(left * 5); q <= (left + W / lonM) * 5; q++) {
    const a = clamp((q / 5 - left) * lonM, 0, W), b = clamp(((q + 1) / 5 - left) * lonM, 0, W); if (b <= a) continue;
    if (q % 2) { ctx.fillRect(a, -8, b - a, 8); ctx.fillRect(a, H, b - a, 8); }
    if (q % 5 === 0 && a > 40 && a < W - 40) for (const y of [-19, H + 20]) ctx.fillText(dm(q / 300, 0, 'EW'), a, y);
  }
}
