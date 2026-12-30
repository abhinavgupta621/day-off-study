# 🏝️ driftwood isle

*a tiny procedural island to spend your day off on.*

One HTML file. Zero images, zero audio samples, zero libraries — every pixel is
drawn on a canvas and every sound is synthesized live with WebAudio. Open
`index.html` in any modern browser and do nothing for a while.

## what happens on the island

- a full **day/night cycle**: dawn, noon, golden hour, sunset, starry night —
  the whole palette (sky, sea, clouds, land) is keyframed and interpolated
- the **sun and moon** arc across the sky, each laying a shimmering glitter
  path on the water; the moon is a true crescent with a soft halo
- **stars** twinkle in after dusk, **shooting stars** streak by at night,
  **fireflies** pulse over the hillside, **birds** cross the sky by day
- a **cabin** whose window warms up at night and whose chimney breathes smoke,
  a **campfire** with flickering flame, embers and water reflection, and a
  little **sailboat** drifting along the horizon with a lantern after dark
- optional **rain**, with splashes, a grey wash, and its own sound
- every island is **procedural** (seeded heightfield, trees, tufts, flowers,
  clouds, distant isles) — press `N` to drift to a new one

## touch the world

| click…        | …and                              |
|---------------|-----------------------------------|
| the sea       | skip a stone (ripples + a plip)   |
| the hillside  | plant a tree, watch it grow       |
| the sky       | send a shooting star              |
| the campfire  | light it / let it rest            |
| the sailboat  | it toots hello                    |

## keys

`space` pause the sun · `←`/`→` nudge time (`shift` = hours) · `M` sound ·
`R` rain · `F` campfire · `N` new island · `H` zen mode (hide UI) · `?` help

## the sound (all synthesized)

- ocean: looped noise through slowly-breathing low/band-pass filters
- a gentle Am–F–C–G pad with crossfading sine/triangle voices and a sub root
- sparse pentatonic wind-chimes with an inharmonic bell partial
- birdsong by day (pitch-swept sines), AM crickets by night, fire crackles,
  rain hiss, stone plips, tree pops, and a two-note boat horn

Sound starts only when you ask for it (the speaker button or `M`).

## shareable moments

URL params: `?t=22.5` start hour · `?seed=12345` a specific island ·
`?len=90` seconds per full day. e.g. `index.html?t=6.2&seed=42&len=360`
is a slow sunrise on island 42.

## notes

- respects `prefers-reduced-motion` (slower default day, no random meteors)
- device-pixel-ratio aware, portrait-friendly, works offline
- made for a day off. there is nothing to win here.