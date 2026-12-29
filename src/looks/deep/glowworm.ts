import { capped, Form, smooth, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const BEADS = 7, LINE = (t: number): Point => [1 - 1.90 * t, 0.36 * Math.sin(Math.PI * (0.10 + 0.86 * t)) - 0.02, 0];
const LIME: Dye = [196, 255, 120], GLOW: Dye = [150, 255, 206];
/** The food of the Dark Trench: a string of beads that bows its back, with drops of light on threads below it. By the dozen they hang on the walls. */
const glowworm = (): Form => {
  const form = new Form(), drop = (t: number, long: number, size: number): void => { const [x, y] = LINE(t), end: Point = [x - 0.02, y - 0.14 - long, 0.05]; form.string((s): Point => [x - 0.02 * s, y - 0.14 + (end[1] - y + 0.14) * s, 0.05], 0.020, { dye: GLOW, share: 0.1 }, 5, 1).lamp(end, size, GLOW); };
  drop(0.24, 0.42, 0.085), drop(0.42, 0.62, 0.100), drop(0.60, 0.50, 0.088), drop(0.78, 0.34, 0.075);
  return limb(form, LINE, (u) => (0.075 + 0.125 * Math.abs(Math.sin(Math.PI * (BEADS * u + 0.001))) ** 0.55) * (1.12 - 0.42 * u) * capped(u, 0.05, 0.05), { rows: 56, round: 14, paint: (u) => ({ dye: LIME, share: 0.45, milk: 0.10 + 0.30 * smooth(0.5, 1, Math.abs(Math.sin(Math.PI * BEADS * u))) }) })
    .eye([0.93, 0.150, -0.110], 0.070).eye([0.93, 0.150, 0.130], 0.076);
};
export const kind: Kind = { make: glowworm, tall: 0.98, shows: 0.30, isWavy: true };
