import type { Dye, Form, Paint } from "../form.ts";
import { limb } from "../deep/limb.ts";
import { WHITE } from "./lathe.ts";

export const CAKE: Paint = { dye: [240, 106, 34], milk: 0.82, sugar: 0.30 }, CRUST: Paint = { dye: [190, 66, 20], milk: 0.82, sugar: 0.15 };
export const CANE: readonly Dye[] = [[255, 250, 246], [240, 84, 104]], DROPS: readonly Dye[] = [[120, 224, 190], [255, 128, 168], [176, 140, 255], [255, 156, 84]];
/** A board of gingerbread from here to there, `high` half as thick, with icing that has run down from its upper edge. */
export function board(form: Form, y: number, from: number, to: number, high: number, isIced = true, z = 0): Form {
  form.skin(16, 12, (u, a) => { const c = Math.cos(a), s = Math.sin(a), square = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.5, ends = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(2 * u - 1) - 0.94) ** 2 / 0.0036)); return [from + (to - from) * u, y + high * square(c) * ends, z + 0.035 * square(s)]; }, () => 0.05, (u) => (Math.sin(47 * u) > 0.93 ? CRUST : CAKE));
  if (isIced) limb(form, (u) => { const x = from + (to - from) * (0.02 + 0.96 * u); return [x, y + 0.80 * high - 0.62 * high * Math.abs(Math.sin(11 * x)) ** 2.2, z + 0.035]; }, () => Math.min(0.012, 0.42 * high), { rows: Math.round(30 * (to - from)) + 6, round: 6, paint: () => WHITE });
  return form;
}
/** A post of candy cane that stands at `x` from here up to there. */
export const post = (form: Form, x: number, low: number, high: number, thick: number, z = 0.02, turns = 9): Form => limb(form, (u) => [x, low + (high - low) * u, z], (u) => thick * (u < 0.985 && u > 0.015 ? 1 : 0.8), { rows: Math.max(6, Math.round(34 * (high - low))), round: 8, paint: (u, a) => ({ dye: CANE[Math.floor(turns * u * (high - low) + a / (2 * Math.PI) + 40) & 1]!, milk: 0.95 }) });
