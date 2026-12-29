import { capped, Form, smooth, through, type Dye, type Surface } from "./form.ts";

// It stands upright in the water (`stands` in shapes.ts): here it lies, its crown ahead, its face down and its back up, as everybody else lies.
const X = through(0.640, 0.700, 0.765, 0.815, 0.800, 0.700, 0.560, 0.400, 0.220, 0.030, -0.170, -0.360, -0.530, -0.670, -0.780), Y = through(-0.560, -0.430, -0.290, -0.130, 0.020, 0.105, 0.095, 0.020, -0.060, -0.085, -0.045, 0.015, 0.055, 0.060, 0.030);
const THICK = through(0.052, 0.046, 0.056, 0.120, 0.140, 0.122, 0.108, 0.150, 0.198, 0.205, 0.160, 0.110, 0.078, 0.058, 0.046);
/** A ring of a tube that runs along a line: `a` is 0 on the side that is its back. */
const tube = (x: (u: number) => number, y: (u: number) => number, thick: (u: number, a: number) => number, wide: number): Surface => (u, a) => {
  const e = 0.004, p = Math.max(0, u - e), q = Math.min(1, u + e), dx = x(q) - x(p), dy = y(q) - y(p), long = Math.hypot(dx, dy) || 1, r = thick(u, a);
  return [x(u) + (dy / long) * r * Math.cos(a), y(u) - (dx / long) * r * Math.cos(a), wide * r * Math.sin(a)];
};
/** Soft hoops from its neck to its tail, highest on its back. */
const hoops = (u: number): number => smooth(0.42, 0.50, u) * Math.abs(Math.sin(46 * u)) ** 1.4;
const skin = tube(X, Y, (u, a) => THICK(u) * capped(u, 0.035, 0.02) * (1 + 0.115 * hoops(u) * (0.75 + 0.25 * Math.cos(a))), 0.86);
const ROSE: Dye = [255, 206, 224], GOLD: Dye = [255, 218, 120];
const CROWN = { spread: 0.34, foot: 0.030, wave: 0.02, rays: 3, full: 2.2, hangs: 1, paint: { dye: GOLD, share: 0.25 }, rows: 20, steps: 9 } as const;
/** How its tail rolls up: forwards from where the body ends, once and a third round, thinner and thinner. */
const ROLL = 0.165, turn = (t: number): number => Math.PI / 2 + 8.4 * t, far = (t: number): number => ROLL * (1 - 0.74 * t);
const rolls = tube((t) => -0.775 + far(t) * Math.cos(turn(t)), (t) => 0.030 - ROLL + far(t) * Math.sin(turn(t)), (t) => (0.047 - 0.026 * t) * capped(1 - t, 0.05), 0.9);
/** The giant of the Coral Garden: a seahorse, upright and proud, with a crown of soft fins and a tail that holds on to nothing. */
export const seahorse = (): Form => {
  const form = new Form();
  for (const [x, y, way, long] of [[0.800, 0.110, 1.55, 0.26], [0.865, 0.090, 1.05, 0.33], [0.915, 0.030, 0.55, 0.36], [0.930, -0.050, 0.10, 0.29]] as const) form.petal([x, y, 0], { ...CROWN, way, long });
  form.petal([0.10, 0.100, 0], { way: 1.78, long: 0.30, spread: 0.95, foot: 0.135, curl: 0.12, wave: 0.03, rays: 9, full: 3, tongues: 5, paint: { dye: GOLD, share: 0.25 }, rows: 44, steps: 11 })
    .petal([0.660, 0.090, -0.09], { way: 2.30, long: 0.17, spread: 1.3, foot: 0.02, out: -0.05, rays: 4, hangs: 2 });
  form.skin(54, 18, rolls, (t) => 0.045 * (1 - 0.5 * t), () => ({}), 0);
  return form.skin(150, 40, skin, (u) => 0.86 * THICK(u), (u, a) => { const belly = smooth(-0.1, -0.8, Math.cos(a)) * smooth(0.40, 0.52, u); return { dye: belly > 0.05 ? ROSE : GOLD, share: 1 - 0.55 * belly - 0.45 * hoops(u) * (1 - belly), milk: 0.25 * belly + 0.18 * hoops(u) }; })
    .petal([0.655, 0.040, 0.105], { way: 2.45, long: 0.20, spread: 1.5, foot: 0.02, out: 0.06, rays: 5, hangs: 2, isLeaf: true, rows: 24, steps: 7 })
    .eye([0.845, -0.075, -0.100], 0.042, { lid: 0.12 }).eye([0.825, -0.085, 0.118], 0.050, { lid: 0.12 });
};
