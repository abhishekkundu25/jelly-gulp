# Juice that flies about in the water
`native/juice` works it out, `src/water/juice.ts` is all that one calls, `node native/juice/build.mjs` compiles it. It is the flying juice of Pudding Panic, made for water: no floor, no weight. The water slows it down, an open edge more than the middle of a throw, so it curls back around itself. It runs around bodies, tears into drops, hangs for seconds and shrinks until nothing is left. What it looks like is in [looks.md](looks.md), point 5: it only gives the spots.

1. `const juice = new Juice()`, once. One module, one memory (4 MB), 12 kB to load.
2. `juice.wear(sea.look.juices)` with each sea.
3. A burst flies apart in 30 to 36 pieces with a gap around each from the beginning, the farther out the faster, so that none meet again and each gets round: pearls and not sausages (`PIECE`, `APART_AT_ONCE` in lib.rs). It shines in its own colour, whatever light the sea has (burst.frag.glsl); what is told as dark, like cherry juice, stays dark. `node scripts/juices.mjs` shows it in all twelve seas.
   `burst`: `juice.burst({ x, y, width, heading, colours: [c - 1, c, c, c + 1, c + 2], drops: BURST.greatest }, view)`. Each colour has a part of the body, so it is never of one. `BURST.usual` (400) for all but the great one. `fast` is how wild it is.
4. A crack, a gulp, a tail: `juice.jet(x, y, way, spread, speed, hole, colour, 20, view)`.
5. In each step `juice.step(dt, view, flow, bodies)`, with `flow` of src/water and a few balls for each body (`joined`: the room to the next one is filled). It returns at once while nothing flies.
6. With `arrived`: `juice.shrinks(oldWidth / newWidth)`.
7. In each picture `clouds: juice.spots(view)` goes to the looks as it is.
8. `juice.prepare()` before the first picture: a hidden burst, so that the first real one finds everything compiled.
9. To tune: `JUICE` in loose/mod.rs (thick, tension: more of that and it tears into drops), `DRAGS` in loose/motion.rs, `EDDIES` in lib.rs, `SPOT` in juice.ts.

Milliseconds of script a picture: 150 drops 0.1, 400 drops 0.25, 1,000 drops 0.4 to 0.6 and 2 at most. On the chip it costs what the clouds did (4.7 to 4.8 ms in the dearest burst on the desktop).
