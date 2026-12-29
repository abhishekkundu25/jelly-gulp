import { capped, Form, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

// It stands upright in the water (`stands` in shapes.ts): here it lies, its crown ahead, its face down and its back up, as everybody else lies.
const X = through(0.640, 0.700, 0.765, 0.815, 0.800, 0.700, 0.560, 0.400, 0.220, 0.030, -0.170, -0.360, -0.530, -0.670, -0.775), Y = through(-0.560, -0.430, -0.290, -0.130, 0.020, 0.105, 0.095, 0.020, -0.060, -0.085, -0.045, 0.005, 0.028, 0.034, 0.030);
const THICK = through(0.056, 0.050, 0.062, 0.128, 0.148, 0.130, 0.114, 0.150, 0.198, 0.208, 0.166, 0.118, 0.085, 0.064, 0.050);
/** Where its body ends, along its skin. From there its tail rolls up, forwards, once and a third round, thinner and thinner. */
const ENDS = 0.70, ROLL = 0.165, turn = (t: number): number => Math.PI / 2 + 8.4 * t ** 0.92, far = (t: number): number => ROLL * (1 - 0.74 * t);
const line = (u: number): readonly [x: number, y: number, thick: number] => {
  if (u < ENDS) { const v = u / ENDS; return [X(v), Y(v), THICK(v)]; }
  const t = (u - ENDS) / (1 - ENDS);
  return [-0.775 + far(t) * Math.cos(turn(t)), 0.030 - ROLL + far(t) * Math.sin(turn(t)), 0.050 - 0.028 * t];
};
/** Soft bands of light around it from its neck to the end of its tail, and the skin a little higher in each. */
const band = (u: number): number => smooth(0.29, 0.36, u) * (0.5 - 0.5 * Math.cos(92 * u)) ** 1.6;
const skin: Surface = (u, a) => {
  const e = 0.004, [x, y, thick] = line(u), [x0, y0] = line(Math.max(0, u - e)), [x1, y1] = line(Math.min(1, u + e)), dx = x1 - x0, dy = y1 - y0, long = Math.hypot(dx, dy) || 1, r = thick * capped(u, 0.025, 0.02) * (1 + 0.060 * band(u) * (0.75 + 0.25 * Math.cos(a)));
  return [x + (dy / long) * r * Math.cos(a), y - (dx / long) * r * Math.cos(a), 0.95 * r * Math.sin(a)];
};
const CORAL: Dye = [255, 58, 82], LIGHT: Dye = [255, 204, 130], PEARL: Dye = [255, 226, 214], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
const FIN = { dye: [255, 84, 96], share: 0.03 } as const, SMILE: Dye = [120, 0, 40];
/** Its smile, a soft line on both sides of its long mouth, from the tip up to the cheek: how much a place lies on it, 0 to 1. */
const smile = (u: number, a: number): number => { const t = (u - 0.016) / 0.070, side = Math.acos(Math.cos(a)); return smooth(0.30, 0.12, Math.abs(side - 2.15 + 0.75 * t * t)) * smooth(-0.05, 0.12, t) * smooth(1.05, 0.85, t); };
/** The giant of the Coral Garden: a seahorse, upright and proud, with a crown of soft fins and a tail that holds on to nothing. */
export const seahorse = (): Form => {
  const form = new Form();
  for (const [x, y, way, long] of [[0.780, 0.120, 1.95, 0.24], [0.840, 0.115, 1.48, 0.33], [0.895, 0.075, 1.00, 0.40], [0.930, 0.010, 0.52, 0.38], [0.935, -0.065, 0.08, 0.28]] as const) form.petal([x, y, 0], { way, long, spread: 0.44, foot: 0.032, wave: 0.02, rays: 3, full: 2.0, hangs: 1, paint: FIN, rows: 22, steps: 9 });
  return form.petal([0.10, 0.100, 0], { way: 1.78, long: 0.34, spread: 1.0, foot: 0.135, curl: 0.12, wave: 0.03, rays: 9, full: 3, tongues: 5, paint: FIN, rows: 60, steps: 11 })
    .petal([0.660, 0.090, -0.09], { way: 2.30, long: 0.17, spread: 1.3, foot: 0.02, out: -0.05, rays: 4, hangs: 2, paint: FIN })
    .skin(210, 44, skin, (u) => 0.9 * line(u)[2], (u, a) => { const belly = smooth(0.1, -0.85, Math.cos(a)) * smooth(0.27, 0.38, u) * smooth(0.72, 0.56, u), lit = band(u) * (1 - 0.6 * belly), smiles = smile(u, a); return { dye: between(between(between(CORAL, LIGHT, lit), PEARL, 0.7 * belly), SMILE, smiles), share: 0.04, milk: 0.20 + 0.42 * lit + 0.25 * belly + 0.3 * smiles }; }, { as: 0, much: (u) => Math.max(0, (u - ENDS) / (1 - ENDS)) })
    .petal([0.655, 0.040, 0.120], { way: 2.45, long: 0.22, spread: 1.5, foot: 0.02, out: 0.06, rays: 5, hangs: 2, isLeaf: true, paint: FIN, rows: 26, steps: 8 })
    .eye([0.835, -0.080, -0.185], 0.047, { lid: 0.12 }).eye([0.835, -0.080, 0.185], 0.047, { lid: 0.12 });
};
export const kind: Kind = { make: seahorse, tall: 1.05, shows: 0.24, stands: 1.36, keeps: 0.85, shines: true, light: [0.86, 0.20, 0.22], heart: [0.12, -0.05, 0.16] };
