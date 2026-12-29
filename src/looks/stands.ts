import type { SeaLook, View } from "../contract.ts";
import { standsIn } from "../seas/stands.ts";
import { SIGNS, type Drawn, type Patch } from "./draw.ts";
import { isHere, lookOf } from "./shapes.ts";

/** What stands around, as it is drawn, as far as its shape has been fetched: the far shapes, the farthest first, and those between which one swims, sort by sort as they are told: so each sort goes to the chip in one go. */
export function standing(look: Pick<SeaLook, "stands">, view: View, tall: number, time: number, isIn?: (x: number) => boolean, grown = 1, cracks?: ReadonlyMap<number, number>): { readonly far: Drawn[]; readonly near: Drawn[]; /** What the near ones throw around them. */ readonly shines: (Patch & { readonly kind: string })[] } {
  const all = standsIn(look, view, tall, isIn, time).filter(({ id, of }) => isHere(of.kind) && (cracks?.get(id) ?? 0) < 1).sort((a, b) => (b.of.far ?? 0) - (a.of.far ?? 0) || a.n - b.n || b.high - a.high);
  const drawn = all.map(({ id, of: { kind, dyes, far = 0, sways = 0, haze = 0, hangs }, x, y, high, dye, side, own }): Drawn => ({ kind: lookOf(cracks?.get(id) ? `${kind}cracked` : kind), x, y: hangs ? y : grown * (y + view.y) - view.y, width: grown * high, heading: 0, roll: side, bend: sways, beat: (0.5 + 0.5 / Math.sqrt(high)) * time + 6.28 * own + 0.35 * x, dye: dyes[dye]!, seed: -1, far: far || haze, ...SIGNS.none }));
  const first = all.findIndex(({ of }) => !of.far), split = first < 0 ? all.length : first;
  return { far: drawn.slice(0, split), near: drawn.slice(split), shines: all.slice(split).flatMap(({ of: { kind, shines = [] }, x, y, high, side, own }) => shines.map(({ x: atX, y: atY, wide, high: tall, way = 0, light, much, takes = 0 }) => ({ kind, takes, x: x + side * atX * high, y: y + atY * high, wide: wide * high, high: tall * high, way: side * way, light, much: grown * much * (0.88 + 0.12 * Math.sin(1.1 * time + 6.28 * own)) }))) };
}
