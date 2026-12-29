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

## The giants of the last levels
Each is a file of its own in `src/looks/deep`, which exports `kind`, and a line in `LATER` in `shapes.ts`. None of it is in the first load: `gulp.expect(["blue", "calf", "ship"])` in `main.ts` fetches them while the level before is played, and makes them ready one piece for each picture. Until somebody is there it looks like a gummy fish.

| Kind | Level | Width in units | From its middle to its tail, in widths (`half`) |
|---|---|---|---|
| `blue`, a whale | 9 great fish, 10 ordinary, 11 food | 3.0; 1.5 to 1.8; 0.8 to 0.9 | 2.1 |
| `calf`, its young | 10 | 0.8 to 1.2 | 1.8 |
| `ship` of gingerbread, sails with its keel in the water | 10 | 0.8 | 1.5 |
| `submarine` of boiled sugar | 10 | 1.2 | 1.4 |
| `serpent` | 10 great fish | 3.6 | 1.7 |
| `squid` | 10 hunter, 11 great fish | 1.3 to 1.8; 3.6 | 2.0 |
| `kraken` | 12 great fish | 5.0 | 0.9 |

- `limb.ts` makes whatever is long and round: arms, whiskers, masts. `veil` in `form.ts` is a fin on any bent line, such as the mane.
- `arms` of a kind: from where on it has arms, how far they open and close with its beat, and how far each waves by itself (`reaches` in `swims.glsl`, for the solved ones too).
- `lamp` with a `turn`: a row of lights through which light runs.
- `keeps` and `light` of a kind: how much of its own colours it keeps while it is larger than you.
- Where one can begin with somebody large it is honey (`tail` in `creature.frag.glsl`), however dark it is otherwise. It must not become pale: pale and warm looks like skin.
- `node scripts/board.mjs`: several of them on one picture. `node scripts/shadows.mjs`: as shadows. `node scripts/giants.mjs <swims|eaten|sock|hunts> <kind> <width>`: in the game. `node scripts/giants-cost.mjs`: what they cost.
