import { Form, type Paint, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

const MOSS: Paint = { milk: 0.80, sugar: 0.4 }, LEAF: Paint = { dye: [104, 170, 62], share: 0.25 }, PALE: Paint = { dye: [176, 200, 92], share: 0.2 };
/** Where the Old Turtle rests: a flat hollow of round mossy stones, and broad leaves that rise at both sides and meet above it like a bower. Its leaves meet at 1.6, and it is three wide. */
function nest(): Form {
  const form = new Form();
  const leaf = (side: number, foot: number, over: number, high: number, wide: number, z: number, paint: Paint): Form => form.veil((s, t): Point => {
    // It rises outside, bows over the middle and hangs down a little at its tip.
    const y = high * 1.02 * Math.sin(1.85 * t), x = foot - over * t ** 1.7, half = wide * Math.sin(Math.PI * (0.06 + 0.94 * t) ** 0.8) * (2 * s - 1), way = 1.57 - 1.35 * t;
    return [side * (x + half * Math.sin(way)), y + half * Math.cos(way), z];
  }, { rays: 3, full: 6, rows: 12, steps: 20, hangs: 1, paint });
  for (const side of [-1, 1]) leaf(side, 1.30, 1.50, 1.42, 0.115, -0.30, PALE), leaf(side, 1.42, 1.62, 1.66, 0.150, -0.25, LEAF), leaf(side, 1.50, 1.05, 1.05, 0.120, -0.2, PALE), leaf(side, 1.52, 0.25, 0.62, 0.100, -0.18, LEAF);
  for (const [x, y, r] of [[-1.24, 0.06, 0.21], [-0.92, 0.03, 0.18], [-0.60, 0.00, 0.155], [-0.30, -0.02, 0.145], [0, -0.03, 0.15], [0.31, -0.02, 0.145], [0.61, 0.00, 0.155], [0.93, 0.03, 0.18], [1.25, 0.06, 0.21]] as const) form.ball([x, y, 0.1 * Math.cos(4 * x)], [1.15 * r, 0.80 * r, r], MOSS, 10, 16);
  return form;
}
export const kind: Kind = { make: nest, tall: 1, shows: 0 };
