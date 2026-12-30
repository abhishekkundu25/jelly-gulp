import type { KindId, Sea, SeaLook, Stand, Truth, View } from "../contract.ts";
import { FIT } from "../rules/numbers.ts";
import { groundAt, lookIn, placeAt } from "./ground.ts";
import { SOLIDS, WALLS } from "./solids.ts";

const some = (n: number): number => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };
/** One thing that stands there, beside the middle of the view. */
export interface Stood { /** Its own number in its sea, the same each time. */ readonly id: number; readonly of: Stand; /** Which one of the sorts of its land. */ readonly n: number; readonly x: number; readonly y: number; readonly high: number; readonly dye: number; readonly side: 1 | -1; readonly own: number }
/** Whatever is far goes by more slowly, and up and down as well. */
const slower = (far: number): number => (far ? 0.62 - 0.45 * far : 1);
/** How far what is solid of it reaches to one side, in its heights. */
const spanOf = (kind: KindId): number => Math.max(0, ...(SOLIDS[kind] ?? []).flatMap(({ from, to }) => [-from, to]));
/**
 * What stands at place `i`. Where two places meet each has its own things, which know nothing of each other: so nothing solid of the newer one stands where it would
 * reach into what is there of an older one, `room` to both sides. That is always beyond the picture, and it stays so when nothing is left of the older one: or something
 * would come up in the middle of the picture. (Borders from 1 to -1 are of places that never were there.)
 */
export const standsAt = (where: Pick<Truth, "place" | "borders">, i: number) => (x: number, room = 0): boolean => placeAt(where, x) === i && (!room || !where.borders.slice(0, i).some(([from, to]) => from - to < 1 && x > Math.min(from, to) - room && x < Math.max(from, to) + room));
/** All that stands in the picture. It comes out of its place alone, so it is there again when one comes back. */
export function standsIn({ stands = [] }: Pick<SeaLook, "stands">, { x, wide, y, tall: seen }: View, tall: number, isIn: (x: number, room?: number) => boolean = () => true, time = 0): Stood[] {
  const all: Stood[] = [];
  for (const [n, of] of stands.entries()) {
    const { each, often, high: [low, most], far = 0, hangs, dyes } = of, along = x * slower(far) - (of.drifts ?? 0) * time, reach = 0.5 * wide + Math.max((of.clears ? 4 : 1.4) * most, far && of.isEven ? 0.7 * each : 0);
    for (let c = Math.floor((along - reach) / each); c <= (along + reach) / each; c++) {
      const own = c + 0.137 * (n + 1), at = (c + (of.isEven ? 0.5 : 0.18 + 0.64 * some(own + 0.29))) * each, high = low + (most - low) * some(own + 0.53) ** 1.5;
      if (some(own + 0.13) > often || (!far && !isIn(at, WALLS.has(of.kind) ? 0 : 2 * high * spanOf(of.kind)))) continue;
      all.push({ id: 1e6 * n + c, of, n, x: at - along, y: (hangs ? tall : far ? 0.2 + (of.lifts ?? 0) + Math.max(0, y - 0.5 * seen) * (1 - slower(far)) : groundAt(at) + (of.lifts ?? 0) - (of.sinks ?? 0.03) * high) - y, high, dye: Math.floor(dyes.length * some(own + 0.71)), side: !of.drifts && some(own + 0.91) < 0.5 ? -1 : 1, own: some(own + 0.17) });
    }
  }
  const alone = all.filter(({ of }) => of.clears);
  return alone.length ? all.filter((one) => one.of.clears || one.of.far || alone.every(({ of, x, high }) => Math.abs(one.x - x) > of.clears! * high)) : all;
}
/** The first bed of a great fish from `x` on, to the right or to the left: a stand that is told to be one. Null where the sea has none. */
export function bedOf({ stands = [] }: Pick<SeaLook, "stands">, x: number, side: number): { readonly x: number; readonly y: number; readonly high: number } | null {
  const each = Math.max(0, ...stands.filter((of) => of.isBed).map((of) => of.each)), wide = 4 * each;
  if (!each) return null;
  const middle = x + 0.5 * side * wide, found = standsIn({ stands: stands.map((of) => (of.isBed ? of : { ...of, often: -1 })) }, { x: middle, y: 0, wide, tall: 1 }, 0).filter((one) => side * (middle + one.x - x) > 0).sort((a, b) => side * (a.x - b.x))[0];
  return found ? { x: middle + found.x, y: found.y, high: found.high } : null;
}

/**
 * A bar in the sea: it begins at `under`, is `thick` and goes `long` to both sides of its middle. One that `shelters` has room for the small below it, `room` high as one
 * sees it. `id` is the number of the thing that it belongs to: what has broken (`Truth.cracks`, 1) is not there any more.
 */
export interface Solid { readonly id: number; readonly x: number; readonly under: number; readonly room: number; readonly long: number; readonly thick: number; readonly shelters: boolean; readonly kind: KindId }
/** All that is solid between two places, just as it is drawn. */
export function solidsIn(where: Pick<Truth, "sea" | "place" | "borders" | "tall" | "cracks">, from: number, to: number): Solid[] {
  const x = 0.5 * (from + to), all: Solid[] = [];
  for (const i of where.sea.places.keys()) {
    const look = lookIn(where.sea, i);
    if (!look.stands?.some(({ kind, far }) => !far && kind in SOLIDS)) continue;
    for (const { id, of, x: off, y, high, side } of standsIn(look, { x, y: 0, wide: to - from, tall: 1 }, where.tall, standsAt(where, i))) {
      if (of.far || (where.cracks?.get(id) ?? 0) >= 1) continue;
      for (const { from, to, y: middle, half, shelters = false } of SOLIDS[of.kind] ?? []) {
        const under = y + high * (middle - half);
        all.push({ id, kind: of.kind, x: x + off + 0.5 * side * (from + to) * high, under, room: shelters ? under - groundAt(x + off) : Infinity, long: 0.5 * (to - from) * high, thick: 2 * half * high, shelters });
      }
    }
  }
  return all;
}
const each = (kinds: readonly KindId[]): KindId[] => [...new Set(kinds)];
/** Whoever a fight needs besides the great fish itself. They are made ready while one plays, and it waits for them. */
export const FIGHTERS: readonly KindId[] = ["arm", "tip"];
/** Who may come at one place of a sea, its great fish only at the last. */
export const livesAt = (sea: Sea, place: number): KindId[] => each([...sea.places[place]!.lives.map(({ kind }) => kind), ...(place === sea.places.length - 1 ? [sea.giant.kind] : [])]);
/** Who goes about there and is food for you from the first moment on. */
export const feeds = (sea: Sea, place: number): KindId[] => { const { lives, from } = sea.places[place]!, wide = Math.max(1, from); return each(lives.filter(({ hunts, sizes: [low, high], habit }) => !hunts && 0.5 * (low + high) < FIT.food * wide && !/hops|peeks|hangs|swarms/.test(habit ?? "")).map(({ kind }) => kind)); };
/** Everybody from there on, in the order in which one meets them, and then those of the places before. */
export const livesFrom = (sea: Sea, place: number): KindId[] => each([...sea.places.slice(place).flatMap((one, i) => [...livesAt(sea, place + i), ...(sea.isFight && place + i === sea.places.length - 1 ? FIGHTERS : []), one.shadow]), sea.giant.kind, ...sea.places.flatMap((_, i) => livesAt(sea, i))]);
/** What only stands there. */
export const thingsIn = (sea: Sea): KindId[] => each([...sea.places.flatMap((_, i) => (lookIn(sea, i).stands ?? []).flatMap(({ kind }) => (kind === "floe" ? [kind, "floecracked"] : [kind]))), ...(sea.springs ? ["vent"] : [])]);
/** Everybody and everything that a sea needs. */
export const kindsIn = (sea: Sea): KindId[] => each([...livesFrom(sea, 0), ...thingsIn(sea)]);
