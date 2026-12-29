# Bodies: what swings, and what does not
`src/body` makes the bodies, `native/src/flesh.rs` their flesh. `node native/build.mjs` compiles it.

1. **One clock** (`clock.ts`). How often a body swings by itself comes from its size alone: 2.8 swings a second for one of width 1, 1.4 for a shark 5 wide, 1.1 for the whale. All that is soft in it goes by that. Nothing in it may be quicker: what is quicker does not look like jelly but like trembling.
2. **A fish is a drop with a tail** (`body.ts`, `bendingOf`, `points` and `swims`). Its shape stays, and the jelly lives in it. The spine is given, not solved: the head points where the rules say, and the tail where the head pointed a little earlier, with one beat in it. A body bends where it is thin, so head and trunk are nearly stiff and the bend grows towards the root of the tail; its skin on the inner side never gets shorter than half. There is no spring in the spine, so it cannot ring: an earlier one was a chain of springs, and that flutters like a flag. A turn does not press it flat either.
3. **How it is flung about** comes from its middle as something heavy that the rules lead (`runs`), never from the difference of two pictures.
4. **The flesh** (`flesh.rs`): 12 slices of 5 by 5 nodes, with elastic cells between them. The core of each slice is where the spine is. It has no motion of its own. Only the jelly around it swings. A slice that is too thin for that, as the root of a tail, is all core.
5. **It is tuned like a bell** (`measure` in `flesh.ts`). Each kind is struck once before anybody plays, and made harder or softer until it swings by the clock. It is so thick that this goes to and fro two or three times; since thickness takes more of what is quicker, all that is quicker is gone at once.
6. **Two that touch** push each other with a soft force that comes out of all slices that are near. No point is ever moved by hand, or one sees it.
7. **In and out.** Whom the solver takes or leaves goes over within 0.3 s from the way in which it bends by itself (`swims.glsl`) to what the solver makes of it (`Solved.shows`). Somebody else who suddenly holds a spine, or a spine that is let go, fades too (`beside`).
8. **A usual meal** makes a small bulge that runs from mouth to belly, and the belly swings a little. Only a great one (`FEEL.great`) presses all of the body. Many quickly do not add up: each adds only what it is harder than what still swings. The outline of yours swings less than that of the others (`FLESH.yours`), since one looks at it all the time.
9. **The mouth and the eyes** (`face.ts`, `mouth.glsl`). `Mine` tells what your face does. The skin of the head runs out into the rim of the lips (`faces` and `opens` ask the same curve, `rimAt`, so there is no seam). Open, the mouth stands in the world by itself, so that no wobble of the flesh turns it over. A kind has such a mouth when its form has `mouth()`; all others roll up their nose as before.
10. **A gulp is one story** (`Gulp` in `face.ts`): pull, snap, bulge, pop, with its own times, quicker in a row. `Belly.goes` moves the meal by it. The snap is the beat: `Bodies.beats` tells `snap`, `pop` and `content` for the sound and the bubbles. You are seen to grow with the pop (`worn` in `index.ts`).

| Check | What it says |
|---|---|
| `node scripts/calm.mjs` | How much of each sort of body swings how quickly, in pixels, and how far a place jumps in one picture. Part of `npm run check` |
| `node scripts/shape.mjs` | Whether it still looks like a fish while it swims, turns and eats: longer than high, no corners, and how far its outline swings. Each scene has a page of its own and runs three times, since the swing also goes by where the tail is in its beat. What is not measured is red. Part of `npm run check` |
| `tests/jelly.test.ts` | After a gulp and a bump it does swing: by its clock, far enough, two or three times |
| `node bench/swings.ts shark 5` | One body struck, without a page |
| `node bench/spine.ts you 1 3` | One spine that swims, without a page |
| `node scripts/strip.mjs hunts` | Every single picture of somebody in the game, from close by |
