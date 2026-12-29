import { capped, Form, hill, mixed, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const EMERALD: Dye = [6, 142, 38], GREEN: Dye = [130, 240, 140], VEIL: Paint = { dye: [30, 206, 116], share: 0.12 }, GOLDEN: Dye = [255, 206, 96], THICK = through(0.070, 0.098, 0.090, 0.070, 0.074, 0.088, 0.100, 0.106, 0.104, 0.098, 0.088, 0.076, 0.064, 0.050, 0.036, 0.022, 0.012);
/** The line that it swims: a proud neck, and then bow after bow, each lower than the one before. */
const LINE = through(0.225, 0.232, 0.212, 0.125, -0.005, -0.110, -0.135, -0.065, 0.045, 0.110, 0.085, -0.005, -0.080, -0.080, -0.010, 0.045, 0.030);
const at = (u: number): Point => [1 - 1.94 * u, LINE(u), 0];
const skin: Surface = (u, a) => {
  const p = at(u), from = at(Math.max(0, u - 0.004)), to = at(Math.min(1, u + 0.004)), long = Math.hypot(to[0] - from[0], to[1] - from[1]), lies = smooth(0.06, 0.16, u), dx = ((to[0] - from[0]) / long) * lies - (1 - lies), dy = ((to[1] - from[1]) / long) * lies, size = Math.hypot(dx, dy), cos = Math.cos(a);
  const brow = 0.030 * hill(u - 0.085, 0.022) * Math.max(0, cos) ** 2, snout = 1 - 0.16 * hill(u - 0.055, 0.020) * Math.max(0, cos), r = THICK(u) * capped(u, 0.045, 0.02) * snout + brow;
  return [p[0] + (dy / size) * r * cos, p[1] - (dx / size) * r * cos, 0.92 * r * Math.sin(a)];
};
/** Its mane, or a fin: a veil that stands on its back between two places. */
const mane = (form: Form, from: number, to: number, high: number, leans: number, z: number, rows: number): Form => form.veil((s, t) => {
  const u = from + (to - from) * s, [x, y] = skin(u, 0), [mx, my] = at(u), long = Math.hypot(x - mx, y - my) || 1, reach = high * Math.max(1e-3, 1 - Math.abs(2 * s - 1) ** 2.6) ** 0.5 * (0.84 + 0.16 * Math.abs(Math.cos(7 * Math.PI * s))) * t + 0.45 * long * t;
  return [mx + (x - mx) * 0.35 + ((x - mx) / long) * reach - leans * reach * (0.6 + 0.6 * t), my + (y - my) * 0.35 + ((y - my) / long) * reach, z * t + 0.03 * t * Math.sin(9 * s + 2 * t)];
}, { rays: 12, full: 2.6, rows, steps: 10, hangs: 1, paint: VEIL });
const whisker = (form: Form, z: number, seed: number): Form => limb(form, (t): Point => [0.93 - 0.42 * t, 0.17 - 0.15 * Math.sin(2.2 * t) + 0.05 * Math.sin(6 * t + seed), z * (1 + 0.8 * t)], (u) => 0.009 * (1 - 0.7 * u) * capped(u, 1e-3, 0.05), { rows: 22, round: 6, hangs: 1, paint: () => VEIL });
/** The great hunter of the deep: a sea serpent of dark jelly, bow after bow, with a mane like a veil. */
function serpent(): Form {
  const form = new Form();
  whisker(form, -0.08, 1), mane(form, 0.40, 0.62, 0.10, 0.5, 0.01, 30);
  form.petal([-0.90, 0.015, 0], { way: 2.75, long: 0.17, spread: 0.7, foot: 0.02, curl: 0.4, rays: 4, hangs: 0, paint: VEIL }).petal([-0.90, 0.010, 0], { way: -2.75, long: 0.15, spread: 0.7, foot: 0.02, curl: -0.4, rays: 4, hangs: 0, paint: VEIL });
  mane(form, 0.085, 0.37, 0.20, 0.55, 0.05, 56);
  form.skin(130, 24, skin, THICK, (_, a) => ({ dye: mixed(EMERALD, GREEN, smooth(0.1, -0.8, Math.cos(a))), share: 0.12, milk: 0.26 + 0.14 * smooth(-0.1, -0.8, Math.cos(a)) }));
  for (let i = 0; i < 12; i++) { const [x, y, z] = skin(0.20 + 0.052 * i, 1.40); form.lamp([x, y, z], 0.0135 - 0.0005 * i, GOLDEN, (i + 1) / 12); }
  form.petal([0.75, 0.20, 0.075], { way: 2.75, long: 0.17, spread: 0.8, foot: 0.018, out: 0.08, rays: 4, hangs: 2, rows: 16, steps: 7, paint: VEIL });
  whisker(form, 0.08, 3);
  return form.mouth(skin, { fits: true, axis: 0.226, cap: 0.030, wide: 0.90, low: 0.42, up: 0.20, along: 0.012, thin: 0.006, thick: 0.014, rises: 0.6, dye: [190, 255, 220] })
    .eye([0.845, 0.285, -0.058], 0.022, { lid: 0.42 }).eye([0.832, 0.282, 0.072], 0.026, { lid: 0.42 });
}
export const kind: Kind = { make: serpent, tall: 0.58, shows: 0.24, isWavy: true, keeps: 0.75, light: [0.20, 0.24, 0.04], heart: [0.38, -0.08, 0.20] };
