import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const LICORICE: Paint = { dye: [74, 46, 86], milk: 0.75, sugar: 0.3 };
/** An anchor of licorice, as large as you, one arm in the ground, sugar in its hollows. */
function anchor(): Form {
  const form = new Form(), LIES = -0.32, at = (x: number, y: number, z = 0): Point => [Math.cos(LIES) * x - Math.sin(LIES) * y, Math.sin(LIES) * x + Math.cos(LIES) * y - 0.02, z];
  limb(form, (u) => at(0, 0.02 + 0.80 * u), () => 0.050, { rows: 6, round: 9, paint: () => LICORICE });
  limb(form, (u) => { const a = Math.PI * (1.08 + 0.84 * u); return at(0.44 * Math.cos(a), 0.44 + 0.44 * Math.sin(a)); }, (u) => 0.058 * (1 - 0.45 * Math.abs(2 * u - 1) ** 3), { rows: 24, round: 9, paint: () => LICORICE });
  limb(form, (u) => at(-0.26 + 0.52 * u, 0.70), () => 0.042, { rows: 5, round: 8, paint: () => LICORICE });
  limb(form, (u) => at(0.095 * Math.cos(2 * Math.PI * u), 0.92 + 0.095 * Math.sin(2 * Math.PI * u)), () => 0.032, { rows: 18, round: 7, paint: () => LICORICE });
  return form.string((t) => at(-0.24 + 0.48 * t, 0.735, 0.05), 0.020, WHITE, 12);
}
export const kind: Kind = { make: anchor, tall: 1, shows: 0 };
