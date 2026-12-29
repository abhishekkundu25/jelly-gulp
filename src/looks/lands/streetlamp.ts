import { Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { CANE } from "./baked.ts";
import { glows, turned, WHITE } from "./lathe.ts";

const LICORICE = { dye: [86, 74, 128] as Dye, milk: 0.85 };
/** A street lamp that has come down here, nobody knows how, and still burns: a post of candy cane, a bow, and a lantern of cool white light that hangs from it. */
function streetlamp(): Form {
  const form = new Form();
  turned(form, (u) => [0.10 * (0.55 + 0.45 * Math.cos(Math.PI * u) ** 2) * Math.min(1, (8 * u) ** 0.5), 0.10 - 0.16 * u], { rows: 10, round: 14, paint: () => LICORICE });
  limb(form, (u): Point => [0, 0.04 + 0.78 * u, 0], () => 0.024, { rows: 26, round: 9, paint: (u, a) => ({ dye: CANE[Math.floor(11 * u + a / (2 * Math.PI)) & 1]!, milk: 0.95 }) });
  limb(form, (u): Point => [0.13 - 0.13 * Math.cos(Math.PI * u), 0.82 + 0.13 * Math.sin(Math.PI * u), 0], () => 0.017, { rows: 16, round: 8, paint: () => LICORICE });
  turned(form, (u) => [0.075 * Math.min(1, 0.15 + 2.4 * u), 0.83 - 0.05 * u], { x: 0.26, rows: 8, round: 14, paint: () => LICORICE });
  glows(form, [0.26, 0.735, 0.05], [0.058, 0.062, 0.05], [226, 236, 255]);
  return form.string((t) => [0.20 + 0.12 * t, 0.785, 0.1], 0.012, WHITE, 8);
}
export const kind: Kind = { make: streetlamp, tall: 1, shows: 0 };
