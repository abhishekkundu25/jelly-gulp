# The frame: who does what, and how it hangs together
`npm install`, `npm run dev` (http://localhost:5291; in another worktree `npx vite --port 5292 --strictPort` for `water`, 5293 for `looks`), `npm test`, `npx tsc --noEmit`. `node scripts/sheet.mjs name --to 6` prints what a hand of code sees (`URL=` for another port). Only through `scripts/silent.mjs`.

| | Whose | What |
|---|---|---|
| `src/contract.ts` | game | all that the parts tell each other. Whoever needs more there says so, and changes it on their branch in one small commit of its own |
| `src/rules`, `src/hand`, `src/seas`, `src/main.ts`, `src/page`, `tests` | game | what is true. Runs in Node, 120 steps a second, the same for the same seed |
| `src/body`, `native`, `src/water` | water | solved bodies, clouds of juice, bubbles, weed, how the water moves |
| `src/looks`, `src/picture` | looks | shapes and jelly of all creatures, light, ground and water behind them, the order of the passes |

## Large and small
- One unit is as wide as you are when a sea begins. `Truth.unit` is how many metres that is, for the number at the end only. In the step in which one arrives in the next sea all is divided by your width, and `unit` is so many times larger: no number ever grows.
- Nothing that goes to the chip is a place in the sea: take away `truth.view` first, in the script. `uSea` turns that into a place on the screen: `gl_Position.xy = (place - view) * uSea`. z towards the eye, there is no perspective.
- The sea goes on to both sides for ever, the ground is at y = 0 and the light at `sea.tall`. What stands on the ground (weed, stones) has to come out of its place and the seed, so that it is there again when one comes back.
- While the phase is `pulling` you swell to ten times your width, and then the view goes back by ten. All numbers are still those of the old sea, whose ground is the ground of the next one too: in the end it is a pool there, a fifth of the picture high. `truth.pull` says how large it still is (1 to about 1 / 10), `truth.next` is the sea that comes; in units of now it is `next.tall * you.width` high. With `arrived` the numbers change and the picture must not. `?width=3.9` shows it after a few seconds.

## What each part gives
- **Shape** (`shapeOf(kind)` in src/looks): a closed skin at rest, 1 high, heading to the right. The solver binds its lattice to it and gives the same points back, bent, around `x`, `y` in its own `unit` (`Bodies.solved`). Whoever is in that map is drawn from it, all others bend in the shader (`many.vert.glsl`).
- **Colour** is an index into the juices of the sea. `Creature.fit` says how the light on it is: gold for food, dim, deep and cool, or only the tail gold.
- **Water**: `createWater()` is numbers only. What it draws is a layer (`Layer`) of its own, made with the same `gpu` and shared uniforms, which src/picture/index.ts calls between the others.
- `gpu.copies(pass, mesh, count)` draws a shape many times, with `eachPlace`, `eachWay`, `eachLook`, `eachDye` for each.

## Plain stand-ins
Fish and bean (`src/looks/plain.ts`), their jelly, the water and the ground are only there so that something swims. Nothing of them has to stay.
