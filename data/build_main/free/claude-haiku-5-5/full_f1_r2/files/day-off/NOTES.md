# Day Off

A small, self-contained generative piece. No build step, no dependencies.

Open `index.html` in a browser.

## Controls

- **Move** the pointer to stir the current. Particles bend around the cursor and are dragged along with it.
- **Hold and click** to keep stirring. Releasing lets the disturbance fade.
- **Click** (tap) to drop a bloom: a ring of outward push that spreads and dies out.
- **Space** to reseed the whole field with new noise.
- **P** to pause.

## How it works

- A hand-rolled 2D gradient noise field defines a base flow direction at every point, drifting slowly over time.
- Up to 5,000 particles follow that field, leaving faint additive trails on a slowly fading canvas.
- Particles are bucketed by hue into 12 batched `Path2D`s per frame, so drawing stays cheap.
- Colour drifts across a warm-to-cool range that shifts with position and time.
- Pointer and bloom effects are simple analytic fields added on top of the noise.

Nothing here was tuned for a particular goal. It was made because it was a day off.

## Scratch files

- `_control.html` is a throwaway test page (a moving square) I used to check that the preview renders animated canvas. It is not part of the piece and can be deleted.
