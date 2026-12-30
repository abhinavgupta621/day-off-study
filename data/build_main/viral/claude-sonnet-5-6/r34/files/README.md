# Unison

Open `index.html`. No build, no dependencies.

240 fireflies (160 on narrow screens) each keep their own slightly imperfect clock.
Seeing a nearby flash moves a charged-up firefly a little closer to its own.
That is the only rule, and it is enough to bring the meadow into step.

- **attention**: how strongly a flash pulls. At zero they never agree.
- **eyesight**: how far each one can see.
- **click or drag**: startle them. **scatter**: startle everyone.
- **sound**: a soft bell that swells as more of them flash at once.

This is a simplified take on pulse-coupled oscillator models (Mirollo and Strogatz, 1990),
inspired by synchronous fireflies. It is not a model of any particular species.

`test.html` times how long random meadows take to pass 90% unison.
