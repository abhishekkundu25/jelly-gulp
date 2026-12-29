import { Form, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

/** A stem as high as a house, with long leaves to both sides and a ball of air at the foot of each. */
function kelp(): Form {
  const form = new Form(), line = (u: number): Point => [0.030 * Math.sin(6 * u), -0.02 + 1.02 * u, 0];
  for (let i = 0; i < 13; i++) { const u = 0.10 + 0.068 * i, side = i % 2 ? 1 : -1, [x, y] = line(u); form.petal([x, y, 0], { way: Math.PI / 2 - side * 1.15, long: 0.17 - 0.004 * i, spread: 0.16, foot: 0.006, curl: side * 0.7, wave: 0.01, rays: 2, full: 2.2, rows: 10, steps: 7, hangs: 1 }); }
  limb(form, line, (u) => 0.011 * (1 - 0.6 * u), { rows: 26, round: 7, paint: () => ({ milk: 0.3 }) });
  for (let i = 0; i < 13; i++) { const u = 0.10 + 0.068 * i, side = i % 2 ? 1 : -1, [x, y] = line(u); form.ball([x + side * 0.014, y + 0.004, 0], [0.013, 0.016, 0.013], {}, 6, 9); }
  return form;
}
export const kind: Kind = { make: kelp, tall: 1, shows: 0 };
