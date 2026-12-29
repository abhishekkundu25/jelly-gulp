import { capped, Form, smile, smooth, through, type Dye, type Point, type Surface } from "./form.ts";
import type { Kind } from "./shapes.ts";

const HIGH = through(0.110, 0.165, 0.190, 0.195, 0.185, 0.160, 0.125, 0.085, 0.055, 0.040), CREAM: Dye = [255, 250, 238];
const skin: Surface = (u, a) => { const cos = Math.cos(a), r = HIGH(u) * capped(u, 0.11); return [1 - 1.55 * u, r * cos * (cos < 0 ? 1.1 : 0.95), 0.86 * r * Math.sin(a)]; };
/** One of its two wings: long, swept back, with a rounded tip, as thin as a leaf of sugar. */
const wing = (form: Form, side: number): Form => form.veil((s, t): Point => {
  const root = 0.46 - 0.34 * s, reach = 0.92 * t * (1 - 0.62 * s ** 1.6), sweep = 0.52 * reach ** 1.25;
  return [root - sweep, 0.05 + reach * (side > 0 ? 0.52 : 0.78) + 0.03 * t * Math.sin(8 * s), side * (0.12 + 0.55 * reach)];
}, { rays: 7, full: 3.4, rows: 22, steps: 7, hangs: 2 });
/** The food of the Open Blue: a flying fish of fruit jelly, with wings that light falls through. Hundreds of them turn as one. */
export const kind: Kind = { tall: 0.50, shows: 0.30, make: () => wing(new Form(), -1)
  .petal([-0.50, 0.02, 0], { way: 2.45, long: 0.36, spread: 0.34, foot: 0.03, curl: 0.15, wave: 0, rays: 3, hangs: 0, rows: 10, steps: 4 })
  .petal([-0.50, -0.02, 0], { way: -2.35, long: 0.48, spread: 0.34, foot: 0.03, curl: -0.20, wave: 0, rays: 3, hangs: 0, rows: 10, steps: 4 })
  .skin(28, 20, skin, (u) => 0.86 * HIGH(u), (_, a) => { const pale = smooth(0.05, -0.55, Math.cos(a)); return { ...(pale > 0 && { dye: CREAM, share: 1 - 0.8 * pale }), milk: 0.55 * pale }; })
  .veil((s, t): Point => { const root = 0.46 - 0.34 * s, reach = 0.92 * t * (1 - 0.62 * s ** 1.6); return [root - 0.52 * reach ** 1.25, 0.03 + 0.40 * reach + 0.03 * t * Math.sin(8 * s), 0.12 + 0.60 * reach]; }, { rays: 7, full: 3.4, rows: 22, steps: 7, hangs: 2 })
  .string(smile(skin, 0.030, 0.70, 0.012), 0.010, { dye: [255, 240, 240] }, 12)
  .eye([0.80, 0.040, -0.110], 0.052).eye([0.775, 0.040, 0.135], 0.060) };
