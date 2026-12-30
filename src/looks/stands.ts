import type { SeaLook, Stand, View } from "../contract.ts";
import { mix } from "../core.ts";
import { groundAt } from "../seas/ground.ts";
import { standsIn } from "../seas/stands.ts";
import { SIGNS, type Drawn, type Patch } from "./draw.ts";
import { isMade, lookOf } from "./shapes.ts";

/** What of the truth changes how they look: what is broken, how light it is at a place where a sea is dark, 0 to 1, and how far the water leans what sways there, as an angle. */
export interface Around { readonly cracks?: ReadonlyMap<number, number> | undefined; readonly lightHere?: ((x: number, y: number) => number) | undefined; readonly leans?: ((x: number, y: number) => number) | undefined; /** How far it has gone back into the water, 0 to 1, on the way to the next sea, or not yet come out of it there. */ readonly leaves?: ((of: Stand) => number) | undefined }
/** What goes up beyond the picture has no top to be seen: it does not grow in a new sea nor get small in an old one, it comes out of the water and goes back into it. */
export const REACHES: ReadonlySet<string> = new Set(["cliff", "wall", "trunk", "lighthouse"]);
/** So much light a thing that shines throws on itself. */
const OWN = 0.45;
/** What stands around, as it is drawn, as far as its shape has been made: the far shapes, the farthest first, and those between which one swims, sort by sort as they are told: so each sort goes to the chip in one go. */
export function standing(look: Pick<SeaLook, "stands">, view: View, tall: number, time: number, isIn?: (x: number) => boolean, ground = groundAt, there = 1, { cracks, lightHere, leans, leaves }: Around = {}): { readonly far: Drawn[]; readonly near: Drawn[]; /** What the near ones throw around them. */ readonly shines: (Patch & { readonly kind: string })[] } {
  const goneOf = (of: Stand): number => leaves?.(of) ?? 0, grown = mix(0.5, 1, there), down = (of: Stand, x: number): number => (of.hangs || of.far ? 0 : ground(view.x + x) - groundAt(view.x + x));
  const all = standsIn(look, view, tall, isIn, time).filter(({ id, of }) => isMade(of.kind) && goneOf(of) < 0.995 && (cracks?.get(id) ?? 0) < 1).sort((a, b) => (b.of.far ?? 0) - (a.of.far ?? 0) || a.n - b.n || b.high - a.high);
  const drawn = all.map(({ id, of, of: { kind, dyes, far = 0, sways = 0, haze: usual = 0, hangs, shines }, x, y, high, dye, side, own }): Drawn => { const haze = far || !lightHere ? usual : Math.max(usual, 0.88 * (1 - Math.max(shines ? OWN : 0, lightHere(view.x + x, view.y + y + 0.5 * high)))), lean = !far && sways && leans ? leans(view.x + x, view.y + y + 0.6 * high) : 0; return { kind: lookOf(cracks?.get(id) ? `${kind}cracked` : kind), x, y: y + down(of, x), width: (REACHES.has(kind) ? 1 : grown) * high, heading: lean, roll: side, bend: sways, beat: (0.5 + 0.5 / Math.sqrt(high)) * time + 6.28 * own + 0.35 * x, dye: dyes[dye]!, seed: hangs ? -2 : -1, far: mix(far || haze, 1, goneOf(of)), ...SIGNS.none }; });
  const first = all.findIndex(({ of }) => !of.far), split = first < 0 ? all.length : first;
  return { far: drawn.slice(0, split), near: drawn.slice(split), shines: all.slice(split).flatMap(({ of, of: { kind, shines = [] }, x, y, high: full, side, own }) => { const high = grown * full, foot = y + down(of, x); return shines.map(({ x: atX, y: atY, wide, high: tall, way = 0, light, much, takes = 0 }) => ({ kind, takes: (1 - goneOf(of)) * takes, x: x + side * atX * high, y: foot + atY * high, wide: wide * high, high: tall * high, way: side * way, light, much: (1 - goneOf(of)) * much * (0.88 + 0.12 * Math.sin(1.1 * time + 6.28 * own)) })); }) };
}
