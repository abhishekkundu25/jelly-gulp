import { Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { cap } from "./glowcap.ts";
import { glows } from "./lathe.ts";

const SILVER: Dye = [214, 224, 255], MOON: Dye = [206, 226, 255];
/** Where the Great Sunfish rests: a round basin of silver sugar with a ring of small lights at its rim, and mushrooms that shine at both its sides. Its mushrooms are 1 high, it is nearly four wide. */
function moonbed(): Form {
  const form = new Form();
  for (const side of [-1, 1]) cap(form, side * 1.72, 1.0, 0.30, side * 0.10, -0.2), cap(form, side * 1.40, 0.56, 0.18, side * -0.05, -0.1, [178, 156, 255]);
  form.skin(34, 14, (u, a) => { const x = 1 - 2 * u, ends = Math.sqrt(Math.max(0, 1 - x ** 6)), c = Math.cos(a); return [1.55 * x, 0.02 + 0.24 * x ** 4 + ends * (c > 0 ? 0.05 : 0.2) * c, 0.3 * ends * Math.sin(a)]; }, () => 0.15, () => ({ dye: SILVER, milk: 0.95, sugar: 0.8 }));
  for (let i = 0; i < 15; i++) { const x = (i - 7) / 7.4, at: Point = [1.52 * x, 0.085 + 0.24 * x ** 4, 0.35]; glows(form, at, [0.026, 0.026, 0.02], MOON); }
  return form;
}
export const kind: Kind = { make: moonbed, tall: 1, shows: 0 };
