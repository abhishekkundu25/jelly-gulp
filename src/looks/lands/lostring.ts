import { Form, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** A ring that somebody has lost, in the sand up to its middle: pale mint sugar with a raspberry in it. Never golden, that is for food alone. */
function lostring(): Form {
  const form = new Form(), TILT = 0.30, at = (way: number, r: number, z: number): Point => { const x = r * Math.sin(way), y = r * Math.cos(way); return [x * Math.cos(TILT) - y * Math.sin(TILT), 0.36 + x * Math.sin(TILT) + y * Math.cos(TILT), z]; };
  form.skin(40, 12, (u, a) => at(2 * Math.PI * u, 0.40 + 0.055 * Math.cos(a), 0.075 * Math.sin(a)), () => 0.06, () => ({ dye: [206, 246, 232], milk: 0.75 }), undefined, true);
  form.ball(at(0, 0.53, 0), [0.17, 0.14, 0.15], { dye: [255, 72, 130] }, 12, 16);
  return form;
}
export const kind: Kind = { make: lostring, tall: 1, shows: 0 };
