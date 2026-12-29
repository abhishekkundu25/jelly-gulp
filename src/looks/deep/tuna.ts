import { capped, Form, mixed, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.090, 0.200, 0.272, 0.305, 0.312, 0.298, 0.262, 0.206, 0.140, 0.080, 0.042, 0.030), DEEP = through(0.080, 0.165, 0.220, 0.245, 0.248, 0.236, 0.206, 0.160, 0.108, 0.062, 0.036, 0.034);
/** An almond, and as firm as one. */
const skin: Surface = (u, a) => { const front = capped(u, 0.10), cos = Math.cos(a); return [1 - 1.66 * u, HIGH(u) * front * cos, DEEP(u) * front * Math.sin(a)]; };
const BLUE: Dye = [44, 92, 220], PEARL: Dye = [244, 248, 255], LEMON: Paint = { dye: [255, 214, 70], share: 0.05 };
/** One horn of its tail. */
const moon = (side: number) => (s: number, t: number): Point => [-0.63 - 0.36 * t ** 1.9 + (0.5 - s) * 0.15 * (1 - 0.90 * t ** 1.6), side * 0.56 * Math.sin(1.35 * t), 0];
/** The food of the Whale Road: strong and quick, in shoals that hurry by. Its tail is a thin new moon, and a row of little lemon sails runs up to it. */
const tuna = (): Form => {
  const form = new Form().veil(moon(1), { rays: 3, full: 6, rows: 8, steps: 9, hangs: 0, paint: { dye: BLUE, share: 0.35 } }).veil(moon(-1), { rays: 3, full: 6, rows: 8, steps: 9, hangs: 0, paint: { dye: BLUE, share: 0.35 } })
    .petal([0.03, 0.235, 0], { way: 1.95, long: 0.36, spread: 0.16, foot: 0.055, curl: 0.60, wave: 0, rays: 2, paint: LEMON, rows: 9, steps: 5 })
    .petal([-0.05, -0.215, 0], { way: -1.95, long: 0.34, spread: 0.16, foot: 0.050, curl: -0.60, wave: 0, rays: 2, paint: LEMON, rows: 9, steps: 5 });
  for (let i = 0; i < 4; i++) for (const side of [1, -1]) { const x = -0.20 - 0.095 * i, high = HIGH((1 - x) / 1.66); form.petal([x, side * high * 0.70, 0], { way: side * 2.35, long: 0.085 - 0.008 * i, spread: 0.7, foot: 0.018, wave: 0, rays: 1, paint: LEMON, rows: 5, steps: 2 }); }
  return form.skin(28, 22, skin, DEEP, (_, a) => { const pale = smooth(0.25, -0.35, Math.cos(a)); return { dye: mixed(BLUE, PEARL, pale), share: 0.42 - 0.20 * pale, milk: 0.10 + 0.40 * pale }; })
    .petal([0.36, -0.05, 0.225], { way: -2.95, long: 0.36, spread: 0.36, foot: 0.03, out: 0.10, hangs: 2, wave: 0, rays: 2, isLeaf: true, paint: LEMON, rows: 9, steps: 4 })
    .eye([0.760, 0.055, -0.170], 0.058).eye([0.760, 0.055, 0.170], 0.058);
};
export const kind: Kind = { make: tuna, tall: 0.70, shows: 0.24 };
