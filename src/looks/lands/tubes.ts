import { Form, smooth, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** Tube corals like a handful of soft candies, open above, one looks into them. */
function tubes(): Form {
  const form = new Form();
  for (const [x, z, high, wide, lean] of [[-0.24, -0.1, 0.78, 0.115, -0.22], [0.26, -0.1, 0.66, 0.110, 0.26], [0.03, -0.05, 1.0, 0.125, 0.03], [-0.40, 0.1, 0.44, 0.100, -0.42], [0.42, 0.1, 0.38, 0.095, 0.44], [0.13, 0.12, 0.52, 0.115, 0.12]] as const) {
    const at = (u: number, r: number, a: number): Point => [x + lean * u * high + r * Math.cos(a), -0.05 + u * high + 0.22 * r * Math.sin(a), z + 0.9 * r * Math.sin(a)];
    form.skin(16, 18, (u, a) => at(u, wide * (0.72 + 0.28 * u + 0.16 * smooth(0.86, 1, u)) * (1 + 0.04 * Math.sin(26 * u)), a), () => wide, (u) => ({ milk: 0.70 + 0.25 * smooth(0.88, 1, u), sugar: 0.7 * smooth(0.80, 1, u) }));
    form.ball([x + lean * high, -0.05 + high, z], [1.02 * wide, 0.26 * wide, 0.5 * wide], { dye: [70, 20, 96], share: 0.30, milk: 0.55 }, 6, 16);
  }
  return form;
}
export const kind: Kind = { make: tubes, tall: 1, shows: 0 };
