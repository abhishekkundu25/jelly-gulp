import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const ICE: Paint = { dye: [206, 200, 246], milk: 0.8 };
/** An old key of lilac sugar, half sunk: its ring looks out. */
function lostkey(): Form {
  const form = new Form(), at = (x: number, y: number, z = 0): Point => [0.42 * y + 0.91 * x, 0.91 * y - 0.42 * x, z];
  limb(form, (u) => at(0, -0.35 + 0.85 * u), () => 0.052, { rows: 5, round: 9, paint: () => ICE });
  for (const [x, y] of [[0, 0.80], [-0.155, 0.62], [0.155, 0.62]] as const) limb(form, (u) => { const a = 2 * Math.PI * u; return at(x + 0.125 * Math.cos(a), y + 0.125 * Math.sin(a)); }, () => 0.042, { rows: 18, round: 7, paint: () => ICE });
  return limb(form, (u) => at(-0.10 + 0.20 * u, 0.44), () => 0.055, { rows: 4, round: 8, paint: () => ICE });
}
export const kind: Kind = { make: lostkey, tall: 1, shows: 0 };
