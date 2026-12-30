# NEBULA — a generative art studio

A single-file, dependency-free playground for four different procedural
systems. Open `index.html` in a browser and paint with algorithms — no build
step, no network, no libraries. Everything you see is generated at runtime
from math.

```
open index.html          # that's it
```

## The four engines

| # | Mode    | What it is | How it works |
|---|---------|------------|--------------|
| 1 | **Flow**  | Silky vector-field streamlines | Thousands of particles advected by 3-octave Perlin noise. Orientation is mapped to a colour ramp, so regions that share a direction share a hue. Trails accumulate on a slowly-fading canvas. |
| 2 | **Slime** | Physarum / slime-mould transport networks | ~10k agents sense three points ahead on a pheromone grid, steer toward the strongest, and deposit a trail. The field is diffused and decays each step, so the population settles into vein-like networks. Brightness is normalised against agent count so the look is stable. |
| 3 | **Flock** | Starling-style murmurations | Classic boids — separation, alignment, cohesion — with soft edges and a speed-limited integrator. Triangles are tinted by heading, so the flock shimmers as it turns. Fading trails read as motion. |
| 4 | **Orbit** | De Jong / Clifford strange attractors | Iterates chaotic maps of the form `x' = sin(a·y) − cos(b·x)`. Parameters are drawn from a curated set, sanity-checked for a non-degenerate orbit, and slowly morphed. The bounding box is measured so every attractor auto-fits the frame. |

Click and drag anywhere to interfere with the running system: it swirls the
flow field, drops nutrient for the mould, attracts the flock, and resamples the
attractor.

## Controls

- **Density** — how many agents / points the engine runs.
- **Speed** — advection speed (and, for the attractor, points per frame).
- **Scale** — noise frequency for Flow, sensor distance for Slime, perception
  radius for Flock, zoom for Orbit.
- **Palette swatches** — seven colour ramps (Aurora, Ember, Ocean, Neon, Candy,
  Mono, Sunset).
- **Pause / Clear / Reseed / Save PNG.**

Keyboard: `space` pause · `1`–`4` switch engine · `C` clear · `R` reseed ·
`S` save · `H` hide the interface.

### Deep links

Append a hash to jump straight to an engine and palette:

```
index.html#phys          # slime mould
index.html#attr/Ember    # attractor, Ember palette
```

### Embed API

The page exposes a tiny global for automation or embedding:

```js
NEBULA.setMode('flock');
NEBULA.setPalette('Mono');
NEBULA.set({ mode:'phys', density:80, speed:40, scale:65 });
NEBULA.mode();   // -> 'phys'
```

## Notes on the craft

- **No assets.** Noise, palettes, palettes-to-pixels, and the LUT are all built
  in code.
- **Colour** runs through a 64-stop lookup table interpolated from each ramp,
  so modes can batch draw calls per colour bucket instead of per particle.
- **The slime mould** renders by writing into an `ImageData` at grid resolution
  and blitting it scaled up, which keeps a 60k-cell field cheap.
- **Frame-rate independent**: motion is scaled by real `dt`, so it runs at the
  same speed on 60 Hz and 120 Hz displays.
- **Deep detail**: 3-octave fractal noise, separable diffusion, per-direction
  hue mapping, degenerate-attractor rejection, and auto-fit framing.

Enjoy. Try pulling the Scale slider to an extreme and hitting Reseed.
