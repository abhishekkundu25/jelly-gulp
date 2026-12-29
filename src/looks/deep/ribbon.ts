import { capped, Form, mixed, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const HIGH = through(0.050, 0.088, 0.100, 0.102, 0.102, 0.100, 0.096, 0.090, 0.083, 0.074, 0.063, 0.050, 0.034, 0.016), LINE = through(0.060, 0.045, 0.005, -0.035, -0.045, -0.015, 0.030, 0.050, 0.030, -0.010, -0.030, -0.015, 0.010);
/** A band: high, and hardly thicker than a leaf. */
const skin: Surface = (u, a) => { const r = 0.86 * HIGH(u) * capped(u, 0.040, 0.02); return [1 - 2 * u, 1.15 * LINE(u) + r * Math.cos(a), 0.36 * r * Math.sin(a) * (1 + 0.9 * smooth(0.10, 0.02, u))]; };
const SILVER: Dye = [196, 214, 255], DEEP: Dye = [92, 118, 232], ROSE: Dye = [255, 74, 128], LAMPS: Dye = [140, 226, 255], SILK: Paint = { dye: ROSE, share: 0.08 };
/** The plumes of its crown, and the two oars below: a fine stem with a leaf at its end. */
const plume = (form: Form, from: Point, way: number, long: number, bends: number, z: number, leaf: number): Form => limb(form, (t): Point => [from[0] + long * t * Math.cos(way + bends * t), from[1] + long * t * Math.sin(way + bends * t), from[2] + z * t], (u) => (0.0065 + leaf * Math.exp(-(((u - 0.86) / 0.10) ** 2))) * capped(u, 1e-3, 0.05), { rows: 30, round: 8, flat: (u) => (u > 0.6 ? 0.35 : 1), hangs: 1, paint: () => ({ ...SILK, milk: 0.25 }) });
/** One silken fin along all of its back. */
const back = (form: Form): Form => form.veil((s, t): Point => { const u = 0.075 + 0.90 * s, [x, y] = skin(u, 0), reach = (0.075 + 0.035 * Math.exp(-8 * s)) * Math.max(1e-3, 1 - Math.abs(2 * s - 1) ** 8) ** 0.5 * (0.90 + 0.10 * Math.cos(60 * s)); return [x - 0.5 * reach * t, y - 0.006 + reach * t, 0.02 * t * Math.sin(24 * s)]; }, { rays: 44, full: 8, rows: 110, steps: 5, hangs: 1, paint: SILK });
/** The great hunter of Midnight: a band of silver longer than anybody, with a crown of plumes, and lights that run through it from its head to its tail. */
const ribbon = (): Form => {
  const form = new Form();
  plume(form, [0.880, 0.020, -0.02], -2.25, 0.46, 0.55, -0.05, 0.018);
  for (let i = 4; i >= 0; i--) plume(form, [0.900 - 0.030 * i, 0.095 + 0.004 * i, 0], 1.62 + 0.20 * i, 0.40 - 0.045 * Math.abs(i - 1), 0.62, 0.02 * (i - 2), 0.017);
  back(form);
  form.skin(150, 26, skin, (u) => 0.36 * HIGH(u), (u, a) => ({ dye: mixed(SILVER, DEEP, 0.75 * smooth(0.1, 0.9, Math.cos(a)) + 0.25 * smooth(0.5, 1, u)), share: 0.12, milk: 0.03 + 0.10 * smooth(0.0, -0.8, Math.cos(a)) }));
  for (let i = 0; i < 18; i++) { const u = 0.10 + 0.049 * i, [x, y] = skin(u, Math.PI / 2); form.lamp([x, y, 0.36 * HIGH(u)], 0.0185 - 0.0004 * i, LAMPS, (i + 1) / 18); }
  plume(form, [0.880, 0.020, 0.03], -2.05, 0.50, 0.50, 0.06, 0.020);
  return form.mouth(skin, { fits: true, axis: 0.060, cap: 0.022, wide: 0.80, low: 0.40, up: 0.02, along: 0.022, thin: 0.006, thick: 0.008, rises: 0.15, dye: [255, 180, 205] })
    .eye([0.915, 0.085, -0.044], 0.024, { lid: 0.34 }).eye([0.905, 0.083, 0.052], 0.027, { lid: 0.34 });
};
export const kind: Kind = { make: ribbon, tall: 0.40, shows: 0.24, isWavy: true, keeps: 0.55, light: [0.46, 0.055, 0.22] };
