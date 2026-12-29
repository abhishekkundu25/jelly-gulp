import { capped, Form, type Paint } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const PLATE: Paint = { milk: 0.80, sugar: 0.5 }, BELOW: Paint = { milk: 0.55 };
/** A table coral: a broad plate on one foot, which stands behind whoever swims below it. Only the small fit under it (src/seas/solids.ts). */
function table(): Form {
  const form = new Form();
  limb(form, (u) => [0.05 * Math.sin(3 * u), -0.08 + 0.92 * u, -0.1], (u) => 0.10 + 0.05 * (1 - u) ** 3 + 0.16 * u ** 5, { rows: 12, round: 12, paint: () => BELOW });
  for (const side of [-1, 1]) limb(form, (u) => [0.90 * side * u, 0.62 + 0.20 * u ** 0.6, -0.08], (u) => 0.045 * (1 - 0.5 * u), { rows: 7, round: 8, paint: () => BELOW });
  // Its plate, with a rim that is a little wavy, and small round buds upon it.
  form.skin(44, 18, (u, a) => { const c = Math.cos(a), x = 1 - 2 * u, ends = capped(u, 0.09, 0.09); return [1.42 * x, 0.865 + 0.025 * Math.sin(7 * x + 1) + 0.075 * ends * c * (c > 0 ? 0.75 : 1), 0.30 * ends * Math.sin(a)]; }, () => 0.09, (_, a) => (Math.cos(a) > -0.2 ? PLATE : BELOW));
  for (let i = 0; i < 11; i++) { const x = -1.20 + 0.24 * i, r = 0.046 + 0.018 * Math.sin(5 * i); form.ball([x, 0.93 + 0.025 * Math.sin((7 * x) / 1.42 + 1), 0.06], [r, 0.9 * r, r], { milk: 0.9, sugar: 0.8 }, 7, 11); }
  return form;
}
export const kind: Kind = { make: table, tall: 1, shows: 0 };
