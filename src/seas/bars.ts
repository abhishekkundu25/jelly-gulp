import type { KindId } from "../contract.ts";
import type { Bar } from "./solids.ts";

/** A wall at a place, from here up to there. */
const wall = (x: number, low: number, high: number, half = 0.022): Bar => ({ from: x - half, to: x + half, y: 0.5 * (low + high), half: 0.5 * (high - low) });
const deck = (from: number, to: number, y: number): Bar => ({ from, to, y, half: 0.022 });
/** The ends of a cabin: boards with two windows between them, one below and one above its middle deck. */
const ends = [-0.97, 0.97].flatMap((x) => [wall(x, -0.10, 0.10), wall(x, 0.36, 0.60), wall(x, 0.86, 0.99)]);
/**
 * What is solid of the things that stand around: roofs, decks, walls and ice. Between the ground and the lower side of a bar that shelters there is room for
 * whoever is lower than that. Feet, fans, arches and all else stand behind everybody, one swims past before them. As one sees it in src/looks/lands.
 */
export const BARS: Readonly<Record<KindId, readonly Bar[]>> = {
  table: [{ from: -1.38, to: 1.38, y: 0.865, half: 0.10, shelters: true }],
  hollow: [{ from: -1.02, to: 1.02, y: 0.74, half: 0.26, shelters: true }],
  // Ice on the water, a fifth of it above that. One slides along its smooth lower side.
  floe: [{ from: -2.45, to: 2.45, y: -0.30, half: 0.50 }],
  // A wall of the trench from the ground out of the water, with two caves through it. On a tall picture the water is higher too: it goes up as high as twice of itself.
  wall: [{ from: -0.25, to: 0.25, y: 0.08, half: 0.08 }, { from: -0.25, to: 0.25, y: 0.44, half: 0.12 }, { from: -0.25, to: 0.25, y: 1.36, half: 0.64 }],
  // A room of the wreck, twice as long as high: a middle deck with a hatch, a broken upper one, and ends with windows.
  cabin: [...ends, deck(-0.97, -0.24, 0.48), deck(0.24, 0.97, 0.48), deck(-0.97, -0.42, 0.985), deck(0.08, 0.97, 0.985)],
};
