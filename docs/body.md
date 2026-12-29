# Bodies: what swings, and what does not
`src/body` makes the bodies, `native/src/flesh.rs` their flesh. `node native/build.mjs` compiles it.

1. **One clock** (`clock.ts`). How often a body swings by itself comes from its size alone: 2.8 swings a second for one of width 1, 1.4 for a shark 5 wide, 1.1 for the whale. All that is soft in it goes by that. Nothing in it may be quicker: what is quicker does not look like jelly but like trembling.
2. **The spine is given, not solved** (`body.ts`, `points` and `swims`). Each joint points where the head pointed a little earlier, and one wave runs from head to tail. There is no spring in it, so it cannot ring, and it needs no limits. An earlier one was a chain of springs, each led by the one before it: that flutters like a flag, and its tail went 11 widths a second on a bean that lay still.
3. **How it is flung about** comes from its middle as something heavy that the rules lead (`runs`), never from the difference of two pictures.
4. **The flesh** (`flesh.rs`): 12 slices of 5 by 5 nodes, with elastic cells between them. The core of each slice is where the spine is. It has no motion of its own. Only the jelly around it swings. A slice that is too thin for that, as the root of a tail, is all core.
5. **It is tuned like a bell** (`measure` in `flesh.ts`). Each kind is struck once before anybody plays, and made harder or softer until it swings by the clock. It is so thick that this goes to and fro two or three times; since thickness takes more of what is quicker, all that is quicker is gone at once.
6. **Two that touch** push each other with a soft force that comes out of all slices that are near. No point is ever moved by hand, or one sees it.
7. **In and out.** Whom the solver takes or leaves goes over within 0.3 s from the way in which it bends by itself (`swims.glsl`) to what the solver makes of it (`Solved.shows`). Somebody else who suddenly holds a spine, or a spine that is let go, fades too (`beside`).
8. **The mouth and the eyes** (`face.ts`, `mouth.glsl`). `Mine` decides what your face does: it opens the mouth so many seconds before the rules give you a meal, and the meal is drawn before the lips, in between them and then down. Open, the ring of lips stands in the world by itself (`Body.mouthAt`), so that no wobble of the flesh ever turns it over. A kind has such a mouth when its form has `mouth()`; all others roll up their nose as before.

| Check | What it says |
|---|---|
| `node scripts/calm.mjs` | How much of each sort of body swings how quickly, in pixels, and how far a place jumps in one picture. Part of `npm run check` |
| `tests/jelly.test.ts` | After a gulp and a bump it does swing: by its clock, far enough, two or three times |
| `node bench/swings.ts shark 5` | One body struck, without a page |
| `node bench/spine.ts you 1 3` | One spine that swims, without a page |
| `node scripts/strip.mjs hunts` | Every single picture of somebody in the game, from close by |
