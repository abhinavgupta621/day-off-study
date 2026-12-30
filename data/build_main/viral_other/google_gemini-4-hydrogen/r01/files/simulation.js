// Helper color utilities
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(c1, c2, t) {
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${b})`;
}

function rgba(c, a) {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
}

const MOODS = {
  twilight: {
    skyTop: hexToRgb('#071018'),
    skyMid: hexToRgb('#102433'),
    skyLow: hexToRgb('#1d3e4a'),
    mist: hexToRgb('#71a9b0'),
    hillFar: hexToRgb('#0d1e29'),
    hillNear: hexToRgb('#09161f'),
    celestial: hexToRgb('#eef7f5'),
    celestialGlow: hexToRgb('#8bd3cf'),
    waterTop: hexToRgb('#0b1a24'),
    waterBot: hexToRgb('#040a10'),
    bark: hexToRgb('#1b1a20'),
    barkLight: hexToRgb('#35353f'),
    moss: hexToRgb('#20493e'),
    lanternGlow: hexToRgb('#ffbe6b'),
    firefly: hexToRgb('#a6ffe0'),
    starAlpha: 0.85,
    rayAlpha: 0.04
  },
  dusk: {
    skyTop: hexToRgb('#151126'),
    skyMid: hexToRgb('#51283e'),
    skyLow: hexToRgb('#d77b61'),
    mist: hexToRgb('#f0a986'),
    hillFar: hexToRgb('#341d2e'),
    hillNear: hexToRgb('#1d1320'),
    celestial: hexToRgb('#ffd8a3'),
    celestialGlow: hexToRgb('#ff8b5c'),
    waterTop: hexToRgb('#241a2b'),
    waterBot: hexToRgb('#0c0a14'),
    bark: hexToRgb('#20151b'),
    barkLight: hexToRgb('#472c32'),
    moss: hexToRgb('#2d3e34'),
    lanternGlow: hexToRgb('#ffc168'),
    firefly: hexToRgb('#ffe294'),
    starAlpha: 0.3,
    rayAlpha: 0.1
  },
  dawn: {
    skyTop: hexToRgb('#1c3240'),
    skyMid: hexToRgb('#4e7780'),
    skyLow: hexToRgb('#d9c7b8'),
    mist: hexToRgb('#e8ece8'),
    hillFar: hexToRgb('#36555f'),
    hillNear: hexToRgb('#223a42'),
    celestial: hexToRgb('#fff2df'),
    celestialGlow: hexToRgb('#f7d2b5'),
    waterTop: hexToRgb('#25424c'),
    waterBot: hexToRgb('#102028'),
    bark: hexToRgb('#282423'),
    barkLight: hexToRgb('#4e4642'),
    moss: hexToRgb('#35614f'),
    lanternGlow: hexToRgb('#ffd28f'),
    firefly: hexToRgb('#d8ffe8'),
    starAlpha: 0.1,
    rayAlpha: 0.12
  },
  emerald: {
    skyTop: hexToRgb('#0f2822'),
    skyMid: hexToRgb('#275447'),
    skyLow: hexToRgb('#9cc4a2'),
    mist: hexToRgb('#cbe3c7'),
    hillFar: hexToRgb('#1c4036'),
    hillNear: hexToRgb('#112922'),
    celestial: hexToRgb('#f9fad7'),
    celestialGlow: hexToRgb('#b6e6a1'),
    waterTop: hexToRgb('#15332c'),
    waterBot: hexToRgb('#071613'),
    bark: hexToRgb('#231e19'),
    barkLight: hexToRgb('#4a3f34'),
    moss: hexToRgb('#3a734c'),
    lanternGlow: hexToRgb('#ffd782'),
    firefly: hexToRgb('#e5ff9c'),
    starAlpha: 0.0,
    rayAlpha: 0.16
  }
};

const SPECIES = {
  sakura: {
    leafColors: ['#f7b7cb', '#f29cb8', '#fbdce5', '#d97a9a'],
    petalColor: '#f8c3d4',
    maxDepth: 5,
    spread: 0.56,
    lean: 0.34,
    willowHang: false,
    clusterRadius: 20,
    leafCount: 11
  },
  maple: {
    leafColors: ['#c94532', '#e06b38', '#e69d45', '#962925'],
    petalColor: '#db5b39',
    maxDepth: 5,
    spread: 0.62,
    lean: 0.25,
    willowHang: false,
    clusterRadius: 19,
    leafCount: 10
  },
  willow: {
    leafColors: ['#5ca37e', '#7ec296', '#427d60', '#a6d9ad'],
    petalColor: '#88c99f',
    maxDepth: 4,
    spread: 0.65,
    lean: 0.3,
    willowHang: true,
    clusterRadius: 15,
    leafCount: 8
  },
  pine: {
    leafColors: ['#2a5c46', '#3b7a5a', '#1e4233', '#56946d'],
    petalColor: '#488565',
    maxDepth: 5,
    spread: 0.68,
    lean: 0.42,
    willowHang: false,
    clusterRadius: 22,
    leafCount: 14
  }
};

class GardenSimulation {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;

    // Offscreen reflection buffer
    this.reflCanvas = document.createElement('canvas');
    this.reflCtx = this.reflCanvas.getContext('2d');

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.waterY = 500;

    this.time = 0;
    this.moodName = 'twilight';
    this.targetMoodName = 'twilight';
    this.currentMood = this.cloneMood(MOODS.twilight);

    this.speciesName = 'sakura';
    this.seed = Math.floor(Math.random() * 100000);

    // Controls
    this.rainLevel = 0.42;
    this.windLevel = 0.32;
    this.ambientWind = 0;
    this.windGusts = []; // { x, y, vx, vy, radius, life }

    // Entities
    this.stars = [];
    this.branches = [];
    this.leafClusters = [];
    this.willowStrands = [];
    this.raindrops = [];
    this.ripples = [];
    this.fallingLeaves = [];
    this.fireflies = [];
    this.floatingLanterns = [];
    this.chimes = [];
    this.soundRings = [];
    this.lilyPads = [];

    // Shishi-odoshi bamboo rocker state
    this.bamboo = {
      x: 0,
      y: 0,
      fill: 0.35,
      angle: -0.22,
      angVel: 0,
      tipping: false,
      splashCooldown: 0
    };

    // Stone lantern flicker
    this.stoneLantern = { x: 0, y: 0 };

    this.resize(window.innerWidth, window.innerHeight);
    this.initScene();
  }

  cloneMood(m) {
    const out = {};
    for (const k in m) {
      out[k] = Array.isArray(m[k]) ? [...m[k]] : m[k];
    }
    return out;
  }

  setMood(name) {
    if (MOODS[name]) {
      this.targetMoodName = name;
    }
  }

  setSpecies(name) {
    if (SPECIES[name]) {
      this.speciesName = name;
      this.seed = Math.floor(Math.random() * 100000);
      this.buildTree();
      this.reattachChimes();
    }
  }

  regrowTree() {
    this.seed = Math.floor(Math.random() * 100000);
    this.buildTree();
    this.reattachChimes();
  }

  resize(w, h) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Half-res reflection canvas for soft water shimmer
    this.reflCanvas.width = Math.max(2, Math.floor(w * 0.5));
    this.reflCanvas.height = Math.max(2, Math.floor(h * 0.5));

    this.waterY = Math.floor(h * 0.69);
    this.stoneLantern.x = w * 0.14;
    this.stoneLantern.y = this.waterY - 12;
    this.bamboo.x = w * 0.84;
    this.bamboo.y = this.waterY - 20;

    this.initStars();
    this.buildTree();
    this.reattachChimes();
    this.initLilyPads();
  }

  initScene() {
    this.initStars();
    this.buildTree();
    this.initDefaultChimes();
    this.initFireflies();
    this.initLilyPads();
    this.initFloatingLanterns();

    // Seed initial gentle rain & ripples so first frame is alive
    for (let i = 0; i < 45; i++) {
      this.spawnRaindrop(Math.random() * this.width, Math.random() * this.waterY);
    }
    for (let i = 0; i < 5; i++) {
      this.ripples.push({
        x: this.width * (0.28 + Math.random() * 0.58),
        y: this.waterY + 20 + Math.random() * (this.height - this.waterY - 40),
        r: Math.random() * 25,
        maxR: 35 + Math.random() * 30,
        alpha: 0.45
      });
    }
  }

  initStars() {
    this.stars = [];
    const count = Math.floor((this.width * this.height) / 14000);
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.waterY * 0.72),
        r: 0.5 + Math.random() * 1.25,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.6
      });
    }
  }

  initLilyPads() {
    this.lilyPads = [];
    const count = 6;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      this.lilyPads.push({
        x: this.width * (0.28 + t * 0.44) + (Math.random() - 0.5) * 40,
        y: this.waterY + 26 + Math.random() * (this.height - this.waterY) * 0.55,
        rx: 13 + Math.random() * 11,
        ry: 5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        notch: 0.35 + Math.random() * 0.25,
        hasFlower: i === 1 || i === 4,
        bobPhase: Math.random() * Math.PI * 2
      });
    }
  }

  initFloatingLanterns() {
    this.floatingLanterns = [
      {
        x: this.width * 0.56,
        y: this.waterY + (this.height - this.waterY) * 0.34,
        vx: 4,
        phase: 0.8,
        scale: 1
      },
      {
        x: this.width * 0.71,
        y: this.waterY + (this.height - this.waterY) * 0.52,
        vx: -3,
        phase: 2.3,
        scale: 0.86
      }
    ];
  }

  initFireflies() {
    this.fireflies = [];
    for (let i = 0; i < 24; i++) {
      this.fireflies.push({
        x: Math.random() * this.width,
        y: this.waterY - 220 + Math.random() * 240,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 12,
        phase: Math.random() * Math.PI * 2,
        size: 1.5 + Math.random() * 2.1
      });
    }
  }

  // Deterministic PRNG for tree consistency across resizes
  makeRng(s) {
    let seed = s % 2147483647;
    if (seed <= 0) seed += 2147483646;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  buildTree() {
    const rng = this.makeRng(this.seed);
    const sp = SPECIES[this.speciesName];
    this.branches = [];
    this.leafClusters = [];
    this.willowStrands = [];

    const rootX = this.width * 0.22;
    const rootY = this.waterY + 4;
    const baseLen = Math.min(this.height * 0.24, this.width * 0.16);
    const baseThick = Math.max(15, Math.min(26, this.width * 0.018));

    const buildBranch = (parentIdx, relAngle, len, thick, depth) => {
      const idx = this.branches.length;
      const curve = (rng() - 0.35) * 0.45;
      const branch = {
        parentIdx,
        depth,
        baseAngle: relAngle,
        length: len,
        thickness: thick,
        curve,
        swayAngle: 0,
        swayVel: 0,
        stiffness: 18 + (sp.maxDepth - depth) * 12,
        damping: 3.4,
        // Computed world coords each frame
        x1: 0, y1: 0, x2: 0, y2: 0, cx: 0, cy: 0, worldAngle: 0
      };
      this.branches.push(branch);

      if (depth >= sp.maxDepth) {
        // Attach lush leaf cluster
        const leafCount = sp.leafCount + Math.floor(rng() * 5);
        const leaves = [];
        for (let i = 0; i < leafCount; i++) {
          const a = rng() * Math.PI * 2;
          const dist = Math.pow(rng(), 0.6) * sp.clusterRadius * (0.85 + rng() * 0.5);
          leaves.push({
            dx: Math.cos(a) * dist,
            dy: Math.sin(a) * dist * 0.72,
            r: 4 + rng() * 6.5,
            rot: rng() * Math.PI,
            colorIdx: Math.floor(rng() * sp.leafColors.length)
          });
        }
        this.leafClusters.push({
          branchIdx: idx,
          t: 0.85 + rng() * 0.15,
          leaves
        });

        if (sp.willowHang) {
          const strandCount = 2 + Math.floor(rng() * 2);
          for (let s = 0; s < strandCount; s++) {
            this.willowStrands.push({
              branchIdx: idx,
              t: 0.65 + s * 0.16,
              length: 48 + rng() * 75,
              phase: rng() * Math.PI * 2,
              sway: 0,
              colorIdx: Math.floor(rng() * sp.leafColors.length)
            });
          }
        }
        return;
      }

      // Mid-branch occasional foliage
      if (depth >= 2 && rng() < 0.55) {
        const leaves = [];
        for (let i = 0; i < 6; i++) {
          const a = rng() * Math.PI * 2;
          const dist = rng() * sp.clusterRadius * 0.7;
          leaves.push({
            dx: Math.cos(a) * dist,
            dy: Math.sin(a) * dist * 0.7,
            r: 3.5 + rng() * 5,
            rot: rng() * Math.PI,
            colorIdx: Math.floor(rng() * sp.leafColors.length)
          });
        }
        this.leafClusters.push({
          branchIdx: idx,
          t: 0.65,
          leaves
        });
      }

      const childCount = depth === 0 ? 2 : (rng() < 0.72 ? 2 : 3);
      for (let i = 0; i < childCount; i++) {
        const side = childCount === 2 ? (i === 0 ? -1 : 1) : (i - 1);
        const spreadJitter = sp.spread * (0.65 + rng() * 0.6);
        const leanBias = depth < 2 ? sp.lean * 0.42 : sp.lean * 0.18;
        const childAngle = side * spreadJitter + leanBias + (rng() - 0.5) * 0.18;
        const lenScale = 0.68 + rng() * 0.16;
        const thickScale = 0.62 + rng() * 0.08;
        buildBranch(idx, childAngle, len * lenScale, Math.max(1.8, thick * thickScale), depth + 1);
      }
    };

    // Trunk leaning gracefully right over the pond
    buildBranch(-1, -Math.PI * 0.5 + sp.lean * 0.7, baseLen, baseThick, 0);
    // Secondary gnarled low limb
    buildBranch(0, -0.52, baseLen * 0.64, baseThick * 0.56, 2);

    this.updateTreeKinematics(0);
  }

  initDefaultChimes() {
    this.chimes = [];
    const palette = ['#8fe3cf', '#f7c59f', '#b4d4ff', '#f3b0c3'];
    // Pick spaced branches on the canopy
    const candidates = this.branches.filter(b => b.depth >= 2 && b.depth <= 4 && b.x2 > this.width * 0.24);
    const step = Math.max(1, Math.floor(candidates.length / 4));
    for (let i = 0; i < 4; i++) {
      const b = candidates[Math.min(candidates.length - 1, i * step + 1)];
      if (!b) continue;
      const bIdx = this.branches.indexOf(b);
      this.chimes.push({
        branchIdx: bIdx,
        x: b.x2,
        y: b.y2,
        cordLen: 26 + (i % 2) * 12,
        angle: 0,
        vel: 0,
        noteIdx: i * 2,
        color: palette[i % palette.length],
        size: 9 + (3 - i) * 1.1,
        ringCooldown: 0,
        glow: 0
      });
    }
  }

  reattachChimes() {
    for (const c of this.chimes) {
      if (c.branchIdx !== null && c.branchIdx >= 0) {
        // Find nearest branch endpoint to previous world x/y
        let bestIdx = -1;
        let bestDist = Infinity;
        this.branches.forEach((b, idx) => {
          if (b.depth >= 2) {
            const d = Math.hypot(b.x2 - c.x, b.y2 - c.y);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = idx;
            }
          }
        });
        if (bestIdx >= 0 && bestDist < 180) {
          c.branchIdx = bestIdx;
        } else {
          c.branchIdx = -1;
        }
      }
    }
  }

  addChime(x, y) {
    const palette = ['#8fe3cf', '#f7c59f', '#b4d4ff', '#f3b0c3', '#d9f2a7'];
    let nearestIdx = -1;
    let bestDist = 75;
    this.branches.forEach((b, idx) => {
      if (b.depth >= 1) {
        const d = Math.hypot(b.x2 - x, b.y2 - y);
        if (d < bestDist) {
          bestDist = d;
          nearestIdx = idx;
        }
      }
    });

    const noteIdx = Math.floor((1 - Math.min(1, y / this.waterY)) * 10);
    const chime = {
      branchIdx: nearestIdx,
      anchorX: x,
      anchorY: y,
      x: nearestIdx >= 0 ? this.branches[nearestIdx].x2 : x,
      y: nearestIdx >= 0 ? this.branches[nearestIdx].y2 : y,
      cordLen: nearestIdx >= 0 ? 28 : Math.max(24, y * 0.25),
      angle: 0.28,
      vel: 1.5,
      noteIdx,
      color: palette[this.chimes.length % palette.length],
      size: 8.5 + (1 - Math.min(1, y / this.waterY)) * 3.5,
      ringCooldown: 0,
      glow: 1
    };
    this.chimes.push(chime);
    this.ringChime(chime, 0.8);
  }

  ringChime(chime, strength = 0.7) {
    if (chime.ringCooldown > 0) return;
    chime.ringCooldown = 0.28;
    chime.glow = Math.min(1, chime.glow + strength);
    const pan = (chime.x / this.width) * 2 - 1;
    this.audio.playChime(chime.noteIdx, pan, strength);

    const bellY = chime.y + chime.cordLen;
    this.soundRings.push({
      x: chime.x + Math.sin(chime.angle) * chime.cordLen,
      y: bellY,
      r: 8,
      maxR: 62,
      alpha: 0.75 * strength,
      color: chime.color
    });
  }

  spawnRaindrop(x, y, vxBoost = 0) {
    if (this.raindrops.length > 420) return;
    this.raindrops.push({
      x: x !== undefined ? x : Math.random() * (this.width + 160) - 80,
      y: y !== undefined ? y : -20 - Math.random() * 40,
      vx: this.ambientWind * 65 + vxBoost,
      vy: 420 + Math.random() * 210,
      len: 11 + Math.random() * 11,
      alpha: 0.28 + Math.random() * 0.42
    });
  }

  spawnRipple(x, y, maxR = 45, playSound = false) {
    const clampedY = Math.max(this.waterY + 6, Math.min(this.height - 6, y));
    this.ripples.push({
      x,
      y: clampedY,
      r: 2,
      maxR,
      alpha: 0.62
    });
    if (playSound) {
      const step = Math.floor((x / this.width) * 10);
      const pan = (x / this.width) * 2 - 1;
      this.audio.playDrop(step, pan, Math.min(1, maxR / 60));
    }
  }

  spawnFallingLeaf(x, y, color) {
    if (this.fallingLeaves.length > 90) return;
    const sp = SPECIES[this.speciesName];
    this.fallingLeaves.push({
      x,
      y,
      vx: (Math.random() - 0.3) * 35 + this.ambientWind * 45,
      vy: 22 + Math.random() * 24,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3,
      phase: Math.random() * Math.PI * 2,
      size: 3.5 + Math.random() * 3.5,
      color: color || sp.petalColor,
      floating: false,
      life: 1
    });
  }

  addWindGust(x, y, vx, vy) {
    this.windGusts.push({
      x, y,
      vx: vx * 1.4,
      vy: vy * 0.8,
      radius: 130,
      life: 0.65
    });

    // Shake nearby chimes & detach occasional petals
    for (const c of this.chimes) {
      const d = Math.hypot(c.x - x, c.y + c.cordLen - y);
      if (d < 130) {
        const push = (vx * 0.012) * (1 - d / 130);
        c.vel += push;
        if (Math.abs(push) > 0.45) {
          this.ringChime(c, Math.min(0.95, Math.abs(push) * 0.5));
        }
      }
    }

    if (Math.random() < 0.35 && this.leafClusters.length > 0) {
      const cl = this.leafClusters[Math.floor(Math.random() * this.leafClusters.length)];
      const b = this.branches[cl.branchIdx];
      if (b && Math.hypot(b.x2 - x, b.y2 - y) < 160) {
        const sp = SPECIES[this.speciesName];
        const col = sp.leafColors[Math.floor(Math.random() * sp.leafColors.length)];
        this.spawnFallingLeaf(b.x2 + (Math.random() - 0.5) * 20, b.y2 + (Math.random() - 0.5) * 14, col);
      }
    }
  }

  addGlow(x, y, launchLantern = false) {
    if (launchLantern || y > this.waterY - 24) {
      if (this.floatingLanterns.length > 10) {
        this.floatingLanterns.shift();
      }
      this.floatingLanterns.push({
        x,
        y: Math.max(this.waterY + 14, Math.min(this.height - 16, y)),
        vx: (Math.random() - 0.5) * 9,
        phase: Math.random() * Math.PI * 2,
        scale: 0.85 + Math.random() * 0.3
      });
      this.spawnRipple(x, Math.max(this.waterY + 14, y), 46, true);
    } else {
      for (let i = 0; i < 4; i++) {
        if (this.fireflies.length > 55) this.fireflies.shift();
        this.fireflies.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 32,
          vy: (Math.random() - 0.5) * 26,
          phase: Math.random() * Math.PI * 2,
          size: 1.6 + Math.random() * 2.3
        });
      }
    }
  }

  handleClick(x, y, tool) {
    // Check direct click on bamboo shishi-odoshi
    if (Math.hypot(x - this.bamboo.x, y - this.bamboo.y) < 52) {
      if (!this.bamboo.tipping) {
        this.bamboo.fill = 1.05;
      }
      return;
    }

    // Check direct click on existing chimes
    for (const c of this.chimes) {
      const bx = c.x + Math.sin(c.angle) * c.cordLen;
      const by = c.y + Math.cos(c.angle) * c.cordLen;
      if (Math.hypot(x - bx, y - by) < 28) {
        c.vel += (x < bx ? 3.5 : -3.5);
        this.ringChime(c, 0.92);
        return;
      }
    }

    if (tool === 'chime') {
      if (y < this.waterY - 25) {
        this.addChime(x, y);
      } else {
        this.spawnRipple(x, y, 52, true);
      }
    } else if (tool === 'lantern') {
      this.addGlow(x, y, y > this.waterY - 30);
    } else if (tool === 'ripple') {
      this.spawnRipple(x, Math.max(this.waterY + 10, y), 64, true);
    } else if (tool === 'rain') {
      for (let i = 0; i < 6; i++) {
        this.spawnRaindrop(x + (Math.random() - 0.5) * 36, y - 10 + (Math.random() - 0.5) * 20);
      }
    } else if (tool === 'wind') {
      this.addWindGust(x, y, 180, -20);
    }
  }

  updateMoodInterpolation(dt) {
    const target = MOODS[this.targetMoodName];
    const rate = Math.min(1, dt * 1.4);
    for (const k in target) {
      if (Array.isArray(target[k])) {
        for (let i = 0; i < 3; i++) {
          this.currentMood[k][i] += (target[k][i] - this.currentMood[k][i]) * rate;
        }
      } else {
        this.currentMood[k] += (target[k] - this.currentMood[k]) * rate;
      }
    }
  }

  updateTreeKinematics(dt) {
    const rootX = this.width * 0.22;
    const rootY = this.waterY + 4;

    for (let i = 0; i < this.branches.length; i++) {
      const b = this.branches[i];

      // Spring-damper wind sway
      const gustOsc = Math.sin(this.time * 1.3 + i * 0.4) * 0.35 + Math.sin(this.time * 2.7 + b.depth) * 0.2;
      let localGust = 0;
      for (const g of this.windGusts) {
        const d = Math.hypot((b.x2 || rootX) - g.x, (b.y2 || rootY) - g.y);
        if (d < g.radius) {
          localGust += (g.vx * 0.0025) * (1 - d / g.radius);
        }
      }

      const windForce = (this.ambientWind * 0.75 + gustOsc * this.windLevel * 0.45 + localGust) * (0.25 + b.depth * 0.3);
      const springAccel = -b.stiffness * b.swayAngle - b.damping * b.swayVel + windForce * 8;
      b.swayVel += springAccel * dt;
      b.swayAngle += b.swayVel * dt;
      b.swayAngle = Math.max(-0.45, Math.min(0.45, b.swayAngle));

      if (b.parentIdx === -1) {
        b.x1 = rootX;
        b.y1 = rootY;
        b.worldAngle = b.baseAngle + b.swayAngle * 0.3;
      } else {
        const p = this.branches[b.parentIdx];
        b.x1 = p.x2;
        b.y1 = p.y2;
        b.worldAngle = p.worldAngle + b.baseAngle + b.swayAngle;
      }

      b.x2 = b.x1 + Math.cos(b.worldAngle) * b.length;
      b.y2 = b.y1 + Math.sin(b.worldAngle) * b.length;

      // Quadratic control point for organic curve
      const midX = (b.x1 + b.x2) * 0.5;
      const midY = (b.y1 + b.y2) * 0.5;
      const nx = -Math.sin(b.worldAngle);
      const ny = Math.cos(b.worldAngle);
      b.cx = midX + nx * b.length * b.curve;
      b.cy = midY + ny * b.length * b.curve;
    }
  }

  update(dt) {
    const safeDt = Math.min(0.05, dt);
    this.time += safeDt;

    this.updateMoodInterpolation(safeDt);

    // Organic wind evolution
    const windBase = this.windLevel * 0.9;
    const swell = (Math.sin(this.time * 0.42) * 0.5 + Math.sin(this.time * 0.95) * 0.35 + 0.35);
    this.ambientWind = windBase * swell;

    // Update audio ambience
    this.audio.updateAmbience(this.rainLevel, Math.abs(this.ambientWind) + this.windGusts.length * 0.25);

    // Expire wind gusts
    for (let i = this.windGusts.length - 1; i >= 0; i--) {
      const g = this.windGusts[i];
      g.x += g.vx * safeDt;
      g.y += g.vy * safeDt;
      g.life -= safeDt;
      if (g.life <= 0) this.windGusts.splice(i, 1);
    }

    this.updateTreeKinematics(safeDt);

    // Spawn ambient rain
    const dropsPerSec = this.rainLevel * this.rainLevel * 240 + this.rainLevel * 28;
    const expected = dropsPerSec * safeDt;
    const count = Math.floor(expected) + (Math.random() < (expected % 1) ? 1 : 0);
    for (let i = 0; i < count; i++) {
      this.spawnRaindrop();
    }

    // Update raindrops + collisions with chimes & water
    for (let i = this.raindrops.length - 1; i >= 0; i--) {
      const r = this.raindrops[i];
      r.vx += (this.ambientWind * 90 - r.vx) * safeDt * 3;
      r.x += r.vx * safeDt;
      r.y += r.vy * safeDt;

      // Chime collision
      let hit = false;
      for (const c of this.chimes) {
        const bx = c.x + Math.sin(c.angle) * c.cordLen;
        const by = c.y + Math.cos(c.angle) * c.cordLen;
        if (Math.abs(r.x - bx) < c.size + 3 && Math.abs(r.y - by) < c.size + 4) {
          c.vel += (r.x < bx ? 1.2 : -1.2);
          if (Math.random() < 0.45) {
            this.ringChime(c, 0.38);
          }
          hit = true;
          break;
        }
      }

      if (hit) {
        this.raindrops.splice(i, 1);
        continue;
      }

      // Pond surface splash
      if (r.y >= this.waterY + 4 + Math.random() * 24) {
        if (Math.random() < 0.48) {
          this.spawnRipple(r.x, r.y + Math.random() * (this.height - this.waterY) * 0.45, 22 + Math.random() * 24, Math.random() < 0.14);
        }
        this.raindrops.splice(i, 1);
      } else if (r.x < -120 || r.x > this.width + 120) {
        this.raindrops.splice(i, 1);
      }
    }

    // Update willow strands
    for (const ws of this.willowStrands) {
      const targetSway = this.ambientWind * 0.45 + Math.sin(this.time * 1.9 + ws.phase) * (0.08 + this.windLevel * 0.15);
      ws.sway += (targetSway - ws.sway) * safeDt * 4;
    }

    // Occasional leaf detachment in wind
    if (this.windLevel > 0.25 && Math.random() < safeDt * this.windLevel * 2.2 && this.leafClusters.length > 0) {
      const cl = this.leafClusters[Math.floor(Math.random() * this.leafClusters.length)];
      const b = this.branches[cl.branchIdx];
      if (b) {
        const sp = SPECIES[this.speciesName];
        const col = sp.leafColors[Math.floor(Math.random() * sp.leafColors.length)];
        this.spawnFallingLeaf(b.x2, b.y2, col);
      }
    }

    // Update falling leaves/petals
    for (let i = this.fallingLeaves.length - 1; i >= 0; i--) {
      const l = this.fallingLeaves[i];
      if (!l.floating) {
        l.vx += (this.ambientWind * 55 + Math.sin(this.time * 2.6 + l.phase) * 28 - l.vx) * safeDt * 1.6;
        l.x += l.vx * safeDt;
        l.y += l.vy * safeDt;
        l.rot += l.rotSpeed * safeDt;

        if (l.y >= this.waterY + 10 + Math.sin(l.phase) * 18) {
          l.floating = true;
          l.vy = 0;
          l.vx *= 0.25;
          this.spawnRipple(l.x, l.y, 20, false);
        }
      } else {
        l.x += (l.vx + this.ambientWind * 8) * safeDt;
        l.life -= safeDt * 0.12;
        if (l.life <= 0) {
          this.fallingLeaves.splice(i, 1);
        }
      }
    }

    // Update chimes pendulum physics
    for (const c of this.chimes) {
      if (c.branchIdx !== null && c.branchIdx >= 0 && this.branches[c.branchIdx]) {
        const b = this.branches[c.branchIdx];
        c.x = b.x2;
        c.y = b.y2;
      }
      const windPush = this.ambientWind * 4.5 + Math.sin(this.time * 2.1 + c.noteIdx) * this.windLevel * 1.5;
      const accel = -14.0 * Math.sin(c.angle) - 1.15 * c.vel + windPush;
      c.vel += accel * safeDt;
      c.angle += c.vel * safeDt;

      c.ringCooldown = Math.max(0, c.ringCooldown - safeDt);
      c.glow = Math.max(0, c.glow - safeDt * 0.85);

      if (Math.abs(c.angle) > 0.26 && Math.abs(c.vel) > 0.9 && c.ringCooldown <= 0) {
        this.ringChime(c, Math.min(0.85, Math.abs(c.vel) * 0.35));
      }
    }

    // Update Shishi-odoshi bamboo rocker
    const bmb = this.bamboo;
    bmb.splashCooldown = Math.max(0, bmb.splashCooldown - safeDt);
    if (!bmb.tipping) {
      const fillRate = 0.08 + this.rainLevel * 0.12;
      bmb.fill += fillRate * safeDt;
      const targetAngle = -0.24 + bmb.fill * 0.35;
      bmb.angle += (targetAngle - bmb.angle) * safeDt * 3;
      if (bmb.fill >= 1) {
        bmb.tipping = true;
        bmb.angVel = 2.8;
      }
    } else {
      bmb.angVel += 5.5 * safeDt;
      bmb.angle += bmb.angVel * safeDt;
      if (bmb.angle >= 0.65 && bmb.splashCooldown <= 0) {
        bmb.splashCooldown = 1.2;
        // Spill water into pond
        this.spawnRipple(bmb.x - 24, this.waterY + 14, 58, true);
        bmb.fill = 0;
        bmb.angVel = -3.8;
      }
      if (bmb.fill === 0 && bmb.angle <= -0.24) {
        bmb.angle = -0.24;
        bmb.angVel = 0;
        bmb.tipping = false;
        this.audio.playBambooClack((bmb.x / this.width) * 2 - 1);
      }
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += (26 + (rp.maxR - rp.r) * 0.65) * safeDt;
      rp.alpha = Math.max(0, 0.62 * (1 - rp.r / rp.maxR));
      if (rp.r >= rp.maxR) {
        this.ripples.splice(i, 1);
      }
    }

    // Update sound rings
    for (let i = this.soundRings.length - 1; i >= 0; i--) {
      const sr = this.soundRings[i];
      sr.r += 48 * safeDt;
      sr.alpha -= safeDt * 0.65;
      if (sr.alpha <= 0 || sr.r >= sr.maxR) {
        this.soundRings.splice(i, 1);
      }
    }

    // Update fireflies
    for (const f of this.fireflies) {
      f.vx += (Math.random() - 0.5) * 40 * safeDt + this.ambientWind * 12 * safeDt;
      f.vy += (Math.random() - 0.5) * 32 * safeDt;
      f.vx *= 0.98;
      f.vy *= 0.98;
      f.x += f.vx * safeDt;
      f.y += f.vy * safeDt;
      f.phase += safeDt * 2.4;

      if (f.x < 10) f.vx += 20 * safeDt;
      if (f.x > this.width - 10) f.vx -= 20 * safeDt;
      if (f.y < this.waterY - 290) f.vy += 18 * safeDt;
      if (f.y > this.waterY + 12) f.vy -= 22 * safeDt;
    }

    // Update floating lanterns
    for (const fl of this.floatingLanterns) {
      fl.x += (fl.vx + this.ambientWind * 6) * safeDt;
      fl.phase += safeDt * 1.8;
      if (fl.x < this.width * 0.24) fl.vx = Math.abs(fl.vx) + 2;
      if (fl.x > this.width * 0.88) fl.vx = -Math.abs(fl.vx) - 2;
    }
  }

  // Draw the upper world (either to main ctx or to offscreen reflection ctx)
  drawUpperScene(ctx, isReflection = false) {
    const m = this.currentMood;
    const w = this.width;
    const h = this.height;
    const wy = this.waterY;

    // 1. Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, wy);
    skyGrad.addColorStop(0, rgba(m.skyTop, 1));
    skyGrad.addColorStop(0.56, rgba(m.skyMid, 1));
    skyGrad.addColorStop(1, rgba(m.skyLow, 1));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, wy + 2);

    // 2. Stars
    if (m.starAlpha > 0.03) {
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(this.time * s.speed + s.phase);
        ctx.fillStyle = `rgba(240, 248, 255, ${m.starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Celestial Sun / Moon Disc
    const cx = w * 0.66;
    const cy = wy * 0.34;
    const moonR = Math.min(w, h) * 0.062;

    const halo = ctx.createRadialGradient(cx, cy, moonR * 0.2, cx, cy, moonR * 4.2);
    halo.addColorStop(0, rgba(m.celestialGlow, 0.35));
    halo.addColorStop(0.45, rgba(m.celestialGlow, 0.1));
    halo.addColorStop(1, rgba(m.celestialGlow, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, moonR * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rgba(m.celestial, 0.94);
    ctx.beginPath();
    ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
    ctx.fill();

    // 4. Distant Layered Hills
    ctx.fillStyle = rgba(m.hillFar, 0.85);
    ctx.beginPath();
    ctx.moveTo(0, wy);
    for (let x = 0; x <= w; x += 28) {
      const hillY = wy - 58 - Math.sin(x * 0.0045 + 1.2) * 34 - Math.cos(x * 0.011) * 14;
      ctx.lineTo(x, hillY);
    }
    ctx.lineTo(w, wy);
    ctx.closePath();
    ctx.fill();

    // Horizon mist band
    const mistGrad = ctx.createLinearGradient(0, wy - 70, 0, wy + 5);
    mistGrad.addColorStop(0, rgba(m.mist, 0));
    mistGrad.addColorStop(0.7, rgba(m.mist, 0.18));
    mistGrad.addColorStop(1, rgba(m.mist, 0.32));
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, wy - 70, w, 75);

    ctx.fillStyle = rgba(m.hillNear, 0.92);
    ctx.beginPath();
    ctx.moveTo(0, wy);
    for (let x = 0; x <= w; x += 24) {
      const hillY = wy - 22 - Math.sin(x * 0.0068 + 3.1) * 18 - Math.sin(x * 0.016) * 8;
      ctx.lineTo(x, hillY);
    }
    ctx.lineTo(w, wy);
    ctx.closePath();
    ctx.fill();

    // 5. Crepuscular rays (mood-dependent)
    if (!isReflection && m.rayAlpha > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const rx = cx - 40 + i * 35;
        const rayGrad = ctx.createLinearGradient(cx, cy, rx - 220, wy);
        rayGrad.addColorStop(0, rgba(m.celestialGlow, m.rayAlpha * 0.9));
        rayGrad.addColorStop(1, rgba(m.celestialGlow, 0));
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(rx - 290 - i * 45, wy);
        ctx.lineTo(rx - 180 - i * 45, wy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Moss Banks (Left & Right)
    this.drawBanks(ctx);

    // 7. Stone Garden Lantern (Toro) on Left Bank
    this.drawStoneLantern(ctx);

    // 8. Shishi-odoshi Bamboo Fountain on Right Bank
    this.drawShishiOdoshi(ctx);

    // 9. Tree Branches & Canopy
    this.drawTree(ctx);

    // 10. Hanging Glass Wind-Chimes
    this.drawChimes(ctx);

    // 11. Fireflies (upper air)
    if (!isReflection) {
      this.drawFireflies(ctx);
    }
  }

  drawBanks(ctx) {
    const m = this.currentMood;
    const w = this.width;
    const wy = this.waterY;

    // Left mossy promontory supporting tree & lantern
    const leftGrad = ctx.createLinearGradient(0, wy - 36, 0, wy + 18);
    leftGrad.addColorStop(0, rgba(m.moss, 0.95));
    leftGrad.addColorStop(0.55, rgba(m.hillNear, 0.98));
    leftGrad.addColorStop(1, rgba(m.waterBot, 1));
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(-10, wy + 16);
    ctx.lineTo(-10, wy - 24);
    ctx.quadraticCurveTo(w * 0.14, wy - 32, w * 0.25, wy - 6);
    ctx.quadraticCurveTo(w * 0.30, wy + 4, w * 0.33, wy + 12);
    ctx.closePath();
    ctx.fill();

    // River stones on left bank
    this.drawStone(ctx, w * 0.24, wy + 3, 24, 10, m);
    this.drawStone(ctx, w * 0.19, wy + 5, 18, 8, m);
    this.drawStone(ctx, w * 0.28, wy + 6, 14, 6, m);

    // Right mossy bank for bamboo fountain
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(w + 10, wy + 16);
    ctx.lineTo(w + 10, wy - 28);
    ctx.quadraticCurveTo(w * 0.87, wy - 34, w * 0.78, wy - 8);
    ctx.quadraticCurveTo(w * 0.75, wy + 4, w * 0.72, wy + 12);
    ctx.closePath();
    ctx.fill();

    this.drawStone(ctx, w * 0.80, wy + 2, 22, 9, m);
    this.drawStone(ctx, w * 0.85, wy + 4, 15, 7, m);
  }

  drawStone(ctx, x, y, rx, ry, m) {
    ctx.fillStyle = lerpColor(m.hillNear, m.barkLight, 0.45);
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(x, y, rx, ry * 0.45, 0, 0, Math.PI);
    ctx.fill();
  }

  drawStoneLantern(ctx) {
    const m = this.currentMood;
    const x = this.stoneLantern.x;
    const y = this.stoneLantern.y;
    const flicker = 0.85 + 0.15 * Math.sin(this.time * 7.3) * Math.cos(this.time * 4.1);

    const stoneDark = lerpColor(m.hillNear, m.barkLight, 0.5);
    const stoneLight = lerpColor(m.barkLight, [160, 170, 165], 0.25);

    // Pedestal & column
    ctx.fillStyle = stoneDark;
    ctx.fillRect(x - 10, y - 6, 20, 6);
    ctx.fillRect(x - 4.5, y - 24, 9, 18);

    // Firebox platform
    ctx.fillStyle = stoneLight;
    ctx.fillRect(x - 11, y - 27, 22, 4);

    // Firebox pillars + warm flame glow
    ctx.fillStyle = stoneDark;
    ctx.fillRect(x - 8, y - 40, 3, 13);
    ctx.fillRect(x + 5, y - 40, 3, 13);

    const glow = ctx.createRadialGradient(x, y - 33, 1, x, y - 33, 52 * flicker);
    glow.addColorStop(0, rgba(m.lanternGlow, 0.92));
    glow.addColorStop(0.25, rgba(m.lanternGlow, 0.35 * flicker));
    glow.addColorStop(1, rgba(m.lanternGlow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 33, 52 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Inner candle
    ctx.fillStyle = '#fff3d1';
    ctx.beginPath();
    ctx.arc(x, y - 33, 3.2 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Pagoda roof (kasa)
    ctx.fillStyle = stoneLight;
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 39);
    ctx.quadraticCurveTo(x, y - 50, x + 17, y - 39);
    ctx.lineTo(x + 12, y - 43);
    ctx.quadraticCurveTo(x, y - 52, x - 12, y - 43);
    ctx.closePath();
    ctx.fill();

    // Finial jewel (hoju)
    ctx.beginPath();
    ctx.arc(x, y - 50, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawShishiOdoshi(ctx) {
    const b = this.bamboo;
    const m = this.currentMood;
    const x = b.x;
    const y = b.y;

    const bambooDark = lerpColor(m.moss, [72, 108, 62], 0.55);
    const bambooLight = lerpColor(m.moss, [122, 165, 98], 0.55);

    // Support fork post
    ctx.strokeStyle = bambooDark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x, y - 8);
    ctx.stroke();

    // Feed spout from right
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x + 42, y - 32);
    ctx.lineTo(x + 12, y - 22);
    ctx.stroke();

    // Thin water trickle from spout
    ctx.strokeStyle = 'rgba(195, 235, 240, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 21);
    ctx.lineTo(x + 12 + Math.sin(this.time * 12) * 0.8, y - 2);
    ctx.stroke();

    // Pivoting bamboo tube
    ctx.save();
    ctx.translate(x, y - 6);
    ctx.rotate(b.angle);

    const grad = ctx.createLinearGradient(0, -4, 0, 4);
    grad.addColorStop(0, bambooLight);
    grad.addColorStop(1, bambooDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-26, -4.5, 52, 9, 2.5);
    ctx.fill();

    // Bamboo node ring
    ctx.strokeStyle = 'rgba(20, 35, 22, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -4.5);
    ctx.lineTo(-4, 4.5);
    ctx.stroke();
    ctx.restore();
  }

  drawTree(ctx) {
    const m = this.currentMood;
    const sp = SPECIES[this.speciesName];

    // Draw branches back-to-front
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const b of this.branches) {
      const grad = ctx.createLinearGradient(b.x1, b.y1, b.x2, b.y2);
      grad.addColorStop(0, rgba(m.bark, 1));
      grad.addColorStop(1, rgba(m.barkLight, 0.96));
      ctx.strokeStyle = grad;
      ctx.lineWidth = b.thickness;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.quadraticCurveTo(b.cx, b.cy, b.x2, b.y2);
      ctx.stroke();
    }

    // Willow cascading tendrils
    if (sp.willowHang) {
      for (const ws of this.willowStrands) {
        const b = this.branches[ws.branchIdx];
        if (!b) continue;
        const ax = b.x1 + (b.x2 - b.x1) * ws.t;
        const ay = b.y1 + (b.y2 - b.y1) * ws.t;
        const tipX = ax + Math.sin(ws.sway) * ws.length * 0.7;
        const tipY = ay + Math.cos(ws.sway * 0.5) * ws.length;
        const ctrlX = ax + Math.sin(ws.sway * 0.6) * ws.length * 0.25;
        const ctrlY = ay + ws.length * 0.5;

        ctx.strokeStyle = sp.leafColors[ws.colorIdx];
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();

        // Tiny leaves along tendril
        ctx.fillStyle = sp.leafColors[ws.colorIdx];
        for (let k = 0.25; k <= 1; k += 0.25) {
          const lx = (1 - k) * (1 - k) * ax + 2 * (1 - k) * k * ctrlX + k * k * tipX;
          const ly = (1 - k) * (1 - k) * ay + 2 * (1 - k) * k * ctrlY + k * k * tipY;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 2.2, 4.8, ws.sway * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    // Foliage clusters
    for (const cl of this.leafClusters) {
      const b = this.branches[cl.branchIdx];
      if (!b) continue;
      const ax = b.x1 + (b.x2 - b.x1) * cl.t;
      const ay = b.y1 + (b.y2 - b.y1) * cl.t;

      for (const lf of cl.leaves) {
        ctx.fillStyle = sp.leafColors[lf.colorIdx];
        ctx.globalAlpha = this.speciesName === 'sakura' ? 0.86 : 0.9;
        ctx.beginPath();
        ctx.ellipse(
          ax + lf.dx,
          ay + lf.dy,
          lf.r,
          lf.r * 0.66,
          lf.rot + b.swayAngle,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawChimes(ctx) {
    for (const c of this.chimes) {
      const bellX = c.x + Math.sin(c.angle) * c.cordLen;
      const bellY = c.y + Math.cos(c.angle) * c.cordLen;

      // Suspension cord
      ctx.strokeStyle = 'rgba(235, 240, 238, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(bellX, bellY);
      ctx.stroke();

      ctx.save();
      ctx.translate(bellX, bellY);
      ctx.rotate(-c.angle);

      // Glow when ringing
      if (c.glow > 0.02) {
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, c.size * 3.2);
        g.addColorStop(0, c.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = c.glow * 0.55;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, c.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Glass furin dome
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, c.size, Math.PI, 0);
      ctx.lineTo(c.size * 1.08, c.size * 0.35);
      ctx.lineTo(-c.size * 1.08, c.size * 0.35);
      ctx.closePath();
      ctx.fill();

      // Specular glass highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, c.size * 0.72, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Hanging tanzaku paper strip fluttering underneath
      const slipSwing = Math.sin(this.time * 3.4 + c.noteIdx) * (0.12 + this.windLevel * 0.28) - c.angle * 0.7;
      ctx.strokeStyle = 'rgba(240,240,240,0.5)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, c.size * 0.25);
      ctx.lineTo(0, c.size * 0.9);
      ctx.stroke();

      ctx.save();
      ctx.translate(0, c.size * 0.9);
      ctx.rotate(slipSwing);
      ctx.fillStyle = 'rgba(247, 239, 224, 0.85)';
      ctx.fillRect(-3.2, 0, 6.4, 20);
      ctx.fillStyle = 'rgba(170, 65, 58, 0.65)';
      ctx.fillRect(-1.5, 4, 3, 2);
      ctx.restore();

      ctx.restore();
    }
  }

  drawFireflies(ctx) {
    const m = this.currentMood;
    for (const f of this.fireflies) {
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase));
      const g = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.size * 6.5);
      g.addColorStop(0, rgba(m.firefly, 0.95 * pulse));
      g.addColorStop(0.35, rgba(m.firefly, 0.32 * pulse));
      g.addColorStop(1, rgba(m.firefly, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPond(ctx) {
    const m = this.currentMood;
    const w = this.width;
    const h = this.height;
    const wy = this.waterY;
    const waterH = h - wy;

    // 1. Base water depth gradient
    const wGrad = ctx.createLinearGradient(0, wy, 0, h);
    wGrad.addColorStop(0, rgba(m.waterTop, 1));
    wGrad.addColorStop(1, rgba(m.waterBot, 1));
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, wy, w, waterH);

    // 2. Render upper scene into half-res reflection buffer & draw wave-displaced reflection slices
    const rw = this.reflCanvas.width;
    const rh = this.reflCanvas.height;
    const rCtx = this.reflCtx;
    rCtx.save();
    rCtx.clearRect(0, 0, rw, rh);
    rCtx.scale(rw / w, rh / h);
    this.drawUpperScene(rCtx, true);
    rCtx.restore();

    // Sample flipped reflection in horizontal bands for natural water shimmer
    ctx.save();
    ctx.globalAlpha = 0.44;
    const sliceH = 4;
    const reflSrcYMax = Math.floor(wy * (rh / h));
    for (let dy = 0; dy < waterH; dy += sliceH) {
      const norm = dy / waterH;
      const srcY = reflSrcYMax - Math.floor(dy * (rh / h) * 0.9);
      if (srcY <= 2) break;

      let waveDx = Math.sin(this.time * 2.1 + dy * 0.14) * (1.8 + norm * 5.2);
      // Ripple horizontal distortion
      for (const rp of this.ripples) {
        const distY = Math.abs((wy + dy) - rp.y);
        if (distY < rp.r * 0.45) {
          waveDx += Math.sin((distY / 6) - this.time * 6) * rp.alpha * 7;
        }
      }

      ctx.drawImage(
        this.reflCanvas,
        0, Math.max(0, srcY - 2), rw, 3,
        waveDx, wy + dy, w, sliceH + 0.5
      );
    }
    ctx.restore();

    // Subtle dark gradient veil over water for depth contrast
    const veil = ctx.createLinearGradient(0, wy, 0, h);
    veil.addColorStop(0, rgba(m.waterTop, 0.18));
    veil.addColorStop(1, rgba(m.waterBot, 0.56));
    ctx.fillStyle = veil;
    ctx.fillRect(0, wy, w, waterH);

    // 3. Lily pads
    for (const lp of this.lilyPads) {
      const bob = Math.sin(this.time * 1.4 + lp.bobPhase) * 1.2;
      ctx.save();
      ctx.translate(lp.x, lp.y + bob);
      ctx.fillStyle = lerpColor(m.moss, [58, 118, 78], 0.38);
      ctx.beginPath();
      ctx.ellipse(0, 0, lp.rx, lp.ry, 0, lp.notch, Math.PI * 2 - lp.notch * 0.4);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      if (lp.hasFlower) {
        ctx.fillStyle = '#f5dce4';
        ctx.beginPath();
        ctx.ellipse(-lp.rx * 0.15, -2.5, 4.2, 2.6, -0.3, 0, Math.PI * 2);
        ctx.ellipse(lp.rx * 0.15, -2.5, 4.2, 2.6, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5d27a';
        ctx.beginPath();
        ctx.arc(0, -3, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Floating petals on water
    for (const lf of this.fallingLeaves) {
      if (!lf.floating) continue;
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.globalAlpha = 0.78 * lf.life;
      ctx.fillStyle = lf.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.size, lf.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 5. Floating Paper Lanterns (Toro Nagashi)
    for (const fl of this.floatingLanterns) {
      const bob = Math.sin(fl.phase) * 1.6;
      const fx = fl.x;
      const fy = fl.y + bob;

      // Warm water reflection glow beneath lantern
      const refl = ctx.createRadialGradient(fx, fy + 8, 2, fx, fy + 16, 44 * fl.scale);
      refl.addColorStop(0, rgba(m.lanternGlow, 0.5));
      refl.addColorStop(1, rgba(m.lanternGlow, 0));
      ctx.fillStyle = refl;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 10, 38 * fl.scale, 16 * fl.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden float base
      ctx.fillStyle = '#36271d';
      ctx.fillRect(fx - 10 * fl.scale, fy - 1, 20 * fl.scale, 3.5);

      // Paper box body
      const boxGrad = ctx.createLinearGradient(fx, fy - 18 * fl.scale, fx, fy);
      boxGrad.addColorStop(0, '#ffd48a');
      boxGrad.addColorStop(1, '#fff4cf');
      ctx.fillStyle = boxGrad;
      ctx.fillRect(fx - 7.5 * fl.scale, fy - 17 * fl.scale, 15 * fl.scale, 16 * fl.scale);

      ctx.strokeStyle = 'rgba(70, 40, 20, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx - 7.5 * fl.scale, fy - 17 * fl.scale, 15 * fl.scale, 16 * fl.scale);
    }

    // 6. Concentric Water Ripples
    for (const rp of this.ripples) {
      ctx.strokeStyle = `rgba(210, 238, 240, ${rp.alpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Upper sanctuary
    this.drawUpperScene(ctx, false);

    // Reflective pond & ripples
    this.drawPond(ctx);

    // Falling aerial leaves / blossoms
    for (const lf of this.fallingLeaves) {
      if (lf.floating) continue;
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.size, lf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Falling rain streaks
    ctx.strokeStyle = 'rgba(205, 232, 240, 0.45)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    for (const r of this.raindrops) {
      const mag = Math.hypot(r.vx, r.vy) || 1;
      const dx = (r.vx / mag) * r.len;
      const dy = (r.vy / mag) * r.len;
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - dx, r.y - dy);
    }
    ctx.stroke();

    // Expanding acoustic sound rings from bells
    for (const sr of this.soundRings) {
      ctx.strokeStyle = sr.color;
      ctx.globalAlpha = Math.max(0, sr.alpha);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Subtle painterly vignette around edges
    const vig = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.48, Math.min(this.width, this.height) * 0.35,
      this.width * 0.5, this.height * 0.5, Math.max(this.width, this.height) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(3,7,11,0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
