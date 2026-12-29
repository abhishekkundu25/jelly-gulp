import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const HULL: Paint = { dye: [255, 246, 236], milk: 0.95 }, KEEL: Paint = { dye: [222, 74, 104], milk: 0.8 }, MAST: Paint = { dye: [214, 150, 96], milk: 0.9 };
/** A small sailing boat on the water, as one sees it from below: its keel, its round hull, and above the waves two sails. 1 from its keel to its rail, its mast three times as high. */
export function yacht(): Form {
  const form = new Form();
  form.skin(12, 14, (u, a) => [0.10 + 0.22 * (1 - 0.35 * u) * Math.cos(a) - 0.10 * u, -0.30 - 0.52 * u, 0.05 * Math.sin(a)], () => 0.1, () => KEEL).ball([0, -0.82, 0], [0.30, 0.07, 0.07], KEEL, 8, 12);
  form.skin(26, 16, (u, a) => { const x = 1.05 * (1 - 2 * u), wide = Math.max(0, 1 - Math.abs(2 * u - 1) ** 2.6) ** 0.7, c = Math.cos(a), top = 0.22 + 0.10 * Math.max(0, x) ** 2; return [x + 0.08 * c, top - 0.60 * wide * (0.5 - 0.5 * Math.sign(c) * Math.abs(c) ** 0.7), 0.25 * wide * Math.sin(a)]; }, () => 0.1, () => HULL);
  form.string((t) => { const x = 1.04 * (1 - 2 * t); return [x, 0.23 + 0.10 * Math.max(0, x) ** 2, 0.1]; }, 0.035, { dye: [120, 200, 214] as Dye, milk: 1 }, 20);
  limb(form, (u): Point => [0.04, 0.2 + 1.95 * u, 0], () => 0.026, { rows: 5, round: 8, paint: () => MAST });
  for (const [from, to] of [[0.10, 0.92], [-0.02, -0.88]] as const) form.skin(12, 14, (u, a) => { const k = 0.5 + 0.5 * Math.cos(a), w = (to - from) * (1 - u) ** 0.9; return [from + w * k, 0.42 + 1.62 * u + 0.06 * k, 0.05 * Math.sin(a) + 0.1 * k]; }, () => 0.05, () => ({ ...WHITE, dye: from > 0 ? [255, 250, 244] as Dye : [255, 176, 170] as Dye }));
  return form;
}
export const kind: Kind = { make: yacht, tall: 1, shows: 0 };
