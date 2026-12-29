import { capped, Form, mixed, smooth, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const WINE: Dye = [84, 14, 58], ROSE: Dye = [214, 74, 120], CANDY: Dye = [255, 176, 150];
/** Its line: from below the picture, where it comes out of the kraken, up in one long bow, and at its end it rolls over like a leaf of fern. The tip is ahead. */
const LINE = (t: number): Point => {
  const until = 0.70, k = Math.min(1, t / until), x = -1 + 1.50 * k, y = -0.10 + 0.22 * Math.sin(2.5 * k) - 0.06 * k;
  if (t <= until) return [x, y, 0];
  const w = 5.0 * ((t - until) / (1 - until)), r0 = 0.27, r = r0 * Math.exp(-0.21 * w), [mx, my] = [0.50, y + 0.0 + r0];
  return [mx + r * 1.0 * Math.sin(w) + 0.22 * smooth(0, 1.4, w), my - r * Math.cos(w), 0];
};
const thick = (t: number): number => 0.150 * (1 - 0.74 * t ** 0.9) * capped(t, 0.02, 0.03);
/** One arm of the kraken: it reaches for you alone, and its tip is what one bites off. Along its inner side lie round buttons of candy. */
const arm = (): Form => {
  const form = new Form();
  limb(form, LINE, thick, { rows: 120, round: 26, paint: (_, a) => { const inner = smooth(0.1, -0.7, Math.cos(a)); return { dye: mixed(WINE, ROSE, inner), share: 0.06, milk: 0.10 + 0.34 * inner }; } });
  for (let i = 0; i < 15; i++) { const t = 0.12 + 0.052 * i, [x, y] = LINE(t), [p, q] = LINE(t + 0.004), far = Math.hypot(p - x, q - y), r = thick(t); form.ball([x + ((q - y) / far) * r * 0.80, y - ((p - x) / far) * r * 0.80, 0.45 * r], [0.30 * r, 0.30 * r, 0.22 * r], { dye: CANDY, share: 0.04, milk: 0.55 }, 7, 10); }
  return form;
};
export const kind: Kind = { make: arm, tall: 0.62, shows: 0, keeps: 0.55, light: [0.30, 0.05, 0.05] };
