import { Form, hill, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

/** An old arch, as high as 1 and half as wide again, one swims through below. */
function arch(): Form {
  const form = new Form(), line = (u: number): Point => { const a = Math.PI * u; return [-0.62 * Math.cos(a) * (1 + 0.10 * Math.sin(3 * a)), -0.12 + 0.94 * Math.sin(a) ** 0.72, 0]; };
  return limb(form, line, (u) => 0.155 * (1 + 0.55 * Math.abs(2 * u - 1) ** 3) * (1 + 0.12 * Math.sin(17 * u + 1) + 0.10 * hill(u - 0.36, 0.05) + 0.12 * hill(u - 0.7, 0.04)), { rows: 54, round: 20, flat: () => 1.2, paint: (u, a) => ({ milk: 0.35 + 0.15 * Math.sin(9 * u), sugar: 0.5 * Math.max(0, Math.cos(a)) }) });
}
export const kind: Kind = { make: arch, tall: 1, shows: 0 };
