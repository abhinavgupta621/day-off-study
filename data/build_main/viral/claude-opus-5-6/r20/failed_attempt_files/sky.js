/* sky.js: sunlight, shadow, lamps, and the walker's route. */
function shade(cv, isl, hour) {
  cv.width = GW; cv.height = GH;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(GW, GH), D = im.data, { h } = isl;
  const sun = sunAt(hour, isl.lat), day = smooth(-9, 6, sun.alt), direct = smooth(0, 7, sun.alt), low = 1 - smooth(2, 20, sun.alt);
  const night = [.37, .43, .65], ex = 1.7 / (2 * CELL);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, o = i * 4; let b = .97, s = 0;
    if (direct > 0) {
      if (h[i] > 0) {
        const e = -(Math.max(0, h[i + 1]) - Math.max(0, h[i - 1])) * ex, n = (Math.max(0, h[i + GW]) - Math.max(0, h[i - GW])) * ex;
        b = clamp(.94 + ((e * sun.e + n * sun.n + sun.up) / Math.hypot(e, n, 1) - sun.up) * .62 * direct, .45, 1);
      }
      s = smooth(-5, 7, blocked(isl, x, y, sun)) * direct;
    }
    const warm = low * (h[i] > 0 ? .8 : .22); // paper stays paper; the land takes the colour
    const c = [b * (1 - .38 * s), b * lerp(1, .9, warm) * (1 - .30 * s), b * lerp(1, .74, warm) * (1 - .13 * s)];
    for (let q = 0; q < 3; q++) D[o + q] = 255 * lerp(night[q], c[q], day);
    D[o + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
}

/* seconds -> brightness, following the characteristic printed on the chart */
function flash(L, t) {
  const p = t % L.T; let v = 0;
  for (let i = 0; i < L.n; i++) { const d = p - .3 - i * 1.7; if (d > 0 && d < .75) v = Math.max(v, Math.sin(d / .75 * Math.PI)); }
  return v;
}

function overlay(cv, isl, st) {
  const ctx = cv.getContext('2d'), z = cv.width / W; ctx.setTransform(z, 0, 0, z, 0, 0); ctx.clearRect(0, 0, W, H);
  const dark = 1 - smooth(-7, 3, sunAt(st.hour, isl.lat).alt);
  if (dark > .02) {
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a, rgb) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.25, `rgba(${rgb},${a * .35})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); };
    for (const v of isl.villages) for (const o of v.houses) {
      const on = st.hour > 12 ? st.hour < o.bed : st.hour > o.up; if (!on) continue;
      const [x, y] = P(o); glow(x, y, 13, .75 * dark, '255,178,84'); ctx.fillStyle = `rgba(255,226,160,${dark})`; ctx.fillRect(x - 1.7, y - 1.4, 3.4, 2.8);
    }
    if (isl.light) {
      const [x, y] = P(isl.light), f = st.still ? .55 : flash(isl.light, st.now / 1000);
      glow(x, y, 26, .5 * dark, '255,240,190'); if (f > 0) glow(x, y, 330, .85 * f * dark, '255,244,205');
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const pink = dark > .5 ? '#ff9ed2' : MAGENTA;
  if (st.route && !st.clean) {
    const p = cellLine(st.route); ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = dark > .5 ? 'rgba(20,25,50,.6)' : 'rgba(255,255,255,.75)'; ctx.lineWidth = 6.5 * st.k ** .5; stroke(ctx, p);
    ctx.strokeStyle = pink; ctx.lineWidth = 2.8 * st.k ** .5; stroke(ctx, p);
    ctx.fillStyle = pink; ctx.beginPath(); ctx.arc(...p[0], 5 * st.k ** .5, 0, PI2); ctx.fill();
  }
  if (st.mark && !st.clean) { const [x, y] = P(st.mark), r = 27 * st.k ** .5; ctx.strokeStyle = pink; ctx.lineWidth = 3 * st.k ** .5; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.stroke(); }
}
