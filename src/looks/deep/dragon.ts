import { capped, Form, mixed, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const HIGH = through(0.095, 0.150, 0.168, 0.158, 0.136, 0.116, 0.102, 0.092, 0.084, 0.076, 0.066, 0.052, 0.034, 0.024), LINE = through(0.050, 0.045, 0.030, 0.000, -0.035, -0.055, -0.050, -0.020, 0.020, 0.050, 0.055, 0.040, 0.030);
const skin: Surface = (u, a) => { const cos = Math.cos(a), r = HIGH(u) * capped(u, 0.075, 0.02); return [1 - 1.80 * u, LINE(u) + r * cos * (cos < 0 ? 1.10 : 0.94), 0.80 * r * Math.sin(a)]; };
const INK: Dye = [18, 44, 92], TEAL: Dye = [40, 190, 190], FIRE: Dye = [255, 120, 60], EMBER: Dye = [255, 176, 96], SILK: Paint = { dye: [255, 112, 72], share: 0.08 };
/** Whiskers of light: each swings down and ahead from its chin or its brow, and ends in a drop that glows. */
const whisker = (form: Form, from: Point, way: number, long: number, bends: number, z: number, size: number): Form => {
  const at = (t: number): Point => [from[0] + long * t * Math.cos(way + bends * t), from[1] + long * t * Math.sin(way + bends * t), from[2] + z * t];
  return limb(form, at, (u) => 0.0125 * (1 - 0.45 * u) * capped(u, 1e-3, 0.04), { rows: 30, round: 7, hangs: 1, paint: (u) => ({ dye: mixed(FIRE, EMBER, u), share: 0.06, milk: 0.40 }) }).lamp(at(1), size, EMBER);
};
/** The great hunter of the Dark Trench: a dragon as in a lantern parade, with a large good head and whiskers of light. All its fins are at its tail. */
const dragon = (): Form => {
  const form = new Form();
  whisker(form, [0.800, -0.085, -0.06], -1.05, 0.52, -1.10, -0.08, 0.034), whisker(form, [0.760, 0.165, -0.05], 1.15, 0.40, 1.15, -0.06, 0.028);
  form.petal([-0.760, 0.030, 0], { way: Math.PI, long: 0.26, spread: 1.50, foot: 0.030, full: 2.6, rays: 6, tongues: 4, wave: 0.03, hangs: 0, paint: SILK, rows: 36, steps: 10 })
    .petal([-0.440, 0.105, 0], { way: 2.05, long: 0.32, spread: 0.80, foot: 0.090, curl: 0.35, rays: 5, tongues: 3, wave: 0.02, paint: SILK, rows: 30, steps: 10 })
    .petal([-0.440, -0.030, 0], { way: -2.05, long: 0.30, spread: 0.80, foot: 0.090, curl: -0.35, rays: 5, tongues: 3, wave: 0.02, paint: SILK, rows: 30, steps: 10 })
    .skin(130, 40, skin, (u) => 0.80 * HIGH(u), (_, a) => { const belly = smooth(0.0, -0.7, Math.cos(a)); return { dye: mixed(INK, TEAL, belly), share: 0.08, milk: 0.08 + 0.30 * belly }; });
  for (let i = 0; i < 13; i++) { const [x, y, z] = skin(0.20 + 0.055 * i, 1.72); form.lamp([x, y, z], 0.0165 - 0.0005 * i, EMBER, (i + 1) / 13); }
  whisker(form, [0.770, -0.095, 0.08], -1.35, 0.62, -0.95, 0.10, 0.040), whisker(form, [0.730, 0.165, 0.06], 1.35, 0.46, 1.10, 0.08, 0.032);
  return form.mouth(skin, { axis: 0.050, cap: 0.075, wide: 0.86, low: 0.40, up: 0.10, along: 0.025, thin: 0.010, thick: 0.020, rises: 0.6, dye: [255, 196, 160] })
    .eye([0.825, 0.095, -0.098], 0.036, { lid: 0.38 }).eye([0.815, 0.095, 0.110], 0.040, { lid: 0.38 });
};
export const kind: Kind = { make: dragon, tall: 0.56, shows: 0.28, keeps: 0.40, light: [0.30, 0.10, 0.02], heart: [0.50, 0, 0.17] };
