import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { turned } from "./lathe.ts";

const CREAM: Dye = [255, 250, 240], BLUE: Dye = [96, 130, 226];
/** A cup of white sugar with a blue band, that somebody has lost: it stands askew in the ground. */
function teacup(): Form {
  const form = new Form(), LIES = 0.24, china: Paint = { dye: CREAM, milk: 0.95 };
  const tilt = ([x, y, z]: Point): Point => [Math.cos(LIES) * x - Math.sin(LIES) * y, Math.sin(LIES) * x + Math.cos(LIES) * y, z];
  limb(form, (u) => { const a = -1.25 + 2.5 * u; return tilt([0.42 + 0.24 * Math.cos(a), 0.52 + 0.24 * Math.sin(a), 0]); }, () => 0.050, { rows: 14, round: 8, paint: () => china });
  turned(form, (u) => [0.18 + 0.32 * Math.sin(1.5 * (1 - u)) ** 0.7, -0.05 + 0.95 * (1 - u)], { lies: LIES, rows: 20, round: 26, paint: (u) => ({ dye: u > 0.16 && u < 0.27 ? BLUE : CREAM, milk: 0.95 }) });
  form.ball(tilt([0, 0.905, 0]), [0.455, 0.075, 0.3], { dye: [206, 214, 236], milk: 0.95 }, 6, 22);
  return form;
}
export const kind: Kind = { make: teacup, tall: 1, shows: 0 };
