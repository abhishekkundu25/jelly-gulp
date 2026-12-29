import type { Colour, GameEvent, Truth } from "../contract.ts";
import { groundAt, lookIn, placeAt, stonesIn, STRETCH, tuftOf } from "../seas/ground.ts";
import { solidsIn, standsIn } from "../seas/stands.ts";
import type { Form } from "../looks/form.ts";
import type { Kind } from "../looks/shapes.ts";

/** One piece of what is drawn of a find: a kind, where its middle or its foot is in the sea, and how high it is there. */
export interface Piece {
  readonly kind: string; readonly x: number; readonly y: number; readonly width: number;
  /** How far its nose is up, as an angle, and to which side it looks, 1 to the right and -1 to the left, and all between as it turns round. */
  readonly pitch?: number; readonly roll?: number; readonly bend?: number; readonly beat?: number; /** So much taller than usual, and slimmer, below 0 flatter. Not for what is firm. */ readonly tall?: number;
  /** It is no body that swims: it stands or turns round its foot as it is, and the water sways it so much (`bend`). */
  readonly isFirm?: boolean;
  readonly dye?: Colour; readonly heart?: Colour; /** The lamp in what may be touched. */ readonly gold?: number;
  /** It lies before you. */
  readonly isBefore?: boolean;
}
/** A soft light in the water around it. */
export interface Shine { readonly x: number; readonly y: number; readonly size: number; readonly much: number; readonly light?: Colour }
export interface Does {
  /** Nobody begins to hunt you for so many seconds. Only while somebody is really at it, or it would be a place to hide for ever. */
  calm(seconds: number): void;
  push(x: number, y: number): void;
}
/** One that is about just now. Its own rules know nothing of pictures and run in Node. */
export interface Play {
  /** Where one looks for it. */
  readonly x: number; readonly y: number;
  /** How far one has come with it, 0 to 1. At 1 it is found, and then it plays its own little play for `FEAST` seconds. */
  readonly part: number;
  /** It has gone, and nobody has found it. */
  readonly isGone?: boolean;
  /** `since`: seconds since it was found, below 0 before that. */
  step(dt: number, truth: Truth, events: readonly GameEvent[], does: Does, since: number): void;
  pieces(time: number, since: number): readonly Piece[];
  /** What glints, seen from the corner of the eye. */
  shines?(time: number, since: number): readonly Shine[];
}
export interface Where { readonly truth: Truth; readonly random: () => number; /** To which side of the picture it comes, 1 right, -1 left. */ readonly side: 1 | -1 }
/** A file in src/finds/all: the rules of one find, and its look. */
export interface Find {
  /** The shapes that only it has. */
  readonly kinds: Readonly<Record<string, Kind & { /** The same form as `make` gives, in pieces, when all of it at once takes too long. */ readonly pieces?: () => Generator<void, Form> }>>;
  readonly begins: (where: Where) => Play;
  /** How it lies on the shelf, alive: around 0 and at most 1 high and 1.3 wide. */
  readonly sits: (time: number) => readonly Piece[];
}
/** So many seconds the moment lasts after it is found. */
export const FEAST = 2.6;

/** How far you are from a place, in units, from your middle. */
export const far = ({ you }: Truth, x: number, y: number): number => Math.hypot(you.x - x, you.y - y);
/** Whether a place is in the picture, or so many units beyond its edge. */
export const isSeen = ({ view }: Truth, x: number, y: number, beyond = 0): boolean => Math.abs(x - view.x) < 0.5 * view.wide + beyond && Math.abs(y - view.y) < 0.5 * view.tall + beyond;
/** A place on the ground just beyond the edge of the picture, where nothing stands that would hide something `wide` units to both sides. */
export function groundBeside({ truth, side }: Where, wide: number): { readonly x: number; readonly y: number } {
  const from = truth.view.x + side * (0.5 * truth.view.wide + wide + 0.5), all = [from - 26, from + 26] as const, roofs = solidsIn(truth, ...all).filter(({ under }) => under < 8), stones = stonesIn(truth, ...all);
  const stands = truth.sea.places.flatMap((_, i) => standsIn(lookIn(truth.sea, i), { x: from, y: 0, wide: 52, tall: 1 }, truth.tall, (x) => placeAt(truth, x) === i)).filter(({ of }) => !of.far && !of.hangs);
  const tufts = Array.from({ length: 11 }, (_, i) => { const n = Math.floor(from / STRETCH) - 5 + i; return tuftOf(truth.sea, placeAt(truth, (n + 0.5) * STRETCH), n); }).filter(({ many }) => many > 2);
  let best = -Infinity, x = from;
  for (let k = 0; k < 12; k++) {
    const at = from + side * 0.8 * k;
    // Under a roof nobody finds it, and before a small coral it is only less clear.
    const free = Math.min(3, ...roofs.map((one) => 3 * (Math.abs(one.x - at) - one.long - wide)), ...stones.map((one) => Math.abs(one.x - at) - 0.5 * one.width - wide), ...stands.map((one) => Math.abs(from + one.x - at) - 0.45 * one.high - wide), ...tufts.map((one) => Math.abs(one.x - at) - 0.11 * one.many - wide)) - 0.12 * k;
    if (free > best) best = free, x = at;
  }
  return { x, y: groundAt(x) };
}
