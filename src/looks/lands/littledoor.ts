import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { glows, WHITE } from "./lathe.ts";

const WOOD: Paint = { dye: [150, 92, 190], milk: 0.85, sugar: 0.2 }, FRAME: Paint = { dye: [224, 232, 255], milk: 0.94, sugar: 0.4 };
/** A small round door in the wall of a cave, with a step before it, a window in it, and light behind that: somebody lives there. 1 high. */
function littledoor(): Form {
  const form = new Form(), arch = (r: number, high: number) => (u: number): Point => { const k = 4 * u; return k < 1 ? [-r, high * k, 0] : k > 3 ? [r, high * (4 - k), 0] : [-r * Math.cos((Math.PI * (k - 1)) / 2), high + r * Math.sin((Math.PI * (k - 1)) / 2), 0]; };
  form.skin(24, 20, (u, a) => { const y = 0.92 * (1 - u), half = y > 0.54 ? Math.sqrt(Math.max(0, 0.38 ** 2 - (y - 0.54) ** 2)) : 0.38; return [half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.4, y, 0.03 * Math.sin(a)]; }, () => 0.05, (_, a) => (Math.abs(Math.sin(9 * Math.cos(a))) < 0.16 ? { ...WOOD, dye: [104, 58, 146] } : WOOD));
  limb(form, arch(0.40, 0.54), () => 0.050, { rows: 40, round: 9, paint: () => FRAME });
  form.ball([0, 0.62, 0.05], [0.150, 0.150, 0.02], FRAME, 8, 20), glows(form, [0, 0.62, 0.07], [0.115, 0.115, 0.02], [255, 150, 110]);
  for (const way of [0, Math.PI / 2]) form.string((t): Point => [0.115 * (2 * t - 1) * Math.cos(way), 0.62 + 0.115 * (2 * t - 1) * Math.sin(way), 0.10], 0.014, FRAME, 6);
  form.ball([0.25, 0.40, 0.08], [0.034, 0.034, 0.03], { dye: [190, 236, 255], milk: 0.6 }, 7, 10);
  return form.skin(12, 14, (u, a) => { const c = Math.cos(Math.PI * u); return [0.54 * Math.sign(c) * Math.abs(c) ** 0.6, 0.0 + 0.055 * Math.sin(Math.PI * u) ** 0.3 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6, 0.1 + 0.05 * Math.sin(a)]; }, () => 0.1, () => WHITE);
}
export const kind: Kind = { make: littledoor, tall: 1, shows: 0 };
