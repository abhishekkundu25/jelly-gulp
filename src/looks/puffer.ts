import { Form, hill, smooth, type Dye, type Surface } from "./form.ts";

/** Nearly a ball: so far from its middle, which lies here, and hardly longer than high. */
const HALF = 0.62, MIDDLE = 1 - HALF * 1.03;
const skin: Surface = (u, a) => {
  const way = Math.PI * u, cos = Math.cos(a), r = HALF * Math.sin(way) * (1 + 0.05 * hill(u - 0.42, 0.2) * Math.max(0, -cos));
  // Its lips are always a little pushed out, as if it had been asked something.
  return [MIDDLE + HALF * 1.03 * Math.cos(way) + 0.050 * hill(u, 0.085), r * cos - 0.015 * smooth(0.4, 0, u), 0.98 * r * Math.sin(a)];
};
/** Freckles on its back, each between two of the row before it. */
const freckle = (u: number, a: number): number => { const at = (u - 0.42) / 0.135, row = Math.round(at), k = a / (Math.PI / 5) + 0.5 * (row & 1), off = (k - Math.round(k)) * (Math.PI / 5) * HALF * Math.sin(Math.PI * u); return row < 0 || row > 3 ? 0 : smooth(1.25, 0.75, Math.hypot((at - row) * 0.25, off) / (0.060 - 0.008 * row)); };
const PALE: Dye = [255, 240, 206], belly = (a: number): number => smooth(-0.15, -0.55, Math.cos(a) + 0.05 * Math.sin(3 * a));
/** The first who hunts: a ball of bad temper with fins much too small for it. As it winds up it blows itself up, and as it rushes it lets go of all that. */
export const puffer = (): Form => new Form()
  .petal([-0.20, 0.02, 0], { way: Math.PI, long: 0.27, spread: 1.15, foot: 0.075, full: 3, rays: 4, tongues: 3, hangs: 0, rows: 28, steps: 8 })
  .petal([0.10, 0.52, 0], { way: 2.20, long: 0.24, spread: 1.1, foot: 0.070, curl: 0.25, rays: 3, rows: 22, steps: 7 })
  .petal([0.06, -0.50, 0], { way: -2.30, long: 0.18, spread: 1.0, foot: 0.055, curl: -0.25, rays: 3, rows: 20, steps: 6 })
  .petal([0.34, -0.06, -0.56], { way: -2.9, long: 0.22, spread: 1.5, foot: 0.03, out: -0.18, hangs: 2, rays: 4 })
  .skin(76, 80, skin, (u) => HALF * Math.sin(Math.PI * u), (u, a) => ({ dye: PALE, share: 1 - 0.92 * belly(a) - 0.62 * freckle(u, a) * (1 - belly(a)), milk: 0.55 * belly(a) + 0.30 * freckle(u, a) * (1 - belly(a)) }))
  .petal([0.26, -0.08, 0.60], { way: -2.95, long: 0.27, spread: 1.9, foot: 0.02, out: 0.16, hangs: 2, rays: 4, isLeaf: true, rows: 26, steps: 8 })
  .mouth(skin, { fits: true, cap: 0.42, wide: 0.36, low: 0.14, up: -0.16, along: 0.125, thin: 0.026, thick: 0.036, rises: 0.45, dye: [196, 176, 255] })
  .eye([0.715, 0.235, -0.410], 0.120, { lid: 0.48 }).eye([0.715, 0.235, 0.410], 0.120, { lid: 0.48 });
