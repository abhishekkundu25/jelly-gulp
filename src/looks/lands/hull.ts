import { Form, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

/** A great ship that lies on the ground, far away: its hull with a row of windows, three masts, and what is left of its sails. 1 high up to its rail, and four times as long. */
function hull(): Form {
  const form = new Form(), rail = (x: number): number => 0.86 + 0.16 * Math.max(0, x / 2) ** 2 + 0.20 * Math.max(0, -x / 2 - 0.45) * 2;
  form.skin(40, 12, (u, a) => { const x = 2.1 * (1 - 2 * u), c = Math.cos(a), top = rail(x), low = -0.1 + 0.55 * Math.max(0, x - 1.1) ** 1.6; return [x + 0.22 * Math.max(0, x - 1.2) * c, 0.5 * (top + low) + 0.5 * (top - low) * Math.sign(c) * Math.abs(c) ** 0.5, 0.2 * Math.sin(a)]; }, () => 0.2);
  for (const [x, high, lean] of [[-1.15, 1.9, -0.10], [0.05, 2.35, 0.12], [1.15, 1.8, 0.24]] as const) {
    form.string((t): Point => [x + lean * t * t, 0.7 + (high - 0.7) * t, 0], 0.035, {}, 8), form.string((t): Point => [x + lean * 0.4 - 0.42 + 0.84 * t, 0.7 + 0.62 * (high - 0.7), 0], 0.022, {}, 6);
    form.veil((s, t): Point => [x + lean * 0.4 + (0.76 * s - 0.38) * (1 - 0.15 * t), 0.7 + 0.61 * (high - 0.7) - (0.52 - 0.22 * Math.abs(Math.sin(4.5 * s + x))) * t, 0], { rays: 4, full: 20, rows: 14, steps: 4 });
  }
  form.string((t) => { const x = 2.02 * (1 - 2 * t); return [x, rail(x) - 0.03 - 0.03 * Math.abs(Math.sin(9 * x)), 0.25]; }, 0.024, WHITE, 60).string((t) => { const x = 1.85 * (1 - 2 * t); return [x, 0.34 + 0.05 * x * x, 0.25]; }, 0.016, WHITE, 24);
  for (let i = 0; i < 8; i++) form.ball([-1.55 + 0.42 * i, 0.60 + 0.02 * i, 0.25], [0.055, 0.055, 0.05], WHITE, 6, 10);
  return form;
}
export const kind: Kind = { make: hull, tall: 1, shows: 0 };
