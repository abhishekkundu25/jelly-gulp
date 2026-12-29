import { capped, Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const STRIPES: readonly Dye[] = [[255, 252, 246], [246, 92, 128]];
/** A striped straw that sticks in the ground, with its bend. */
const line = (u: number): Point => { const v = Math.min(u, 0.70) / 0.70, w = Math.max(0, (u - 0.70) / 0.30); return [0.16 * v + 0.30 * w, -0.1 + 0.92 * v + 0.14 * Math.sin(1.2 * w), 0]; };
const straw = (): Form => limb(new Form(), line, (u) => 0.060 * capped(u, 0.01, 0.02), { rows: 60, round: 9, paint: (u, a) => ({ dye: STRIPES[Math.floor(11 * u + a / Math.PI) & 1]!, milk: 0.95 }) });
export const kind: Kind = { make: straw, tall: 1, shows: 0 };
