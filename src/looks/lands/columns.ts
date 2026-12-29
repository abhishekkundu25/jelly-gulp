import { Form, type Dye, type Paint, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

const SUGAR: Paint = { dye: [206, 222, 255], milk: 0.94, sugar: 0.25 }, SHADE: Paint = { dye: [160, 172, 236], milk: 0.94, sugar: 0.25 };
/** A column of sugar with flutes, a foot and a head, from the ground up. A broken one ends askew and has no head. */
export function column(form: Form, x: number, foot: number, high: number, thick: number, z = 0, isBroken = false): Form {
  form.skin(16, 40, (u, a) => { const r = thick * (1.04 - 0.16 * u) * (1 + 0.05 * Math.cos(10 * a)) * (u > 0.995 ? 0.4 : 1), y = foot + (high - foot) * u + (isBroken ? 0.7 * thick * Math.sin(a + 0.6) * u ** 8 : 0); return [x + r * Math.sin(a), y, z + 0.5 * r * Math.cos(a)]; }, () => thick, (_, a) => (Math.cos(10 * a) > -0.2 ? SUGAR : SHADE));
  const ring = (y: number, wide: number, tall: number): Form => form.skin(8, 24, (u, a) => { const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.35; return [x + wide * r * Math.sin(a), y - tall * Math.sign(c) * Math.abs(c) ** 0.7, z + 0.5 * wide * r * Math.cos(a) + 0.02]; }, () => thick, () => SUGAR);
  ring(foot + 0.3 * thick, 1.45 * thick, 0.38 * thick);
  return isBroken ? form : (ring(high, 1.30 * thick, 0.28 * thick), ring(high + 0.45 * thick, 1.60 * thick, 0.24 * thick));
}
/** What is left of a street of a sunken city: columns, some of them with a beam across. 1 high. */
function columns(): Form {
  const form = new Form();
  column(form, -0.62, -0.05, 0.86, 0.075), column(form, -0.20, -0.05, 0.86, 0.075), column(form, 0.24, -0.05, 0.62, 0.075, 0, true), column(form, 0.70, -0.05, 0.34, 0.075, 0, true);
  return form.skin(10, 14, (u, a): Point => [-0.41 + 0.40 * Math.cos(Math.PI * u) * 1.0, 0.955 + 0.045 * Math.sin(Math.PI * u) ** 0.2 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5, 0.08 * Math.sin(a)], () => 0.1, () => SUGAR);
}
export const kind: Kind = { make: columns, tall: 1, shows: 0 };
export const STONE: Dye = [186, 202, 250];
