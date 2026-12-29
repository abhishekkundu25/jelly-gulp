import { Form, smooth, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const RIB: Paint = { milk: 0.85 }, WIDE = 1.62;
/** How far a fan reaches at an angle beside straight up: a round leaf with soft lobes, which draws in towards its foot. */
const rim = (a: number): number => (0.90 - 0.30 * smooth(0.5, 1.62, Math.abs(a))) * (1 + 0.030 * Math.cos(8 * a + 1) + 0.012 * Math.cos(15 * a)) * Math.sqrt(Math.max(0, 1 - (Math.abs(a) / 1.70) ** 9));
/** A fan coral with its foot at `x`, `high` times as high: one clear leaf of jelly over a tree of soft ribs. */
export function fanAt(form: Form, x = 0, high = 1, z = 0, lean = 0, ribs = 7): Form {
  const at = (a: number, r: number): Point => { const far = high * r * rim(a), way = a + lean; return [x + far * Math.sin(way), high * 0.13 + far * Math.cos(way), z + high * 0.05 * Math.sin(5 * a + 1) * r]; };
  form.veil((s, t) => at(WIDE * (2 * s - 1), 0.05 + 0.95 * t), { rays: 16, full: 14, rows: 84, steps: 6, hangs: 1 });
  limb(form, (u) => [x + high * 0.02 * Math.sin(4 * u), high * (-0.06 + 0.25 * u), z], (u) => high * (0.036 - 0.012 * u), { rows: 5, round: 8, paint: () => RIB });
  // Each rib parts into two on its way out.
  for (let i = 0; i < ribs; i++) for (const side of [-1, 1]) { const a = (2.7 * (i - 0.5 * (ribs - 1))) / ribs, to = a + (0.62 / ribs) * side; limb(form, (u) => at(a * smooth(-0.1, 0.30, u) + (to - a) * smooth(0.30, 0.9, u), 0.02 + 0.91 * u), (u) => high * 0.017 * (1 - 0.75 * u), { rows: 9, round: 6, paint: () => RIB }); }
  return form;
}
export const kind: Kind = { make: () => fanAt(new Form()), tall: 1, shows: 0 };
