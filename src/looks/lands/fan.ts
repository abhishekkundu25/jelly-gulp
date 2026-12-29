import { Form, smooth, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const STEM: Paint = { milk: 0.85 }, WIDE = 1.12;
/** How far it reaches at an angle beside straight up: round, with a rim in soft waves. */
const rim = (a: number): number => 0.86 * (1 - 0.16 * Math.abs(a) ** 2.2) * (1 + 0.045 * Math.cos(9 * a + 1));
const at = (a: number, r: number): Point => [r * rim(a) * Math.sin(a), 0.10 + r * rim(a) * Math.cos(a), 0.06 * Math.sin(5 * a) * r];
/** A fan coral: one clear leaf of jelly over a tree of soft ribs. */
function fan(): Form {
  const form = new Form().veil((s, t) => { const a = WIDE * (2 * s - 1); return at(a, 0.06 + 0.94 * t); }, { rays: 13, full: 9, rows: 44, steps: 8, hangs: 1 });
  limb(form, (u) => [0.02 * Math.sin(4 * u), -0.06 + 0.24 * u, 0], (u) => 0.034 - 0.012 * u, { rows: 5, round: 8, paint: () => STEM });
  // Each rib parts into two on its way out.
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) { const a = 0.42 * (i - 2), to = a + 0.105 * side; limb(form, (u) => at(a * smooth(0, 0.35, u) + (to - a) * smooth(0.35, 0.9, u), 0.03 + 0.90 * u), (u) => 0.017 * (1 - 0.72 * u), { rows: 10, round: 6, paint: () => STEM }); }
  return form;
}
export const kind: Kind = { make: fan, tall: 1, shows: 0 };
