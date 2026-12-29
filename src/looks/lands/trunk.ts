import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const BARK: Paint = { milk: 0.55 };
/** One of the great old stems in the middle of the wood, which goes up beyond all that one sees: three twisted into one, on a foot of roots. Its height is that up to the end of its roots: the stem goes on. */
function trunk(): Form {
  const form = new Form(), LONG = 13;
  for (const k of [0, 1, 2]) limb(form, (u): Point => { const y = -0.1 + LONG * u, w = 1.1 * y + (2 * Math.PI * k) / 3; return [0.16 * Math.cos(w) * (1 - 0.4 * u), y, 0.12 * Math.sin(w)]; }, (u) => 0.20 * (1 - 0.35 * u), { rows: 60, round: 9, paint: () => BARK });
  for (const [x, high] of [[-0.95, 0.5], [-0.55, 0.85], [0.5, 0.80], [0.92, 0.45]] as const) limb(form, (u): Point => [x * (1 - (1 - u) ** 0.8) * 1 + 0.08 * Math.sin(7 * u), high * (1 - u) ** 1.7 - 0.08, 0.14], (u) => 0.13 * (1 - 0.65 * u), { rows: 10, round: 8, paint: () => BARK });
  return form;
}
export const kind: Kind = { make: trunk, tall: 1, shows: 0 };
