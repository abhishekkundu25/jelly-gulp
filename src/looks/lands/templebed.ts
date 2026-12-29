import { Form } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { column, STONE } from "./columns.ts";
import { glows } from "./lathe.ts";

/** Where the Sea Serpent rests: broad steps of sugar stone, columns at both their ends, and small lights along the lowest step. 1 high at its columns and nearly four times as wide. */
function templebed(): Form {
  const form = new Form(), square = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
  for (const side of [-1, 1]) column(form, side * 1.52, 0.10, 0.94, 0.085, -0.3), column(form, side * 1.18, 0.12, side > 0 ? 0.56 : 0.70, 0.075, -0.35, true);
  for (const [wide, y] of [[1.40, 0.155], [1.62, 0.08], [1.84, 0.0]] as const) form.skin(24, 14, (u, a) => { const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.10; return [wide * square(c, 0.8), y + 0.042 * r * square(Math.cos(a), 0.45), 0.25 * r * Math.sin(a) + 0.1 * (0.2 - y)]; }, () => 0.15, () => ({ dye: STONE, milk: 0.94, sugar: 0.2 }));
  for (let i = 0; i < 13; i++) glows(form, [-1.68 + 0.28 * i, 0.0, 0.35], [0.014, 0.014, 0.01], i & 1 ? [255, 128, 190] : [150, 214, 255]);
  return form;
}
export const kind: Kind = { make: templebed, tall: 1, shows: 0 };
