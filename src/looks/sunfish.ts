import { capped, Form, hill, smooth, through, type Dye, type Surface } from "./form.ts";

const HIGH = through(0.200, 0.385, 0.500, 0.565, 0.590, 0.590, 0.570, 0.535, 0.480, 0.405), DEEP = through(0.170, 0.225, 0.250, 0.260, 0.255, 0.240, 0.210, 0.170, 0.120, 0.070);
/** A moon: round, flat to its sides, and cut off behind, where others have a tail. */
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.13, 0.05), seas = 0.030 * (hill(Math.hypot(u - 0.46, 0.5 * (cos - 0.35)), 0.075) + hill(Math.hypot(u - 0.63, 0.5 * (cos + 0.20)), 0.055) + hill(Math.hypot(u - 0.36, 0.5 * (cos + 0.45)), 0.050));
  return [1 - 1.34 * u - 0.06 * smooth(0.8, 1, u) * (1 - cos * cos), HIGH(u) * front * cos, (DEEP(u) - seas) * front * sin];
};
const PALE: Dye = [255, 244, 214];
/** The giant of the open water: a moon with two tall fins that looks a little surprised to be here. */
export const sunfish = (): Form => new Form()
  .petal([-0.27, 0, 0], { way: Math.PI, long: 0.27, spread: 1.0, foot: 0.40, full: 5, wave: 0.03, rays: 11, tongues: 6, hangs: 0, rows: 60, steps: 9 })
  .petal([-0.06, 0.48, 0], { way: 1.86, long: 0.80, spread: 0.16, foot: 0.17, curl: 0.42, wave: 0.02, rays: 6, full: 2.2, rows: 30, steps: 14 })
  .petal([-0.06, -0.48, 0], { way: -1.86, long: 0.80, spread: 0.16, foot: 0.17, curl: -0.42, wave: 0.02, rays: 6, full: 2.2, rows: 30, steps: 14 })
  .skin(84, 72, skin, DEEP, (u, a) => ({ dye: PALE, share: 0.45 + 0.55 * smooth(0.15, 0.9, u), milk: 0.36 * smooth(0.8, 0.1, u) + 0.10 * Math.max(0, -Math.cos(a)) }))
  .petal([0.20, -0.03, 0.245], { way: 2.75, long: 0.22, spread: 1.7, foot: 0.02, out: 0.08, hangs: 2, rays: 5, isLeaf: true, rows: 26, steps: 8 })
  .mouth(skin, { cap: 0.17, wide: 0.50, low: 0.30, up: 0.12, along: 0.030, thin: 0.018, thick: 0.030, rises: 0.80, dye: [255, 200, 214] })
  .eye([0.710, 0.120, -0.180], 0.052).eye([0.670, 0.115, 0.235], 0.060);
