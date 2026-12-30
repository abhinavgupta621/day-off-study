// Pulse-coupled oscillators: each firefly has a phase 0..1 and flashes at 1.
// Seeing a neighbour flash pushes a charged-up firefly closer to its own flash.
(function (root) {
  const STEP = 1 / 60;
  function seeded(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createMeadow({ count = 240, seed = 7, aspect = 1.6 } = {}) {
    const rnd = seeded(seed);
    const m = { aspect, time: 0, nudge: 0.035, sight: 0.22, flies: [] };
    for (let i = 0; i < count; i++) {
      m.flies.push({
        x: rnd() * aspect, y: rnd(),
        heading: rnd() * Math.PI * 2,
        phase: rnd(),
        period: 1.45 + rnd() * 0.1,   // no two clocks quite agree
        glow: 0, fired: false,
        depth: 0.45 + rnd() * 0.55,
      });
    }

    m.step = function () {
      m.time += STEP;
      const flashing = [];
      for (const f of m.flies) {
        f.heading += (rnd() - 0.5) * 0.35;
        f.x += Math.cos(f.heading) * 0.018 * STEP * f.depth * 2;
        f.y += Math.sin(f.heading) * 0.012 * STEP * f.depth * 2;
        if (f.x < 0 || f.x > m.aspect) { f.heading = Math.PI - f.heading; f.x = Math.max(0, Math.min(m.aspect, f.x)); }
        if (f.y < 0 || f.y > 1) { f.heading = -f.heading; f.y = Math.max(0, Math.min(1, f.y)); }
        f.glow *= 0.88;
        f.phase += STEP / f.period;
        f.fired = f.phase >= 1;
        if (f.fired) { f.phase = 0; f.glow = 1; flashing.push(f); }
      }
      // Those pushed over the edge flash on the next step, so light ripples outward.
      // Scale eyesight with crowding, so wide and narrow meadows behave alike.
      const s2 = m.sight * m.sight * (m.aspect / 1.6) * (240 / m.flies.length);
      for (const a of flashing) {
        for (const b of m.flies) {
          if (b.fired || b.phase < 0.3) continue;   // just flashed: eyes "shut"
          const dx = a.x - b.x, dy = a.y - b.y;
          if (dx * dx + dy * dy < s2) b.phase = Math.min(1, b.phase * (1 + m.nudge));
        }
      }
      return flashing.length;
    };

    // Kuramoto order parameter: 0 = chaos, 1 = perfect unison.
    m.unison = function () {
      let x = 0, y = 0;
      for (const f of m.flies) {
        x += Math.cos(f.phase * 2 * Math.PI);
        y += Math.sin(f.phase * 2 * Math.PI);
      }
      return Math.hypot(x, y) / m.flies.length;
    };

    m.startle = function (x, y, r = 0.3) {
      for (const f of m.flies) {
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < r) {
          f.phase = rnd();
          f.heading = Math.atan2(f.y - y, f.x - x);
          f.x += Math.cos(f.heading) * (r - d) * 0.25;
          f.y += Math.sin(f.heading) * (r - d) * 0.25;
          f.x = Math.max(0, Math.min(m.aspect, f.x));
          f.y = Math.max(0, Math.min(1, f.y));
        }
      }
    };
    return m;
  }
  root.createMeadow = createMeadow;
  root.STEP = STEP;
})(typeof window !== 'undefined' ? window : globalThis);
