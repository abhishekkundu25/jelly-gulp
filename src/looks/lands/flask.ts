import { Form, smooth, through, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

/** A bottle of clear glass sugar that somebody has lost: it lies in the sand, half as high as a wide one and three times as long, a letter in it. For the small ones it is a house. */
const WIDE = through(0.47, 0.50, 0.50, 0.50, 0.50, 0.49, 0.40, 0.24, 0.17, 0.165, 0.165, 0.20);
function flask(): Form {
  const form = new Form(), LEAN = 0.10, at = (x: number, y: number, z: number): Point => [x * Math.cos(LEAN) - y * Math.sin(LEAN), 0.40 + x * Math.sin(LEAN) + y * Math.cos(LEAN), z];
  form.skin(40, 30, (u, a) => { const r = WIDE(u) * smooth(-0.02, 0.05, u); return at(-1.45 + 2.9 * u, r * Math.cos(a), r * Math.sin(a)); }, (u) => 0.10 * WIDE(u), () => ({ dye: [150, 236, 214], share: 0.1 }));
  // The letter in it.
  limb(form, (u) => at(-0.75 + 0.95 * u, -0.10, 0), (u) => 0.17 + 0.012 * Math.sin(12 * u), { rows: 8, round: 14, paint: (u) => ({ dye: [255, 246, 222], milk: 1, sugar: u > 0.4 && u < 0.6 ? 0.1 : 0 }) });
  limb(form, (u) => at(-0.32 + 0.09 * u, -0.10, 0.02), () => 0.185, { rows: 3, round: 14, paint: () => ({ dye: [240, 74, 110], milk: 0.9 }) });
  return limb(form, (u) => at(1.38 + 0.28 * u, 0, 0), (u) => 0.150 * (1 + 0.10 * u) * (u < 0.98 ? 1 : 0.6), { rows: 5, round: 12, paint: () => ({ dye: [206, 146, 86], milk: 0.9, sugar: 0.1 }) });
}
export const kind: Kind = { make: flask, tall: 1, shows: 0 };
