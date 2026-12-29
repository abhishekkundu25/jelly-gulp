import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const BODY: Paint = { milk: 0.80 }, TIP: Paint = { dye: [255, 250, 240], share: 0.35, milk: 0.9 };
/** A bush of thick soft fingers, each with a round tip in sugar. */
function branch(): Form {
  const form = new Form();
  const grow = ([x, y, z]: Point, way: number, long: number, thick: number, left: number, seed: number): void => {
    const bend = 0.35 * Math.sin(7 * seed), to = (u: number): Point => [x + long * u * Math.sin(way + bend * u), y + long * u * Math.cos(way + bend * u), z + 0.06 * Math.sin(5 * seed) * u];
    if (left) for (const side of [-1, 1]) grow(to(0.80), way + bend + side * (0.42 + 0.14 * Math.sin(11 * seed + side)), long * 0.74, thick * 0.80, left - 1, seed * 1.7 + side);
    limb(form, to, (u) => thick * (1 - 0.12 * u) * (left ? 1 : Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.72) / 0.28) ** 2)) * (1 + 0.16 * u)), { rows: left ? 6 : 10, round: 9, paint: (u) => (left ? BODY : { ...BODY, ...(u > 0.45 && TIP), sugar: 0.6 * u }) });
  };
  for (const [x, way, long, seed] of [[-0.20, -0.62, 0.34, 1.1], [0.20, 0.60, 0.36, 2.3], [0.02, -0.05, 0.42, 3.2]] as const) grow([x, -0.06, 0], way, long, 0.072, 2, seed);
  return form;
}
export const kind: Kind = { make: branch, tall: 1, shows: 0 };
