import type { KindId } from "../contract.ts";

/**
 * A bar that nobody gets through, round at its ends: from here to there along the ground, how high its middle is, and half as thick as it is. All in heights of the thing
 * it belongs to, with its foot in the middle; of one that hangs, from the surface, so what is below that is less than 0. A bar may as well be a wall: then it is narrow and thick.
 */
export interface Bar { readonly from: number; readonly to: number; readonly y: number; readonly half: number; /** Below it the small are safe: no hunter and nobody large gets in there. */ readonly shelters?: boolean; /** So high is the room below it, where that is a cave and does not go down to the ground. */ readonly room?: number }
/** A wall at a place, from here up to there. */
const wall = (x: number, low: number, high: number, half = 0.022): Bar => ({ from: x - half, to: x + half, y: 0.5 * (low + high), half: 0.5 * (high - low) });
const deck = (from: number, to: number, y: number): Bar => ({ from, to, y, half: 0.022 });
/** The ends of a cabin: boards with two windows between them, one below and one above its middle deck. */
const ends = [-0.97, 0.97].flatMap((x) => [wall(x, -0.10, 0.10), wall(x, 0.36, 0.60), wall(x, 0.86, 0.99)]);
/** The caves of a wall of the trench, from below to above, and how high one is: no more than you just fit into, and nobody who hunts there. */
const CAVES = [0.11, 0.27, 0.45, 0.63, 0.81], CAVE = 0.066;
const crag: readonly Bar[] = [-0.05, ...CAVES.map((y) => y + CAVE)].map((low, i) => { const high = CAVES[i] ?? 1; return { from: -0.10, to: 0.10, y: 0.5 * (low + high), half: 0.5 * (high - low), ...(i && { shelters: true, room: CAVE }) }; });
/**
 * What is solid of the things that stand around: roofs, decks, walls and ice. Between the ground and the lower side of a bar that shelters there is room for
 * whoever is lower than that. Feet, fans, arches and all else stand behind everybody, one swims past before them. As one sees it in src/looks/lands.
 */
export const SOLIDS: Readonly<Record<KindId, readonly Bar[]>> = {
  table: [{ from: -1.38, to: 1.38, y: 0.865, half: 0.10, shelters: true }],
  hollow: [{ from: -1.02, to: 1.02, y: 0.74, half: 0.26, shelters: true }],
  // Ice on the water, a fifth of it above that. One slides along its smooth lower side.
  floe: [{ from: -2.45, to: 2.45, y: -0.30, half: 0.50 }],
  // A wall of the trench with caves that go through it: the small are safe in there.
  crag,
  // A room of the wreck, twice as long as high: a middle deck with a hatch, a broken upper one, and ends with windows.
  cabin: [...ends, deck(-0.97, -0.24, 0.48), deck(0.24, 0.97, 0.48), deck(-0.97, -0.42, 0.985), deck(0.08, 0.97, 0.985)],
};
/** How much room there is under the roof of one that is so high. */
export const roomUnder = (kind: KindId, high: number): number => { const bar = SOLIDS[kind]?.find(({ shelters }) => shelters); return bar ? high * (bar.y - bar.half) : Infinity; };
