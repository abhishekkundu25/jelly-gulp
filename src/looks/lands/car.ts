import { Form, type Dye, type Paint } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { glows, WHITE } from "./lathe.ts";

const JELLY: Paint = { dye: [255, 104, 138], milk: 0.45 }, GLASS: Paint = { dye: [176, 226, 255], milk: 0.25 }, TYRE: Paint = { dye: [70, 52, 92], milk: 0.8 };
/** A small round car of raspberry jelly with wheels of licorice, half as large as you, whose lights still burn. 1 high and nearly twice as long. */
function car(): Form {
  const form = new Form(), round = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
  form.skin(20, 20, (u, a) => { const r = Math.sin(Math.PI * u) ** 0.5; return [-0.10 + 0.50 * round(Math.cos(Math.PI * u), 0.8), 0.62 + 0.36 * r * round(Math.cos(a), 0.8), 0.24 * r * Math.sin(a)]; }, () => 0.2, () => JELLY);
  for (const [x, wide] of [[-0.27, 0.13], [0.07, 0.15]] as const) form.ball([x, 0.70, 0.22], [wide, 0.13, 0.03], GLASS, 8, 16);
  form.skin(26, 20, (u, a) => { const r = Math.sin(Math.PI * u) ** 0.36; return [0.92 * round(Math.cos(Math.PI * u), 0.9), 0.38 + 0.22 * r * round(Math.cos(a), 0.7), 0.30 * r * Math.sin(a)]; }, () => 0.25, () => JELLY);
  for (const x of [-0.54, 0.54]) form.ball([x, 0.17, 0.26], [0.19, 0.19, 0.08], TYRE, 10, 20).ball([x, 0.17, 0.33], [0.095, 0.095, 0.03], WHITE, 7, 14);
  form.string((t) => [-0.86 + 1.72 * t, 0.36 + 0.02 * Math.sin(9 * t), 0.30], 0.020, WHITE, 16);
  return glows(glows(form, [0.86, 0.44, 0.28], [0.055, 0.070, 0.03], [226, 236, 255]), [-0.88, 0.44, 0.28], [0.030, 0.050, 0.02], [255, 96, 120] as Dye);
}
export const kind: Kind = { make: car, tall: 1, shows: 0 };
