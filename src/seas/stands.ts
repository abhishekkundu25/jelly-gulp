import type { SeaLook, Stand, View } from "../contract.ts";
import { groundAt } from "./ground.ts";

const some = (n: number): number => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };
/** One thing that stands there, beside the middle of the view. */
export interface Stood { readonly of: Stand; readonly x: number; readonly y: number; readonly high: number; readonly dye: number; readonly side: 1 | -1; readonly own: number }
/** Whatever is far goes by more slowly. */
const slower = (far: number): number => (far ? 0.62 - 0.45 * far : 1);
/** All that stands in the picture. It comes out of its place alone, so it is there again when one comes back. */
export function standsIn({ stands = [] }: Pick<SeaLook, "stands">, { x, wide, y }: View, tall: number, isIn: (x: number) => boolean = () => true): Stood[] {
  const all: Stood[] = [];
  for (const [n, of] of stands.entries()) {
    const { each, often, high: [low, most], far = 0, hangs, dyes } = of, along = x * slower(far), reach = 0.5 * wide + 1.4 * most;
    for (let c = Math.floor((along - reach) / each); c <= (along + reach) / each; c++) {
      const own = c + 0.137 * (n + 1), at = (c + 0.18 + 0.64 * some(own + 0.29)) * each, high = low + (most - low) * some(own + 0.53) ** 1.5;
      if (some(own + 0.13) > often || (!far && !isIn(at))) continue;
      all.push({ of, x: at - along, y: (hangs ? tall : far ? 0.2 : groundAt(at) - 0.03 * high) - y, high, dye: Math.floor(dyes.length * some(own + 0.71)), side: some(own + 0.91) < 0.5 ? -1 : 1, own: some(own + 0.17) });
    }
  }
  return all;
}
