import { Form, type Dye, type Paint } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** How high the roof of its hollow is above the ground, at a place along it. */
const roof = (x: number): number => 0.83 * Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 7)) - 0.30;
const SHADE: Paint = { dye: [34, 30, 104], share: 0.08, milk: 0.60 }, SEA: Dye = [96, 206, 206], PEACH: Dye = [255, 140, 110], BUD: Dye = [255, 246, 226];
/** Old reef: many round corals that have grown together to a rock, which juts out to both sides, and below it a hollow, open left and right, in which the small are safe. No smooth rims and no rose: it must never look like a mouth. */
function hollow(): Form {
  const form = new Form();
  // Behind, the mass of it, then the shade below: that is its back, one swims past before it.
  for (const [x, y, r] of [[-0.70, 0.72, 0.28], [0.72, 0.71, 0.28], [-0.30, 0.76, 0.32], [0.34, 0.74, 0.33], [0.02, 0.80, 0.28]] as const) form.ball([x, y, -0.1], [1.05 * r, 0.80 * r, r], { milk: 0.72, sugar: 0.25 }, 13, 20);
  form.skin(30, 16, (u, a) => { const x = 0.80 * (1 - 2 * u), h = roof(x / 0.80), c = Math.cos(a); return [x, 0.5 * (h - 0.30) + 0.5 * (h + 0.30) * c, 0.3 + 0.02 * Math.sin(a)]; }, () => 0.03, () => SHADE, 1);
  // Its roof: one round cushion beside the other, each in a sugar of its own, with small buds on some.
  const CUSHIONS = [[-0.93, 0.585, 0.110, 0], [-0.74, 0.595, 0.140, 1], [-0.50, 0.590, 0.125, 0], [-0.27, 0.600, 0.145, 2], [0.0, 0.590, 0.125, 0], [0.25, 0.605, 0.150, 1], [0.52, 0.590, 0.130, 0], [0.75, 0.600, 0.145, 2], [0.94, 0.585, 0.108, 0]] as const;
  for (const [x, y, r, which] of CUSHIONS) form.ball([x, y, 0.4], [1.12 * r, 0.86 * r, r], { ...(which === 1 && { dye: SEA, share: 0.25 }), ...(which === 2 && { dye: PEACH, share: 0.25 }), milk: 0.80, sugar: 0.5 }, 11, 16);
  for (const [x, y, r] of CUSHIONS.filter((_, i) => i % 2)) for (let i = 0; i < 5; i++) form.ball([x + r * (0.36 * i - 0.72), y + 0.8 * r - 0.22 * r * Math.abs(i - 2) ** 1.5, 0.45], [0.026, 0.032, 0.026], { dye: BUD, share: 0.2, milk: 0.95 }, 6, 8);
  return form;
}
export const kind: Kind = { make: hollow, tall: 1, shows: 0 };
