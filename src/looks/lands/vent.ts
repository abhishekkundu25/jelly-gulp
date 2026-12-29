import { Form, hill, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { glows, WHITE } from "./lathe.ts";

const WARM: Dye = [255, 206, 176];
/** A vent in the ground that bubbles come out of: a round cone of sherbet like a cake that has risen, with icing round its mouth, and it is bright in there. */
const cone: Surface = (u, a) => { const r = 0.40 + 0.74 * u ** 1.5 + 0.06 * hill(u - 0.05, 0.06), ridge = 1 + 0.05 * Math.cos(9 * a) * u; return [r * ridge * Math.cos(a), 0.90 - 1.03 * u + 0.10 * r * Math.sin(a), 0.6 * r * Math.sin(a)]; };
function vent(): Form {
  const form = new Form().skin(16, 30, cone, () => 0.2, (u) => ({ milk: 0.72, sugar: 0.5 * (1 - u) }));
  form.string((t) => { const a = Math.PI * (1 + t); return [0.43 * Math.cos(a), 0.885 + 0.075 * Math.sin(a) - 0.055 * (0.5 - 0.5 * Math.cos(15 * a)), 0.3]; }, 0.050, WHITE, 60);
  return glows(form, [0, 0.905, 0.32], [0.36, 0.052, 0.12], WARM);
}
export const kind: Kind = { make: vent, tall: 1, shows: 0 };
