# Flow Field

A generative art piece in a single file. Open `flow.html` in any modern browser. No dependencies, no build step.

Thousands of particles drift along a seeded value-noise field. Each particle leaves a short fading trail, and the colour cycles through a palette as it ages.

## Controls

| Key / mouse   | Action                                  |
|---------------|-----------------------------------------|
| click / drag  | Drop attractors that swirl the flow     |
| `space`       | New noise seed (new composition)        |
| `1`–`5`       | Switch palette (ember, aurora, ocean, orchid, mono) |
| `p`           | Pause / resume                          |
| `s`           | Save the current frame as PNG           |
| `h`           | Hide / show the help overlay            |

## How it works

- **Noise:** seeded 2D value noise with smoothstep interpolation. Its output is mapped to an angle, which gives the flow direction at every point.
- **Attractors:** each click adds a point with a 1/d² pull plus a perpendicular swirl. They decay over about a second.
- **Trails:** instead of clearing the canvas, each frame paints a translucent dark rectangle over it, so older strokes fade out gradually.
- **Colour:** each particle gets a position along a palette gradient, offset by a small per-particle hue jitter.
