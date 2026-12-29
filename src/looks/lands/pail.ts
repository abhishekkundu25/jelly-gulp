import { Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { turned } from "./lathe.ts";

const MINT: Dye = [130, 226, 206], CREAM: Dye = [255, 252, 244];
/** The pail that a child has left at the beach, of striped sugar, with sand in it. */
function pail(): Form {
  const form = new Form(), LIES = -0.20, tilt = ([x, y, z]: Point): Point => [Math.cos(LIES) * x - Math.sin(LIES) * y, Math.sin(LIES) * x + Math.cos(LIES) * y, z];
  limb(form, (u) => tilt([0.44 * Math.cos(Math.PI * u), 0.84 + 0.44 * Math.sin(Math.PI * u), -0.02]), () => 0.028, { rows: 18, round: 7, paint: () => ({ dye: CREAM, milk: 1 }) });
  turned(form, (u) => [0.46 - 0.15 * u, 0.88 - 1.0 * u], { lies: LIES, rows: 14, round: 30, paint: (_, a) => ({ dye: Math.cos(8 * a) > 0 ? MINT : CREAM, milk: 0.92 }) });
  limb(form, (u) => tilt([0.47 * Math.cos(2 * Math.PI * u), 0.88 + 0.05 * Math.sin(2 * Math.PI * u), 0.42 * Math.sin(2 * Math.PI * u)]), () => 0.034, { rows: 26, round: 7, paint: () => ({ dye: CREAM, milk: 1 }) });
  form.ball(tilt([0, 0.90, 0.02]), [0.42, 0.075, 0.3], { dye: [250, 226, 186], milk: 1, sugar: 0.8 }, 7, 20);
  return form;
}
export const kind: Kind = { make: pail, tall: 1, shows: 0 };
