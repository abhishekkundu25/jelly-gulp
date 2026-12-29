import { capped, Form, hill, smooth, through, type Dye, type Point, type Surface } from "./form.ts";

const HIGH = through(0.200, 0.265, 0.315, 0.350, 0.365, 0.360, 0.335, 0.290, 0.235, 0.180, 0.135, 0.110, 0.100), DEEP = through(0.200, 0.245, 0.275, 0.290, 0.290, 0.275, 0.245, 0.200, 0.150, 0.105, 0.075, 0.055, 0.045);
/** Large scales, each over the two behind it: how near a place is to the round rim of one, and how far down in it, 0 to 1. */
function scale(u: number, a: number): number {
  const at = u / 0.066, row = Math.floor(at), round_ = a / (Math.PI / 7) + 0.5 * (row & 1), off = 2 * (round_ - Math.floor(round_)) - 1, down = at - row - 0.42 * (1 - off * off);
  return down < 0 ? 1 + down : down;
}
const scaled = (u: number, a: number): number => smooth(0.235, 0.30, u) * smooth(0.90, 0.80, u) * smooth(-0.92, -0.70, Math.cos(a));
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.19), nape = 0.040 * hill(u - 0.30, 0.13) * Math.max(0, cos), gill = 0.055 * hill(u - 0.215 - 0.03 * sin * sin, 0.011) * smooth(0.9, 0.5, Math.abs(cos)), rims = 0.022 * scaled(u, a) * scale(u, a) ** 3;
  return [1 - 1.44 * u, HIGH(u) * front * cos * (cos < 0 ? 1.0 : 1.02) + nape, DEEP(u) * front * sin * (1 - gill + rims)];
};
const LIGHT: Dye = [255, 226, 120], AMBER: Dye = [255, 150, 30], VEIL: Dye = [255, 206, 104];
const GOLD = { dye: VEIL, share: 0.10 } as const, bow = (from: Point, by: Point, to: Point) => (t: number): Point => [0, 1, 2].map((k) => (1 - t) ** 2 * from[k]! + 2 * t * (1 - t) * by[k]! + t * t * to[k]!) as unknown as Point;
/** The giant of the Tide Pool: a carp who has always been there. Light lies in each of its scales, and nobody has ever seen it hurry. */
export const carp = (): Form => new Form()
  .petal([-0.42, 0.045, -0.01], { way: 2.62, long: 0.66, spread: 0.72, foot: 0.050, curl: 0.34, wave: 0.05, rays: 8, full: 2.4, tongues: 3, hangs: 0, paint: GOLD, rows: 44, steps: 14 })
  .petal([-0.42, -0.045, 0.01], { way: -2.66, long: 0.70, spread: 0.72, foot: 0.050, curl: -0.36, wave: 0.05, rays: 8, full: 2.4, tongues: 3, hangs: 0, paint: GOLD, rows: 44, steps: 14 })
  .petal([0.12, 0.225, 0], { way: 1.93, long: 0.31, spread: 0.55, foot: 0.39, curl: 0.50, wave: 0.03, rays: 12, full: 3.6, tongues: 5, lean: 0.30, paint: GOLD, rows: 64, steps: 10 })
  .petal([-0.12, -0.24, 0], { way: -2.25, long: 0.28, spread: 0.6, foot: 0.10, curl: -0.5, wave: 0.03, rays: 5, tongues: 2, paint: GOLD, rows: 28, steps: 9 })
  .petal([0.44, -0.20, -0.18], { way: -2.35, long: 0.36, spread: 0.7, foot: 0.03, out: -0.14, curl: -0.45, wave: 0, rays: 5, hangs: 2, paint: GOLD, rows: 26, steps: 9 })
  .string(bow([0.900, -0.135, -0.085], [1.06, -0.24, -0.10], [0.93, -0.50, -0.09]), 0.017, { dye: AMBER, share: 0.2 }, 22, 1)
  .skin(150, 84, skin, DEEP, (u, a) => { const on = scaled(u, a), rim = on * smooth(0.55, 0.95, scale(u, a)), belly = smooth(-0.35, -0.85, Math.cos(a)); return { dye: rim > 0.02 || belly > 0.3 ? LIGHT : AMBER, share: 0.12 * (1 - rim), milk: 0.34 * rim + 0.24 * belly }; })
  .petal([0.42, -0.17, 0.235], { way: -2.45, long: 0.46, spread: 0.95, foot: 0.02, out: 0.12, curl: -0.35, wave: 0, rays: 6, hangs: 2, paint: GOLD, isLeaf: true, rows: 34, steps: 11 })
  .mouth(skin, { along: 0.045, wide: 0.80, up: 0.016, thin: 0.013, thick: 0.030, rises: 0.40, dye: [255, 214, 150] })
  .string(bow([0.880, -0.140, 0.110], [1.07, -0.27, 0.15], [0.86, -0.60, 0.15]), 0.020, { dye: AMBER, share: 0.2 }, 24, 1)
  .eye([0.765, 0.085, -0.150], 0.040, { lid: 0.20 }).eye([0.730, 0.080, 0.205], 0.046, { lid: 0.20 });
