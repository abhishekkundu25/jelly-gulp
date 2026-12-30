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
- **What you take from a great fish has its colour**: while it melts its light runs through you (`uTide`), and the new part keeps it: Curly Crest three curls in the coral of the seahorse, Shell Back shields in the green of the turtle (`gift`). What both forms have goes over into the other and is never folded, and its colour flows with it. Whoever has no `light` gives that of its juice.
- **A great form takes its time** (`lasts` in `src/contract.ts`: Veil, Moon, King and Crown): the picture stays near until its fins have opened, and only then goes back. Veil has the rose of its own and a rim in the mint of the crocodile, King a rim in the lime of the sea serpent. No form begins much smaller than the one before it was (`young`).
- **`Bodies.self`** tells which form, how far grown up in it, and how far gone over into the next. A young one has shorter fins, larger eyes and a shorter trunk.
- **`self.ts`** makes the shape: two of them with the same points, and between them each point goes at its own time. From a form to the next both shapes have the fins of both, folded into their feet or open. They are made long before, one at a time.
- **The change** (`EVOLVES` in `src/body/face.ts`): the light of what you have swallowed rises out of your belly like a tide, through your body and into your fins, while you are still large on the page. The new fins are half open before the old ones begin to fold.
- **A new place** is a step of growing up, as much as all the meals in it, and a weaker light runs through you.
- **The solver** has a skin for each form, and goes over from one to the other (`between` in `src/body/skin.ts`).
- To look at them: `node scripts/still.mjs forms desk forms`, and `formsFlat`, `formsYoung`, `formsBeside`.

## What comes when
Before the first picture only those are made ready whom one meets at once: yourself, and who lives in the place where one begins (`startsWith` in `src/ready.ts`, held by `tests/ready.test.ts`). From the first meal on all others come in the order in which one meets them, one sea ahead: fetched, measured (`measures` in `src/body/flesh.ts`) and drawn once where nobody sees it, in small pieces, about a millisecond with each picture. The rules let nobody into the water who is not ready (`knows`) and send somebody else.

The page itself is five files: the loading screen, `rules`, `looks`, `bodies` and `index`, 147 kB packed at most (`scripts/budget.mjs`). All else is fetched right after the first picture: the table of later kinds (`kinds.ts`), seas and rules from the second level on (`parts.later`, `src/rules/parts.ts`), currents and jets with their shaders (`src/water/layer-later.ts`), hints of single levels (`src/page/only.ts`). A run that goes on in a later level waits for them. **Whoever adds something for one level puts it there.**

## The kinds of the first eight levels
Puffer, silver and carp belong to the first level and are in the first load. The others are in `LATER` in `shapes.ts` like the giants below: a file of its own that exports `kind`, fetched while the level before is played: `main.ts` asks for everybody in `lives` and for the great fish of the next sea by itself.

| Kind | Level | From its middle to its tail, in widths (`half`) | What is its own |
|---|---|---|---|
| `puffer` | 1, the first hunter | 0.4 | `puffs`: winding up it is a ball 1.42 times as high, and rushing it lets go of that |
| `carp` | 1 | 1.4 | scales of light, two barbels |
| `seahorse` | 2 | 0.92 | `stands: 1.36` has to be in the data of the sea too: the rules keep it upright, and it is swallowed from below |
| `lionfish` | 2, the first hunter | 0.85 | `fans`: its fins lie folded and open as it winds up. It is modelled with open ones |
| `barracuda` | 2, the great hunter | 1.6 | a row of lights that fills from its tail to its head as it winds up (`lamp` with a `turn` below 0) |
| `turtle` | 3 | 0.95 | a dome with shields of light, paddles that row |
| `silver` | shoals of the open water | 1.9 | 1,600 corners, for many at once |
| `narwhal` | 5 | 1.6 | a horn of twisted sugar, round at its end |
| `manta` | 6 | 0.9 | one skin from wing to wing, which hangs more and more loosely (`Loosely` in `form.ts`) |
| `sunfish` | 8 | 0.5 | a moon with soft lights on it |
| `cloak` | 3, the first hunter | 1.2 | a leaf until it opens its cloak (`fans`) |
| `leopard` | 3, the great hunter | 1.6, `thick` 0.29 | warm spots of light |
| `newt` | 4, the first hunter | 1.3 | a collar of gills (`fans`) |
| `pike` | 4, the great hunter | 1.7, `thick` 0.28 | bubbles in its body, lights that fill |
| `croc` | 4 | 1.3 | strings of soda whose light climbs |
| `snowfin` | 5, food | 0.92 | 1,500 corners |
| `seal` | 5, the first hunter | 1.35 | its hood is a bubble of its own skin that folds: sugar below 0 says so |
| `frostback` | 5, the great hunter | 1.4 | frost on its back |
| `coin` | 6, food | 0.53 | 1,700 corners |
| `octopus` | 6, the first hunter | 0.5 | `hides`: gingerbread until it opens its web, then as dark as the others |
| `moray` | 6, the great hunter | 2.2, `thick` 0.24 | lit windows along its side |
| `sailfish` | 7, the first hunter | 1.2 | a sail (`fans`) |
| `hammerhead` | 7, the great hunter | 1.7, `thick` 0.30 | its head is tipped to whoever looks |

- **Mouths**: `mouth(skin, { fits: true, ... })` lays the closed line on the skin as it really is. Open, a hunter's mouth is half as high as its head at most (`opening` in `src/body/skin.ts`), sits low in front, and glows in its own light. Only the trunk runs out into its lips: a hammer or a hood stays as it is, and a beak (`sugar: -2`) lifts a little. `node scripts/swallowed.mjs <kind:width:half:blows>` shows how one goes in: to the lips, through them, and down as a bulge. Whoever has no `heart` has a mouth that glows in the `light` of its fins, softened. One that `puffs` has its lips as low as its mouth is on the skin.
- **`night`**: how much of red, green and blue the dark jelly of a hunter swallows. Without it a hunter is as violet as blackberries; each great hunter has a night of its own, so that nobody takes one for another in a hurry.
- **`keeps`**: how much of its colour a great fish keeps although it is larger than you. Only its rim is cold then. **`light`** is the light in its middle, and its fins and its milk have it too, or blue water would make gold green and coral grey.
- **Paint with soft functions.** A colour that jumps between two corners has a ragged edge. Lights of scales and shields are `smooth`, and the skin over them stays even: relief breaks its reflections.
- **Two equal eyes, far enough out** that they do not touch when it looks a little to the viewer. In fright each gets half as large again as it is, whoever it belongs to. `node scripts/faces.mjs [kinds]` shows all heads beside each other, equally large: calm, in fright, and as somebody larger than you.
- To look at one: `node scripts/outlines.mjs` puts all outlines on one picture, `node scripts/kind.mjs <kind> <width> [hunts|swims|giant]` shows it in the game, `node scripts/still.mjs <name> desk beside <kind>:<width>:<sign>:<juice> 8` beside you.

## The giants of the last levels
Each is a file of its own in `src/looks/deep`, which exports `kind`, and a line in `LATER` in `shapes.ts`. None of it is in the first load: `gulp.ready.meets(["blue", "calf", "ship"])` in `main.ts` fetches them while the level before is played, and makes them ready one piece for each picture. Until somebody is there it looks like a gummy fish.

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

## The kinds of levels 8 to 11, and the kraken's arms
Files of their own in `src/looks/deep`, each with a line in `LATER`. `node scripts/deep.mjs <name> <columns> <kind:land:width:sign:tall> ...` shows them in the light of their own level.

| Kind | Level | Width | `half` | Its habit, and what is its own |
|---|---|---|---|---|
| `lantern` | 8, food | 0.45 to 0.6 | 0.6 | a bulb of light with wings; 1,700 corners |
| `angler` | 8, first hunter | 1.1, `blows` 1.36 | 0.6 | `lure`: a lantern hangs on its rod. The picture draws a real one there, so nobody can tell it from the others. `bring` fetches that along |
| `ribbon` | 8, great hunter | 2.45 | 2.5 | a crown of plumes, lights that run through it |
| `tuna` | 9, food | 0.45 to 0.6 | 1.4 | shoals that hurry by; 2,000 corners |
| `queen` | 9, first hunter | 1.1, `blows` 1.36 | 1.1 | `fans`: she opens her gown |
| `orca` | 9, great hunter | 2.45 | 1.15 | blackcurrant and vanilla |
| `squid`, young | 10, first hunter | 1.1, `blows` 1.36 | 2.0 | `spreads`: its arms open like a flower |
| `ancient` | 10, great hunter | 2.45 | 1.1 | embers in its gills |
| `glowworm` | 11, food | 0.45 to 0.6 | 0.9 | drops of light on threads; 2,400 corners |
| `nautilus` | 11, first hunter | 1.1, `blows` 1.36 | 0.7 | `fans`: a hood and arms come out of its shell |
| `dragon` | 11, great hunter | 2.45 | 1.8 | whiskers of light |
| `arm` | 12 | 1.9, about 21 long | 5.6 | `rolls`: its tip rolls up by its mood. Its root is always beyond the picture |
| `tip` | 12, the meal | 0.5 | 0.3 | what one has bitten off |

- **`lamp` with a `turn` of 2** is a bulb: bright by itself, without an edge.
- **An arm of the kraken** is a creature of its own, its nose is the tip. The same wine-black liquorice as the kraken, always in soft bends, with a row of ember lights that fills towards the tip as it winds up. `winds`: it rolls up with `part`. `rushes`: it stretches out. `sleepy`: it lies there with only its tip curled, and with `bitten: "ahead"` that tip is golden, only then. `arms: 0`: the same arm without its tip. How the fight goes: [kraken.md](kraken.md).
- **When an arm has you** (`gripped` and `winds` in `src/body/hunted.ts`, `winds` in `solved.vert.glsl`): its tip goes round your waist in depth within 0.2 s, about one and a half times, so the arm is drawn twice, the half behind you and the half before you. You are thin there and bulge on both sides (`FEEL.grip`), your eyes are shut, it squeezes twice, and you wriggle. It costs no program of its own. Then it flings you up and away from the face of the kraken (`flings` in `src/rules/kraken.ts`): flatter just below the surface, and never into a wall.
- **The kraken** draws as many arms as `arms` says, 7 without it (`limbs`), and its ember is brighter with each that is gone. `bring(["kraken"])` fetches `arm` and `tip` too.
- **A hunter never glows like honey**, or it looks like food.
- No mouth opens wider than the head it is in (`throat` in `src/body/body.ts`).

## Darkness, currents and the song

- **Dark** (`src/rules/dark.ts`, level 8 and a little in level 11): `truth.dark` tells how dark it is and all that glows. Their light is drawn small into `uLamps`; `inDark` in `common.glsl` shows what is in it as it is, and all else as a shade, a little darker than the water and never black. Lamps and eyes are always seen. There is one light around you, that of `dark`.
- **The angler's lure** hangs among real lanterns. It swings on its rod and does not drift. Who bites it sees the angler for half a second. Then it draws back three times as fast as other hunters, and its rush turns little and lasts no longer for a dash: whoever is off at once gets away, whoever stays is caught.
- **Currents** (`src/rules/currents.ts`, level 9): threads of light that run along `lineAt`, and fine bubbles in them. They come and go softly.
- **The song**: three rings from where the whale is. From far away they are bent as if it were near, so that one sees from which side they come. A ring keeps the place where it began.
- `node scripts/seen.mjs` looks at you in the dark by nothing but your own light. `node scripts/late.mjs --depth 7` plays from level 8 on.

## Hunters and you, beside what the rules say

`src/body/hunted.ts` and `src/looks/shoals.ts` only draw: who escapes and who is caught, and where food can be bitten, is as the rules have it. Both files are fetched while one plays the first place.

- **Caught**: through its lips, tail first when you flee from it, and head first when you swim straight at it. `Bodies.aside.gate` tells where those are as they are drawn. First you are folded to them, before its cheek and whole; only then does the near lip hide you, as the half oval that one sees (`uGate`, `uGateHow`, `uEnds` in `solved.vert.glsl`), and what is in already is seen through the skin, which gets clear meanwhile. The last of you is drawn in before they shut. In there nothing of you gets out through the skin (`uRoom`).
- **Out again** (after `BELLY.long`): it swallows hard with its eyes shut and a bulge runs down, then its cheeks fill, you come up behind its lips, and it spits you out through them, head first, in 0.2 s. The rules have you outside from the first moment, so the hand steers; you are drawn at the lips and then nearer and nearer to where you are (`Bodies.aside.x`, `y`, `by`). What you lose comes out after you, in a bend to where the rules have it (`aside.spits`, in `src/water/layer.ts`). It shakes its head, and its mouth is a sour one for a moment. `node scripts/swallowed.mjs --out <kind:width:half:blows>` shows it.
- **Missed**: a hunter whose way does not lead to your middle is drawn aside of its way, always to one side, so that there is water between its head and you.
- **The lure**: the rod bows to your lips, the light stays there, the rod whips back. Until then its owner is hardly more than a shade.
- **Shoals**: small ones keep to rows and turn one after the other, the farther from you the later. Near your mouth each is where it is.
- `node scripts/clips.mjs 6,7,13,14` films all four (with commas).

