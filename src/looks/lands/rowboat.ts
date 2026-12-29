import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const MINT: Dye = [92, 200, 184], CREAM: Paint = { dye: [255, 244, 228], milk: 0.95 }, WAFER: Paint = { dye: [226, 168, 112], milk: 0.9, sugar: 0.2 };
/** A rowing boat as one sees it from below: a round hull of mint and cream that lies in the water with a third of its height, and an oar at each side of it. 1 high, two and a half times as long. */
function rowboat(): Form {
  const form = new Form(), wide = (u: number): number => Math.max(0, 1 - Math.abs(2 * u - 1) ** 3.2) ** 0.62;
  for (const [low, high, paint] of [[0, 1, { dye: MINT, milk: 0.88 }], [0.62, 1, CREAM]] as const) form.skin(26, 16, (u, a) => {
    const x = 1.28 * (1 - 2 * u), c = Math.cos(a), top = 0.24 + 0.16 * (2 * u - 1) ** 2, bottom = top - 0.72 * wide(u), from = bottom + (top - bottom) * low;
    return [x, from + (bottom + (top - bottom) * high - from) * (0.5 + 0.5 * Math.sign(c) * Math.abs(c) ** 0.7), (low ? 0.34 : 0.32) * wide(u) * Math.sin(a)];
  }, () => 0.1, () => paint);
  // Its keel, a rim of icing, and the oars.
  form.string((t) => { const u = 0.08 + 0.84 * t; return [1.28 * (1 - 2 * u), 0.24 + 0.16 * (2 * u - 1) ** 2 - 0.72 * wide(u), 0.05]; }, 0.032, WAFER, 26);
  form.string((t) => { const u = 0.01 + 0.98 * t; return [1.30 * (1 - 2 * u), 0.25 + 0.16 * (2 * u - 1) ** 2, 0.1]; }, 0.045, WHITE, 26);
  for (const side of [-1, 1]) {
    const at = (t: number): Point => [side * 0.30 + side * 0.95 * t, 0.42 - 0.95 * t, 0.34];
    limb(form, at, () => 0.030, { rows: 4, round: 8, paint: () => WAFER });
    limb(form, (u) => at(0.88 + 0.34 * u), (u) => 0.085 * Math.sin(Math.PI * Math.min(0.94, 0.12 + 0.88 * u)) ** 0.6, { rows: 8, round: 10, flat: () => 0.3, paint: () => CREAM });
  }
  return form;
}
export const kind: Kind = { make: rowboat, tall: 1, shows: 0 };
