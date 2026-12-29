import { Form, type Dye, type Paint } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { glows, turned, WHITE } from "./lathe.ts";

const STONE: Paint = { dye: [112, 112, 156], milk: 0.8, sugar: 0.35 };
/** The tower alone, its foot at 0 and 1 high, in red and white, with a cool light. */
export function tower(form: Form, x = 0, y = 0, size = 1): Form {
  const own = { x, rows: 24, round: 16 };
  turned(form, (u) => [size * (0.115 + 0.055 * u) * Math.min(1, (9 * u) ** 0.5 + 0.4), y + size * 0.76 * (1 - u)], { ...own, paint: (u) => ({ dye: (Math.floor(5 * u) & 1 ? [240, 92, 104] : [255, 250, 246]) as Dye, milk: 0.92 }) });
  turned(form, (u) => [size * 0.165 * Math.sin(Math.PI * u) ** 0.4, y + size * (0.79 - 0.05 * u)], { ...own, rows: 8, paint: () => WHITE });
  glows(form, [x, y + size * 0.86, 0.1], [size * 0.072, size * 0.075, 0.03], [226, 238, 255]);
  return turned(form, (u) => [size * 0.115 * u ** 0.7, y + size * (1.04 - 0.11 * u)], { ...own, rows: 8, paint: () => ({ dye: [240, 92, 104], milk: 0.9 }) });
}
/** A lighthouse on the tip of a mountain in the sea, no higher than you are now: the tower above the waves, 1 high, and under it the mountain, down to where it is dark. */
function lighthouse(): Form {
  const form = new Form();
  form.skin(70, 20, (u, a) => { const y = 0.12 - 34 * u ** 2, down = 0.12 - y, side = Math.cos(a) > 0 ? 1 : 0, out = 0.16 + 0.34 * Math.min(1, 9 * down) ** 0.6 + 0.30 * down ** 0.92 + 0.07 * Math.sin(2.3 * y + 2 * side) * Math.min(1, down) + 0.04 * Math.sin(6.1 * y + side), c = Math.cos(a); return [out * Math.sign(c) * Math.abs(c) ** 0.7, y, 0.2 * Math.sin(a)]; }, () => 0.2, () => STONE);
  return tower(form, 0, 0.08);
}
export const kind: Kind = { make: lighthouse, tall: 1, shows: 0 };
