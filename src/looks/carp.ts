import { capped, Form, hill, smooth, through, type Dye, type Point, type Surface } from "./form.ts";

const HIGH = through(0.200, 0.265, 0.315, 0.350, 0.365, 0.360, 0.335, 0.290, 0.235, 0.175, 0.125, 0.092, 0.070), DEEP = through(0.200, 0.245, 0.275, 0.290, 0.290, 0.275, 0.245, 0.200, 0.150, 0.105, 0.075, 0.055, 0.045);
/** Large scales, each over the two behind it: how much a place lies in the soft light of one, 0 to 1. */
function light(u: number, a: number): number {
  const at = (u - 0.30) / 0.078, wide = Math.PI / 6.5;
  let most = 0;
  for (let row = Math.floor(at); row <= Math.floor(at) + 1; row++) {
    const k = a / wide + 0.5 * (row & 1), off = k - Math.round(k), down = at - row;
    // Round behind, and where the one before it lies over it, darker.
    most = Math.max(most, smooth(1.0, 0.42, Math.hypot(1.75 * off, 1.25 * down)) * (0.45 + 0.55 * smooth(-0.45, 0.35, down)));
  }
  return most * smooth(0.27, 0.34, u) * smooth(0.95, 0.80, u) * smooth(-0.95, -0.55, Math.cos(a));
}
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.19, 0.03), nape = 0.040 * hill(u - 0.30, 0.13) * Math.max(0, cos), rims = 0.010 * light(u, a);
  return [1 - 1.44 * u, HIGH(u) * front * cos * (cos < 0 ? 1.0 : 1.02) + nape, DEEP(u) * front * sin * (1 + rims)];
};
const AMBER: Dye = [255, 150, 34], GILT: Dye = [255, 214, 96], VEIL: Dye = [255, 150, 70];
const between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
const GOLD = { dye: VEIL, share: 0.05 } as const, bow = (from: Point, by: Point, to: Point) => (t: number): Point => [0, 1, 2].map((k) => (1 - t) ** 2 * from[k]! + 2 * t * (1 - t) * by[k]! + t * t * to[k]!) as unknown as Point;
/** The giant of the Tide Pool: a carp who has always been there. Light lies in each of its scales, and nobody has ever seen it hurry. */
export const carp = (): Form => new Form()
  .petal([-0.38, 0.035, -0.01], { way: 2.62, long: 0.66, spread: 0.72, foot: 0.050, curl: 0.34, wave: 0.05, rays: 8, full: 2.4, tongues: 3, hangs: 0, paint: GOLD, rows: 44, steps: 14 })
  .petal([-0.38, -0.035, 0.01], { way: -2.66, long: 0.70, spread: 0.72, foot: 0.050, curl: -0.36, wave: 0.05, rays: 8, full: 2.4, tongues: 3, hangs: 0, paint: GOLD, rows: 44, steps: 14 })
  .petal([0.12, 0.225, 0], { way: 1.93, long: 0.31, spread: 0.55, foot: 0.39, curl: 0.50, wave: 0.03, rays: 12, full: 3.6, tongues: 5, lean: 0.30, paint: GOLD, rows: 64, steps: 10 })
  .petal([-0.12, -0.24, 0], { way: -2.25, long: 0.28, spread: 0.6, foot: 0.10, curl: -0.5, wave: 0.03, rays: 5, tongues: 2, paint: GOLD, rows: 28, steps: 9 })
  .petal([0.44, -0.20, -0.18], { way: -2.35, long: 0.36, spread: 0.7, foot: 0.03, out: -0.14, curl: -0.45, wave: 0, rays: 5, hangs: 2, paint: GOLD, rows: 26, steps: 9 })
  .string(bow([0.900, -0.135, -0.085], [1.06, -0.24, -0.10], [0.93, -0.50, -0.09]), 0.017, { dye: GILT, share: 0.1, milk: 0.5 }, 22, 1)
  .skin(150, 100, skin, DEEP, (u, a) => { const lit = light(u, a), belly = smooth(-0.30, -0.90, Math.cos(a)); return { dye: between(AMBER, GILT, Math.max(lit, 0.9 * belly)), share: 0.10, milk: 0.10 + 0.62 * lit + 0.34 * belly * (1 - lit) }; })
  .petal([0.42, -0.17, 0.235], { way: -2.45, long: 0.46, spread: 0.95, foot: 0.02, out: 0.12, curl: -0.35, wave: 0, rays: 6, hangs: 2, paint: GOLD, isLeaf: true, rows: 34, steps: 11 })
  .mouth(skin, { fits: true, cap: 0.17, wide: 0.72, low: 0.40, up: 0.22, along: 0.045, thin: 0.020, thick: 0.030, rises: 0.40, dye: [255, 236, 190] })
  .string(bow([0.880, -0.140, 0.110], [1.07, -0.27, 0.15], [0.86, -0.60, 0.15]), 0.020, { dye: GILT, share: 0.1, milk: 0.5 }, 24, 1)
  .eye([0.750, 0.085, -0.215], 0.044, { lid: 0.20 }).eye([0.750, 0.085, 0.215], 0.044, { lid: 0.20 });
