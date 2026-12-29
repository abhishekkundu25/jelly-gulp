# The looks: how the picture is made
`src/looks` draws, `src/picture` says in which order and with which numbers. `node scripts/still.mjs`, `sign.mjs` and `looks-cost.mjs` use the bench (`bench/looks.html`), `scripts/sheet.mjs` the game.

1. **Net** (512 x 512, a tile): the light on the ground of a pool, worked out from waves. It lies on the ground, the hills, the crystals, the weed and everybody's back.
2. **Glow** (an eighth): the light that each one throws around it, and what the large ones take away.
3. **Behind** (half): water, surface from below, hills, the giant's shadow between them, the ground. Every jelly bends this picture.
4. **Rays** (a quarter): shafts of light, laid over all in the end.
5. **Wet** (half): thick juice in the water. `Shown.clouds` are spots: `place` is x and y beside the middle of the view, how large, and a number of its own; `dye` is the colour as it is seen, and how much of it there is (0.3 to 0.9). They add up in a small picture, and where there is more than `SKIN` (burst.frag.glsl) it is one glossy body, which mixes the colours. Whoever has better drops gives them here; between 50 and some thousand are fine.
6. **The page**: behind, weed, rock candy, creatures (the larger ones first, then the many), juice, you, your meals, whoever has you in its belly, the few low blades of weed that are near, drops and bubbles, rays. Nobody has a depth; edges are smooth by themselves.

- **Shape**: `form.ts` makes skins, petals, strings and eyes. A kind is one file and one line in `shapes.ts`.
- **Sign**: gold food has a lamp in it that breathes, dim is as light as the water and has no wet lights, large is as dark as blackberries with a cold rim and a violet heart. It is told in light as well as in colour.
- **Pattern** (`uDrift`): hills, net and shafts are counted on from picture to picture and grow with the view to the power of 0.62, so no change of numbers moves them. Ground, weed and candy stand in the numbers of the sea, and grow in within a second or two after `arrived`.
- **Juice in you** (`juice.ts`, `juice.glsl`): a level that stays with its weight and sloshes, two long waves, and at most six colours that have come in and curl into each other. The fish itself does not change by it: clear above the juice, and the coral heart is the warmest thing in all of it.
- **Lights of a moment** (`flash.ts`): gulp, feast, knock, sip, burst, sock. While `Truth.pace` is near 0 all that is wet flashes.
- **Red is never a smoke.** Juice in the water has a skin and three colours or more, or a burst looks like blood.
