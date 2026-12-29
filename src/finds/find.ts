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
  /** Up to there the picture is to reach just now, for what is above the water. */
  looks(y: number): void;
}
/** One that is about just now. Its own rules know nothing of pictures and run in Node. */
export interface Play {
  /** Where one looks for it. */
  readonly x: number; readonly y: number;
  /** How far one has come with it, 0 to 1. At 1 it is found, and then it plays its own little play for `FEAST` seconds. */
  readonly part: number;
  /** Where somebody touches it who does not know yet what to do, when that is not its place. Null: that is not possible. */
  readonly touch?: readonly [x: number, y: number] | null;
  /** It has gone, and nobody has found it. */
  readonly isGone?: boolean;
  /** `since`: seconds since it was found, below 0 before that. */
  step(dt: number, truth: Truth, events: readonly GameEvent[], does: Does, since: number): void;
  pieces(time: number, since: number): readonly Piece[];
  /** What glints, seen from the corner of the eye. In a dark sea it is the light by which one sees it. */
  shines?(time: number, since: number): readonly Shine[];
}
export interface Where { readonly truth: Truth; readonly random: () => number; /** To which side of the picture it comes, 1 right, -1 left. */ readonly side: 1 | -1 }
/** A file in src/finds/all: the rules of one find, and its look. */
export interface Find {
  /** The shapes that only it has. */
  readonly kinds: Readonly<Record<string, Kind & { /** The same form as `make` gives, in pieces, when all of it at once takes too long. */ readonly pieces?: () => Generator<void, Form> }>>;
  /** Null: there is no room for it just here, and it is asked again a little later. */
  readonly begins: (where: Where) => Play | null;
  /** How it lies on the shelf, alive: around 0 and at most 1 high and 1.3 wide. */
  readonly sits: (time: number) => readonly Piece[];
}
/** Changes what a form is made of, once all of it is there: forms may be made in small pieces later on (`changed` in src/looks/form.ts). */
export function repaint<F extends Form>(form: F, change: () => void): F {
  const late = form as unknown as { changed?(put: () => void, change: () => void): void };
  late.changed ? late.changed(() => { /* It is there already. */ }, change) : change();
  return form;
}
/** So many seconds the moment lasts after it is found. */
export const FEAST = 2.6;

/** How far you are from a place, in units, from your middle. */
export const far = ({ you }: Truth, x: number, y: number): number => Math.hypot(you.x - x, you.y - y);
/** Where something goes that dances around you once it is found: from an angle on, so many turns, and in the end up and away. */
export function dances({ x, y, width }: Truth["you"], since: number, from: number, turns: number, wide = 1.15): readonly [x: number, y: number] {
  const t = since / FEAST, a = from + 2 * Math.PI * turns * t, r = wide * width + 0.6;
  return [x + r * Math.cos(a), y + 0.7 * r * Math.sin(a) + 9 * width * Math.max(0, t - 0.75) ** 1.5];
}
/** How large it is then: it swells once with joy, and in the end it is gone. */
export const glad = (since: number, much = 0.22): number => (since < 0 ? 1 : (1 + much * Math.sin(Math.PI * Math.min(1, since / 0.5))) * Math.max(0, Math.min(1, 5 * (1 - since / FEAST))));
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
/** The caves in the walls of the trench: the nearest one that is out of the picture, to one side. `lower` or the upper one of the two that each wall has: its middle, and its floor. */
export function caveBeside({ truth, side }: Where, isLower: boolean): { readonly x: number; readonly floor: number } | null {
  const edge = truth.view.x + side * (0.5 * truth.view.wide + 2.5), far = edge + side * 70, bars = solidsIn(truth, Math.min(edge, far), Math.max(edge, far)).filter(({ kind, x }) => kind === "wall" && side * (x - edge) > 0).sort((a, b) => side * (a.x - b.x) || a.under - b.under), floor = bars[isLower ? 0 : 1];
  return floor && floor.x === bars[0]!.x ? { x: floor.x, floor: floor.under + floor.thick } : null;
}
