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

## What you are
You are the same fish in thirteen forms: plain, and one more after each great fish. A form is a record of numbers (`Look` in `src/looks/forms.ts`, those after the first in `later.ts`, which is fetched while one plays): the trunk, its fins as petals, what grows on it, its light and its patterns.

- **A great form has a light of its own**: Fry lilac, Veil rose, Moon silver blue, King violet, all with gold from the first great fish on. The body stays clear, since the juice in it tells what you have eaten. No form has less than the one before it.
- **`Bodies.self`** tells which form, how far grown up in it, and how far gone over into the next. A young one has shorter fins, larger eyes and a shorter trunk.
- **`self.ts`** makes the shape: two of them with the same points, and between them each point goes at its own time. From a form to the next both shapes have the fins of both, folded into their feet or open. They are made long before, one at a time.
- **The change** (`EVOLVES` in `src/body/face.ts`): the light of what you have swallowed rises out of your belly like a tide, through your body and into your fins, while you are still large on the page. The new fins are half open before the old ones begin to fold.
- **A new place** is a step of growing up, as much as all the meals in it, and a weaker light runs through you.
- **The solver** has a skin for each form, and goes over from one to the other (`between` in `src/body/skin.ts`).
- To look at them: `node scripts/still.mjs forms desk forms`, and `formsFlat`, `formsYoung`, `formsBeside`.

## What comes when
The page waits only for what the first place needs. All other kinds come while one plays, one sea ahead (`loadKinds` in `src/looks/shapes.ts`): `ahead.ts` has whoever comes later in the first sea and in the second one, `far.ts` the rest. **Whoever adds a kind puts it into one of these two**, and into a new one for the seas beyond. Each is measured and drawn once where nobody sees it, about a millisecond with each picture (`fresh` in `src/main.ts`). Whoever is not there yet looks like a gummy fish. The juice that flies about when somebody bursts comes the same way.
