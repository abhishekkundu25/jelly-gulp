import type { Place, Sea, SeaLook, Truth } from "../contract.ts";
import { dice } from "../core.ts";

/** What a sea looks like at a place. */
const looks = new WeakMap<Place, SeaLook>();
export function lookIn(sea: Sea, place: number): SeaLook {
  const one = sea.places[place]!;
  let look = looks.get(one);
  if (!look) looks.set(one, (look = { ...sea.look, ...one.look }));
  return look;
}
type Where = Pick<Truth, "sea" | "place" | "borders">;
/** Which place stands here: that of your size, but for where you were when you outgrew an earlier one. */
export function placeAt({ place, borders }: Pick<Truth, "place" | "borders">, x: number): number {
  let at = place;
  for (; at > 0; at--) { const [from, to] = borders[at - 1]!; if (x < from || x > to) break; }
  return at;
}

/** The ground is not even. */
export const groundAt = (x: number): number => 0.9 + 0.35 * Math.sin(0.31 * x) + 0.2 * Math.sin(0.83 * x + 1);

/** A tuft of weed may stand in each stretch of the ground so wide. */
export const STRETCH = 5.5;
export interface Tuft { readonly x: number; readonly many: number; readonly large: number; readonly random: () => number }
export function tuftOf(sea: Sea, place: number, stretch: number): Tuft {
  const { weed, blades } = sea.places[place]!.ground, random = dice(sea.seed * 31 + stretch * 7), many = random() > weed ? 0 : 2 + Math.floor(random() * (blades - 1));
  return { x: (stretch + 0.2 + 0.6 * random()) * STRETCH, many, large: 0.55 + 0.75 * random(), random };
}

const some = (n: number): number => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };
export interface Stone { readonly x: number; readonly width: number; readonly lean: number; readonly of: "candy" | "coral" }
/** Two large stones side by side, and between and behind them somebody may be at home. */
const PAIR = 24;
export interface Home { readonly id: number; readonly x: number; readonly wide: number }
export function homeOf(where: Where, cell: number): Home | null {
  const x = (cell + 0.3 + 0.4 * some(cell + 0.37)) * PAIR;
  return some(cell + 0.71) < where.sea.places[placeAt(where, x)]!.ground.pairs ? { id: cell, x, wide: 5.2 + 0.8 * some(cell + 0.17) } : null;
}
export const homesIn = (where: Where, from: number, to: number): Home[] => { const all: Home[] = []; for (let c = Math.floor(from / PAIR) - 1; c <= to / PAIR + 1; c++) { const one = homeOf(where, c); if (one && one.x > from && one.x < to) all.push(one); } return all; };
/** All stones between two places. They come out of their place alone, so they are there again when one comes back. */
export function stonesIn(where: Where, from: number, to: number): Stone[] {
  const all: Stone[] = [];
  for (const [each, size] of [[9, 1.7], [47, 5.2]] as const) for (let c = Math.floor((from - 1.5 * size) / each); c <= (to + 1.5 * size) / each; c++) {
    const own = c + 0.001 * each, x = (c + 0.2 + 0.6 * some(own + 0.29)) * each, { stones, rocks, corals } = where.sea.places[placeAt(where, x)]!.ground;
    if (some(own + 0.13) <= (each === 9 ? stones : rocks)) all.push({ x, width: size * (1 + 0.8 * some(own + 0.53)), lean: some(own + 0.91) - 0.5, of: some(own + 0.43) < corals ? "coral" : "candy" });
  }
  for (const { id, x, wide } of homesIn(where, from - 9, to + 9)) for (const side of [-1, 1]) all.push({ x: x + 0.5 * side * wide, width: 5 + 1.6 * some(id + 0.5 * side + 0.61), lean: -0.5 * side, of: "candy" });
  return all;
}
/** A table: a roof on one foot, `room` high below, `long` to both sides of its middle and `thick`. */
export interface Table { readonly x: number; readonly room: number; readonly long: number; readonly thick: number }
const TABLE = 26;
export function tablesIn(where: Where, from: number, to: number): Table[] {
  const all: Table[] = [];
  if (!where.sea.places.some(({ ground }) => ground.tables)) return all;
  for (let c = Math.floor(from / TABLE) - 1; c <= to / TABLE + 1; c++) {
    const x = (c + 0.3 + 0.4 * some(c + 0.47)) * TABLE, { tables = 0, room = 1.5 } = where.sea.places[placeAt(where, x)]!.ground;
    if (some(c + 0.83) < tables && x > from && x < to) all.push({ x, room, thick: 0.45 * room, long: 1.45 * 1.55 * room });
  }
  return all;
}
/** A grove: tall stems close together, so far to both sides of its middle. */
export interface Grove { readonly x: number; readonly half: number }
const GROVE = 20;
export function grovesIn(where: Where, from: number, to: number): Grove[] {
  const all: Grove[] = [];
  if (!where.sea.places.some(({ ground }) => ground.groves)) return all;
  for (let c = Math.floor(from / GROVE) - 1; c <= to / GROVE + 1; c++) {
    const x = (c + 0.35 + 0.3 * some(c + 0.57)) * GROVE, half = 2.6 + 1.2 * some(c + 0.23);
    if (some(c + 0.93) < (where.sea.places[placeAt(where, x)]!.ground.groves ?? 0) && x > from - half && x < to + half) all.push({ x, half });
  }
  return all;
}
/** Where somebody small can go to when it startles: the nearest weed or stone. */
export function coverNear(where: Where, x: number, far: number): number | null {
  let best: number | null = null, least = far;
  const at = (to: number): void => { const off = Math.abs(to - x); if (off < least) least = off, best = to; };
  for (let n = Math.floor((x - far) / STRETCH); n <= (x + far) / STRETCH; n++) { const place = placeAt(where, (n + 0.5) * STRETCH), tuft = tuftOf(where.sea, place, n); if (tuft.many > 3) at(tuft.x); }
  for (const home of homesIn(where, x - far, x + far)) at(home.x);
  return best;
}
