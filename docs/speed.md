# Speed: what the other games have proven, and who takes it in
Out of Jelly Snake 0.5.0, Pudding Panic 0.3.0 and Jelly Lab (its own drawing layer), each measured there. **Here**: yes, no, or part. **Who** as in [frame.md](frame.md).

## Aims
Graphics 5 ms at 1440 x 900 double and 4 ms at 390 x 844 triple, at the dearest moment. Script 4 ms, and under 16 ms on a processor four times slower. No single script over 8 ms, also when a sea changes. First load at most 145 kB, up to the first picture. Nothing of the look may be lost to the eye.

`node scripts/late.mjs webkit` plays in real time and finds the pictures that come late. `node scripts/budget.mjs` plays a run, holds all of that and names the dearest and the late pictures. `node scripts/compare.mjs <commit> now --look` plays the same run in two versions: every point of the picture, and the time of both in turns. **Whoever changes a shader or a solver runs it before a merge.**

## The list
| What | Won there | Here | Who |
|---|---|---|---|
| **Solver** in single precision, four cells at once, 7 steps a picture | twice as quick for a cell as the lab's | yes: eight bodies 0.5 ms | |
| Skin bent in the vertex shader, only the nodes sent | the skin was half as dear again as the solver | yes for the rows of today; keep it so | water, looks |
| **Flying juice** by fours, blocks of air passed over, one juice near: its colour known at once | 9 % and more of the skin, 10 % in all | yes: `native/juice` ([juice.md](juice.md)). Its skin is not needed, the looks melt the drops on the chip | |
| Inner juice as shallow water along the spine | 0.04 ms for a fish | another one, seen from the side | |
| What nobody sees or what rests is not stepped, and its light stays | end of a round in the snake: phone -59 % | part: `rest`, a pause is drawn once | water: juice and solver only for who is near the picture |
| Drops into fresh memory of the chip | phone -23 to -28 % while something bursts | yes: phone -4 % | |
| Only the part of a list in use is sent | script -13 % at the end of a long snake | yes | |
| The chip is told only what has changed | a quarter less time to send | yes | |
| Soft light at half the size or less | phone -9 to -19 % | yes: sea at half, light at an eighth, shafts at a quarter | |
| **What is soft and large at a quarter** (the inside of the pudding) | desktop -9 to -17 % | yes: juice in the water is one body at half the size | |
| Hidden points not worked out: no `discard`, no blending for what covers much | 5 to 7 %, and more the more lies in a row | no: nobody has a depth, all are laid over each other | looks, speed: to be tried |
| Fewer triangles where a picture has fewer points | phone 10 to 13 % | no, but here edges are not made smooth by many points, so it may win little | speed: to be tried |
| Each kind of shader once for all, nothing changed between | 2 to 6 % | yes: many of a kind in one go | |
| Light asked only where jelly is | phone -30 % | does not fit: each jelly here works out its own light | |
| Bright things through one soft picture instead of six | 1 to 2 % | does not fit: there is no bloom | |
| Vanilla from a small map | 3 to 12 % | does not fit. The same thought: the grains of sugar and the dust are worked out for each point of the page | looks, if it is ever dear |
| Few programs, shared parts of shaders | 29 to 25 to compile | yes, by their text | |
| Shaders and modules without notes, modules as letters | 144 to 125 kB | shaders yes, modules when they come (`embed.mjs`) | water |
| **Shapes and shaders made beforehand**, a little in each picture, and once rehearsed | no late picture | yes, all of it once before the first picture (`prepare` in src/main.ts), and a hidden burst. **Whoever adds a shader or a layer gives it a `prepare` too** | |
| The next world in a file of its own, loaded when it is near | 6 kB each later | not needed yet | game, from the third sea |
| Sound once the game can be played | 4 kB later | no sound yet | game |
| Pace: less sharp before pictures come late | | yes | |
| Rest after ten seconds without a touch | half of the work there | yes | |

## Found here
| What | Won |
|---|---|
| Every shader used once before the first picture, a few at a time, each waited for | A new player's first picture stood still for 360 to 430 ms, now for some 20 |
| Shapes, what the solver knows of each kind, and a hidden burst made there too | Longest script of a picture 13 to 5 ms, on a slow processor 56 to 12 to 16 |
| A burst throws its drops in the module and not in the script | Its first time on a slow processor 10 to 3 ms |
| Where a shard has no skin left is known after eight cells and not after 27, and farther cells are ruled out side by side | In a belly 16 %, in a burst 13 %: when the giant bursts 6.8 to 4.7 ms |

Tried here in vain: the height of the juice in you worked out once on a map and not eighteen times for each point (same picture, not a hundredth less), a skin of triangles around flying juice (three times the script, 20 kB more), cracks from eight cells only (one sees them jump).

**Waste.** Each picture leaves some 280 kB behind (lists and small objects made anew, most of all in `looks/draw.ts` and `body/body.ts`). The browser clears that away in one go of 4 ms now and then, 17 on a processor four times slower. Whoever writes something that runs in each picture keeps its lists.

**Our machines remember shaders.** What a new player sees is only seen with shaders that nobody has compiled yet: `budget.mjs` does that by itself, `late.mjs --new` in real time.

**Dearest now**: the pull back, when you fill the picture. 1.0 ms of it is the juice in you, 0.7 the light in the jelly, 0.8 the fins, 0.6 each the heart with the air in you and what is wet, 1.9 the sea.

## Not to be tried again
Each of these was built and measured in one of the three, and lost.
- Several smaller maps of light, or maps that say where no light is. A texture that looks for light: twice as dear.
- Half the points for smooth edges, or a coarser skin around drops: one sees it.
- Shorter formulas for the light in a jelly, a shader for each kind: 0 to 3 %, within the scatter. **Only fewer points help, not cheaper ones.**
- The colour of juice in a small picture: 1 to 9 % dearer unless all is flooded, and lines between two juices get steps.
- The first pass for depth, or things drawn by themselves and laid over the picture: up to 18 % dearer.
- Another optimizer for the modules: less to load, as much more to work.
- The stopwatch of the chip (`EXT_disjoint_timer_query`): it was wrong by a third. Only the clock counts, each picture waited for.

## Open between two lessons
The snake had single pictures of 160 ms from new buffers at the end of a long round. Pudding Panic takes new ones for each picture and won by it. Which is right here is measured before it is built.

What a phone taught us (an iPhone 15, 0.1.1, where the picture stood still for up to 5.8 s):

- A phone has room for some 100,000 arguments in one call, a computer for 700,000. A list whose length nobody knows is never spread into a call.
- Whatever fails, fails alone (`src/guard.ts`): a creature that cannot think leaves the sea, one that cannot be drawn is left out, and water, bodies, finds, sound and words each fail by themselves. Each fault is told once.
- `node scripts/small.mjs` plays all levels, all finds and the fight in WebKit with the room of a phone.
- A shape goes to the chip once, whichever way it looks, and one part of it with each picture.
- A phone gets warm. When 9 of the last 120 pictures are late the picture gets a quarter fewer points (`src/picture/pace.ts`), which nobody sees side by side, and never while something great goes on. It tries to be sharper after a good minute. Late is measured by the rhythm of the screen: 30 regular pictures a second are not late. They may be all that a weak phone can do, so that is tried once with two steps down: when they do not come clearly quicker the phone saves its battery, and is sharp again.
