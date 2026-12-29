# How a sea is told as data
A sea is one file in `src/seas`. It names its places, its great fish and its look. The rules, the picture and the water read that and nothing else. Types: `Sea`, `Place`, `Lives`, `SeaLook` in [contract.ts](../src/contract.ts). The best example: [tide-pool.ts](../src/seas/tide-pool.ts).

## Sizes
One unit is as wide as you are when a sea begins. `scale` of a sea says the rest: `start` and `end` are how wide you are as a part of the shorter side of the picture, when it begins and when its great fish fits, and `grows` is how far the picture goes back then. The picture is `1 / start` units high, 14 in the Tide Pool and 11 in the Coral Garden, and stays so. An upright page sees twice as much. Every kind has one true size through the whole game: in the next sea it is divided by `grows`. The great fish is `great(scale)` wide. `end / start` times 1.07 has to stay below `grows`, or you would be larger before the level up than after it: after the first level that is 0.09, 0.1674 and 1.95.

## A place
| Field | What it says |
|---|---|
| `from` | From this width of yours on. The first one begins with 0 |
| `least` | You never get narrower than this here |
| `tall` | How high the water stands. A low one keeps the ground in sight, so what stands there is seen. 16 is a little more than one picture |
| `lives` | Who comes, see below |
| `fears` | The one hunter of this place. It never looks like food here. In the next place it comes by itself as food, as large as it was: do not write it there |
| `shadow` | Whose shadow passes far away. The great fish itself comes only in the last place, and rests there once it fits (`giant` of the sea: `kind`, `name` as one says it, `width`, `half`) |
| `rests`, `once` | Seconds without a hunter after you were caught. Until second `once` of a run you are caught only once |
| `hunters` | So many of its hunter are about at a time. Only one goes for you at once |
| `meets` | Seconds after the crossing until its hunter comes. Without it that is soon |
| `calm` | So many times as long as usual a hunter waits between two rushes |
| `feeds` | How much a meal gives. With this one sets how long a place lasts |
| `ground` | `weed`: how many stretches of 5.5 units have some, 0 to 1. `blades`: up to so many in one. `high`: times 9.5 units. `near`: how many stand in front. `stones`, `rocks`: small ones each 9 units, large ones each 47. `pairs`: two large ones each 24 units, with a home behind them. `corals`: how many of the stones are corals. Roofs are no part of it: whatever of the look is in `SOLIDS` (docs/lands.md) has room below it. Hunters and large ones never get in there, and nobody hunts you. You get in as long as you are at most 1.08 times as wide as the room that one sees. `groves`: how many stretches of 20 units have a grove, 2.6 to 3.8 units to both sides of its middle (`grovesIn` in ground.ts). Whoever is calm between its stems is out of sight, whoever darts is not. `Truth.shade`, 0 to 1, says how far, for the look |
| `look` | Whatever is different here from the look of the sea |

A place ends where its hunter fits into you: `from` of the next one is the width of the hunter divided by 0.83.

## The look
`water` high, middle and low, `ground`, `light`, four `hills`, two `weed`, `sky` and `clouds` over the water, `fizz` 0 to 1, `terraces` 0 to 1, `beams` (1 as usual, 2.4 in the blue). Colours are red, green and blue from 0 to 1, as they are seen. The light goes over softly, in about 2 s, as you swim into the next place. Weed and stones do not change while one sees them: the next place begins 9 units beyond the picture.

## Who lives there
`kind` (a file in `src/looks`; without one another kind stands in, see `STANDS` in shapes.ts), `sizes`, `shoal`, `often`, `flees` 0 to 1, `half` (from its middle to its tail, in its widths), `hunts`, `eats` (whom besides you), `blows` (how much wider it gets for a rush), `later` (what is different when it is food), `stands` (it stands upright, its nose up by this angle, and is swallowed from below), and one `habit`:

| Habit | What one sees |
|---|---|
| `drifts` | Hangs in a cloud, the water carries it |
| `hops` | Leaps along the ground, into the weed when it startles |
| `schools` | Close together, all one way, apart when somebody comes |
| `peeks` | Looks out from behind a pair of stones, draws back. Needs `pairs` |
| `lurks` | Alone, slow, low over the ground |
| `patrols` | To and fro through the picture |
| `glides` | One stroke, then a long way without |

## From one sea to the next
`handsOn` ([hands-on.ts](../src/seas/hands-on.ts)) does this by itself. Whoever lived in the last place of a sea is in all places of the next one too, at its true size, and the great fish several at a time from the first second on. How much of it comes is `FADES`: all, half, a few, none. Whoever is in the picture at the level up stays there.

## To look at it
`?depth=1` begins in the second sea, `?width=2.4` larger, `?seed=7` the same each time. `sh scripts/places.sh` plays with four hands and tells for each place how long it lasts, who is on the screen, how often one is caught and the longest time without food. `node scripts/later.mjs` shows the same one as hunter and as food.
