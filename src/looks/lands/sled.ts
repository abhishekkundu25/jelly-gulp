import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const WOOD: Dye = [206, 120, 66], CANE: readonly Dye[] = [[255, 252, 248], [240, 86, 108]];
/** A child's sled, with runners of candy cane, that has gone through the ice. */
function sled(): Form {
  const form = new Form(), LIES = 0.13, tilt = (x: number, y: number, z = 0): Point => [Math.cos(LIES) * x - Math.sin(LIES) * y, Math.sin(LIES) * x + Math.cos(LIES) * y + 0.05, z], cane = (u: number, a: number): Paint => ({ dye: CANE[Math.floor(12 * u + a / Math.PI) & 1]!, milk: 0.95 });
  // Its runner turns up in front like a snail.
  for (const z of [-0.2, 0.22]) limb(form, (u) => { if (u < 0.62) return tilt(-1.25 + 3.3 * u, 0, z); const w = ((u - 0.62) / 0.38) * 4.2, r = 0.36 * (1 - 0.13 * w); return tilt(0.80 + r * Math.sin(w), 0.36 - r * Math.cos(w), z); }, () => 0.055, { rows: 46, round: 8, paint: cane });
  for (const x of [-0.95, -0.1, 0.62]) limb(form, (u) => tilt(x, 0.02 + 0.36 * u, 0.1), () => 0.045, { rows: 3, round: 7, paint: () => ({ dye: WOOD, milk: 0.85 }) });
  for (const [y, z] of [[0.42, -0.1], [0.40, 0.2]] as const) limb(form, (u) => tilt(-1.25 + 2.1 * u, y, z), () => 0.055, { rows: 5, round: 8, flat: () => 2, paint: () => ({ dye: WOOD, milk: 0.85, sugar: 0.3 }) });
  return form.string((t) => tilt(-1.2 + 1.8 * t, 0.49 + 0.02 * Math.sin(20 * t), 0.2), 0.05, { ...WHITE, sugar: 0.8 }, 20);
}
export const kind: Kind = { make: sled, tall: 1, shows: 0 };
