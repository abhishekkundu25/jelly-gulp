# The fight with the kraken

Level 12 has two places. In the first one eats, and the kraken passes only as a shadow. In the second, from a width of about 1.35 on, the fight begins. All of it is in `src/rules/kraken.ts`, with its numbers in `KRAKEN`.

## How it goes

- The kraken hangs at one side, 1.75 times as large as one can swallow. Nobody swims through it. It never attacks by itself, only its arms do.
- Five arms, one at a time: from the left, from above, slowly from below, with two feints, and the last one quickly. "Left" is the side opposite of the kraken.
- Each comes in, rolls up its tip for at least a second, reaches for where you are going to be, and lies there for 2.6 s with a golden tip. Gold is what one can bite.
- Bitten off: the tip is a meal, juice like that of black cherries flies about, the kraken flinches, its ember gets brighter, it draws back a little, and it gets smaller.
- It has got you: it fetches you with its mouth. The way out is that of every belly, but costs no pearl when one gets out by pressing. Whoever does not press loses one as anywhere.
- With each time that it gets you since your last bite the next arm is easier (`KRAKEN.mercy`).
- After the fifth it lets go of the last two, shrinks to what one can swallow, sinks to its bed, and is swallowed from behind.
- Whoever has lost all pearls begins the fight again, not the level.

## What it tells

- `arm` with `state` and how many are `left`: `comes`, `winds`, `reaches`, `misses`, `bitten`, `holds`, `ends`.
- `won` with size and time, once, as the kraken is swallowed. After it the usual `pull` still comes: what follows then is not decided here.

## What has to stay true (`tests/kraken.test.ts`)

- No arm gets hold of anybody who has not seen it for a second, with its tip rolled up for a second.
- At least two thirds of the curl are in the picture while it winds up, on narrow pages too. The curl lies behind the tip and beside it (`KRAKEN.arm.curls`). Where it comes in the edge glows (`flash.ts`).
- An arm that has shown itself reaches, wherever one swims. When it lies there it drifts along, so that one goes on seeing its gold.
- Nobody ever sees the root of an arm. The arm that one sees bends and lags behind the one of the rules by up to 4 units, so `KRAKEN.arm.hides` is 5.
- At least 7 of 10 get out of its belly at four presses a second.

`node tests/kraken.ts middle 20` plays it without pictures, `node scripts/fight.mjs middle 52` films it.
