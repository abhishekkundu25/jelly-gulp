# The places and what stands in them
`src/seas/lands.ts` holds how each of the twelve levels looks, `LANDS`, as a `SeaLook`: colours, light and `stands`. A sea or a place takes one as its `look`. `node scripts/moods.mjs` draws all of them on one sheet, in colour and in grey; `node scripts/moods.mjs 2 reef` only that one, larger.

## Rules
- No two neighbours alike: not in colour, not in how light they are, not in what one sees standing there. A child tells them apart in half a second, also in grey.
- You stand out in each. In warm and in pale water your rim gets dark (`isWarm`, `isPale` in draw.ts).
- Gold is for food alone. Nothing yellow or golden stands around, and no round golden lights.
- Large soft things are never rose or red: they look like a mouth or like skin. Rose is for small ones and for fans.

## What stands around
One `Stand` for each sort: `kind`, one may stand in each stretch of `each` units, as often as `often`, `high` units high, in one of `dyes`.

| Field | What it says |
|---|---|
| `far` | Only a shape in the water behind the near hills, 0 to 1: the more the farther, and the slower it goes by |
| `sways` | How far the water moves it, as a part of its height |
| `hangs` | From the surface down |
| `haze` | How much of the water lies before it |
| `sinks` | How much of its height lies in the ground, 0.03 as usual |
| `clears` | Nothing else stands so near to it, in its heights |
| `isEven` | One after the other in even steps, as the rooms of a ship are, or the pieces of a `range`: far mountains that go on from one piece into the next, in round valleys |
| `shines` | Light that it throws into the water and on whoever is near (`Shine`), only from near ones. With `takes` the colour stays pure: without it warm light on cool water gets the colour of skin |
| `drifts` | A far one that goes its way, so many units a second |
| `isBed` | The great fish rests there |
| `lifts` | So high above the ground it swims, or stands in a cave |

They are drawn in the order in which they are told, so the large ones come first. All comes out of the place alone (`standsIn`), so it is there again when one comes back. `rise` is how high the hills stand, `sparks` how much glows by itself in the dark, `storm` high waves, rain and a soft lightning about every seven seconds, which one sees below too. `snow` is sugar that sinks through the water, `aurora` northern lights in it, and at `floor` 0 there is no ground to be seen, it only gets deeper. Where little light comes from above (`light` below about a third) your own shines wide around you (`nightNow` in draw.ts).

A thing is a file in `src/looks/lands` with its foot at 0 and 1 high, and a line in `LATER` in shapes.ts. It is fetched a sea ahead (`ahead` in main.ts, `kindsIn`), and until it is there nothing stands in its place.

## Solid, and room for the small
`SOLIDS` in `src/seas/solids.ts` tells what nobody gets through: bars along the ground, in heights of the thing. Two have a roof that `shelters`: one sees at once who fits under it, and no hunter and nobody large gets in there.
- `table`: a flat plate on one foot, room below it for 0.76 of its height, 2.8 heights wide
- `hollow`: a rock of round corals with a dark hollow, open to the left and right, room for 0.48 of its height, 2 heights wide

The others only stand in everybody's way:
- `floe`: ice that `hangs` from the surface, 4.9 heights wide. A fifth of it is above the water, its smooth lower side is 0.8 of its height below, and one slides along that
- `cabin`: a room of the wreck, 1.94 heights wide, its foot on the ground. A middle deck at 0.48 with a hatch 0.48 wide in its middle, an upper one at 0.985 with a hole from -0.42 to 0.08, and at both ends walls with two windows, from 0.10 to 0.36 and from 0.60 to 0.86

- `wall`: the trench, from the ground to the waves, half as wide as high, with two caves through it. Who gets in there: `WALLS` in solids.ts

`Truth.cracks` says by the number of a thing (`Solid.id`) how far it is broken: above 0 its cracks are seen (`floecracked`: three pieces askew, with deep blue gaps), from 1 on it is gone, for the eye and for the rules.

The rules read just these (`solidsIn` in stands.ts), so what holds is what one sees. `roomUnder(kind, high)` gives the room in units. Feet, fans, arches and all else stand behind everybody. A stand with `isBed` is where the great fish lies down as soon as it fits, at the next one out of sight (`bedOf`). That of the Royal Seahorse is a `throne`: two tall fans, and between them a stalk with a loop for its tail, at 0.47 of its height. The narwhal lies between crystals on a `snowbed`, the manta in a `sailbed`, a hammock of wafer. The Lake Monster has a `shellbed`, an open scallop of mother of pearl, the sunfish a `moonbed`, a silver basin with a ring of lights. The whale lies in a `lotus`, a water lily with marshmallows in it, the serpent on the steps of a `templebed`, the squid in a `geode`, an agate that has opened, the kraken on pillows among the toys that it has collected (`toybed`). `node scripts/beds.mjs` shows them all with their fish.

## Finds that tell how small one is
1: an empty snail shell, a shell with a pearl. 2: a lost ring, a bottle with a letter in it, half sunk in the sand and longer than two of you. 3: a cup, a key. 4: a bucket, a drinking straw. 5: a sled, an ice skate. 6: a barrel, an anchor. 7: a rowing boat and a buoy, seen from below. 8: a street lamp that still burns, a small car. 9: a sailing boat and a bus. 10: great ships, and the wheel of a fair. 11: a small door in a cave. 12: a lighthouse no higher than you, and boats as small as toys. They are never golden.

## To look at it
`node scripts/lands.mjs 1 16 9`: the second sea in the game itself, a picture every 16 units. `node scripts/lands-cost.mjs coral reef`: what it costs.

## You are seen everywhere
`node scripts/seen.mjs`, part of the check: you at the top, in the middle and at the ground of every place and every land, and how far your outline is from the water around it. At least 8; in the blue it was 7.4 when that was said to be good. `.shots/seen.jpg` shows them all. Two things make that: the water is never pale (its upper colour stays below about 0.8 in its brightest part), and in pale water there is a soft shade around you, not light (`paleAt` in draw.ts).

`tests/solids.test.ts` holds what is solid and what is seen to the same outline.

While you hide (`Truth.shade`) it gets dim around you, in the deep colour of the sea itself (`SHADES` in cast.ts): much of it in a grove, and below a coral only a soft cool shade.
`node scripts/crossing.mjs`, part of the check, plays the way from sea 1 to 2 and from 2 to 3 as the game really runs, and holds that nothing in the picture is black.
`node scripts/levelend.mjs 1` films how a hand of code swallows the great fish of a level at its bed.

In a dark sea (`Truth.dark`) what stands near is only as clear as `lightAt` says, and its own lamps shine all the same. What `sways` leans with a current. Whatever is far goes by more slowly up and down as well, so that one still sees mountains from high above them.

Pictures from `lands.mjs` and numbers from `seen.mjs` after a merge: start the server on 5293 again first, or old and new modules stand side by side and the numbers are wrong.

`node scripts/tour.mjs 7 phone` plays a level by the real rules with a hand of code and lays its pictures on one sheet, `desk` or `phone`; it tells how long one saw nothing but water. `node scripts/glows.mjs` tells how much the gold light of food says in each land.

A second place takes from the first one of its sea whatever it does not say itself: so every look says all, by way of `DAY`. What grows up from the ground ends at the waves; only what `hangs` stands out of the water.

`node scripts/crossings.mjs phone` shows all the ways into the next sea, a row of pictures for each, and with `PLACES=1` those from the first place of a sea into its second. What reaches the waves (`REACHES` in src/looks/stands.ts: cliffs, walls, old stems, the rock of the lighthouse) never grows nor gets small, its end would be seen: it comes out of the water and goes back into it. Where the next sea has no ground all goes with the ground. What `hangs` stays at the surface as that rises.
