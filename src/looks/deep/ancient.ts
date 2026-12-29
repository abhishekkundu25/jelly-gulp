import { capped, Form, hill, mixed, smooth, through, type Dye, type Paint, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { blade } from "./limb.ts";

const HIGH = through(0.115, 0.200, 0.262, 0.302, 0.322, 0.322, 0.304, 0.268, 0.220, 0.168, 0.120, 0.082, 0.058, 0.048), DEEP = through(0.175, 0.258, 0.300, 0.318, 0.318, 0.304, 0.276, 0.236, 0.188, 0.140, 0.098, 0.066, 0.046, 0.038), LONG = 1.72;
/** Broad and blunt ahead, a hump behind that, and a stem to its tail as strong as others are in their middle. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.13, 0.03); return [1 - LONG * u, HIGH(u) * front * cos * (cos > 0 ? 1.08 : 0.88) + 0.050 * hill(u - 0.36, 0.14) * Math.max(0, cos) + 0.045 * smooth(0.6, 1, u) - 0.03 * smooth(0.25, 0, u), DEEP(u) * front * Math.sin(a)]; };
const NIGHT: Dye = [26, 58, 128], PALE: Dye = [206, 232, 255], EMBER: Dye = [255, 158, 74], FIN: Paint = { dye: [34, 74, 150], share: 0.06 };
/** The great hunter of the Great Deep: the largest shark there ever was, as old as the sea and in no hurry at all. Embers glow in its gills, and along its flank lie the lights of a whole sky. */
const ancient = (): Form => {
  const form = new Form();
  // Its tail is a tall sickle, the upper horn far longer.
  blade(form, (t) => [-0.690 - 0.29 * t ** 1.25, 0.040 + 0.66 * t, 0], (t) => 0.098 * (1 - t ** 1.4) ** 0.6 * (1 - 0.25 * t) + 0.014 * capped(1 - t, 0.08), { hangs: 0, paint: FIN }), blade(form, (t) => [-0.690 - 0.17 * t ** 1.2, 0.030 - 0.40 * t, 0], (t) => 0.090 * (1 - t ** 1.4) ** 0.6 + 0.012 * capped(1 - t, 0.08), { hangs: 0, paint: FIN });
  blade(form, (t) => [0.215 - 0.27 * t ** 1.3, 0.230 + 0.58 * t, 0], (t) => 0.205 * (1 - t ** 1.3) ** 0.62 * (1 - 0.18 * t) + 0.020 * capped(1 - t, 0.08), { paint: FIN, rows: 32 });
  blade(form, (t) => [-0.420 - 0.09 * t, 0.090 + 0.17 * t, 0], (t) => 0.062 * (1 - t ** 1.3) ** 0.6, { paint: FIN, rows: 14, round: 14 }), blade(form, (t) => [-0.440 - 0.10 * t, -0.020 - 0.17 * t, 0], (t) => 0.060 * (1 - t ** 1.3) ** 0.6, { paint: FIN, rows: 14, round: 14 });
  form.leaf([0.40, -0.17, -0.26], { paint: FIN, way: -2.15, long: 0.66, wide: 0.105, out: -0.26, curl: -0.55, thick: 0.18 })
    .skin(120, 72, skin, DEEP, (_, a) => { const belly = smooth(-0.10, -0.62, Math.cos(a)); return { dye: mixed(NIGHT, PALE, belly), share: 0.06, milk: 0.02 + 0.50 * belly }; });
  // Five gills, each a bow of embers.
  for (let g = 0; g < 5; g++) for (let k = 0; k < 6; k++) { const u = 0.262 + 0.034 * g + 0.012 * Math.cos(1.2 * (k - 2.5)), [x, y, z] = skin(u, 1.00 + 0.165 * k + 0.02 * g); form.lamp([x, y, z], (0.0220 - 0.0015 * g) * (1 - 0.13 * Math.abs(k - 2.5)), EMBER, 0.02 + 0.16 * g); }
  // A long bow of small lights above, and a second one below that, to its tail.
  for (let i = 0; i < 9; i++) for (const [row, off, size] of [[0.92, 0, 0.0135], [1.34, 0.5, 0.0105]] as const) { const u = 0.46 + 0.052 * (i + off); form.lamp(skin(u, row + 0.03 * i), size * (1 - 0.06 * i), PALE); }
  return form.leaf([0.40, -0.150, 0.285], { paint: FIN, way: -2.25, long: 0.74, wide: 0.115, out: 0.26, curl: -0.60, thick: 0.18 })
    .mouth(skin, { fits: true, axis: -0.03, cap: 0.14, wide: 0.94, low: 0.52, up: 0.06, along: 0.076, thin: 0.013, thick: 0.02, rises: 0.14, dye: [255, 196, 160] })
    .eye([0.755, 0.040, -0.262], 0.030, { lid: 0.42 }).eye([0.755, 0.040, 0.262], 0.030, { lid: 0.42 });
};
export const kind: Kind = { make: ancient, tall: 0.92, shows: 0.30, keeps: 0.55, light: [0.09, 0.17, 0.36], heart: [0.40, -0.02, 0.26] };
