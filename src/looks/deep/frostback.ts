import { capped, Form, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, smooth, spot } from "./blend.ts";

const HIGH = through(0.200, 0.262, 0.290, 0.305, 0.312, 0.314, 0.312, 0.304, 0.288, 0.262, 0.222, 0.172, 0.124, 0.090), DEEP = through(0.200, 0.256, 0.280, 0.290, 0.294, 0.292, 0.286, 0.274, 0.252, 0.220, 0.178, 0.130, 0.090, 0.062);
/** A loaf: blunt, round, and the same all along. Its back is a little bowed under all the years. */
const skin: Surface = (u, a) => { const front = capped(u, 0.15, 0.03); return [1 - 1.62 * u, HIGH(u) * front * Math.cos(a) + 0.040 * Math.sin(Math.PI * u) + 0.03 * smooth(0.75, 1, u), DEEP(u) * front * Math.sin(a)]; };
const DEEPER: Dye = [58, 82, 150], FROST: Dye = [232, 246, 255], FIN = { dye: [96, 126, 200] as Dye, share: 0.20 } as const;
/** The great hunter of Sugar Ice: the oldest shark of all. It is never in a hurry, its fins are much too small for it, and snow lies on its back. */
const frostback = (): Form => new Form()
  .petal([-0.590, 0.080, 0], { way: 2.35, long: 0.40, spread: 0.80, foot: 0.075, curl: 0.22, wave: 0.02, rays: 5, full: 2.8, hangs: 0, paint: FIN, rows: 26, steps: 10 })
  .petal([-0.590, 0.010, 0], { way: -2.50, long: 0.30, spread: 0.80, foot: 0.060, curl: -0.20, wave: 0.02, rays: 4, full: 2.8, hangs: 0, paint: FIN, rows: 22, steps: 8 })
  .petal([0.020, 0.318, 0], { way: 2.15, long: 0.17, spread: 0.9, foot: 0.075, curl: 0.3, wave: 0, rays: 4, paint: FIN, rows: 18, steps: 6 }).petal([-0.340, 0.215, 0], { way: 2.25, long: 0.12, spread: 0.9, foot: 0.055, curl: 0.3, wave: 0, rays: 3, paint: FIN, rows: 14, steps: 5 })
  .petal([0.360, -0.180, -0.20], { way: -2.30, long: 0.26, spread: 0.9, foot: 0.05, out: -0.12, curl: -0.3, hangs: 2, rays: 4, paint: FIN, rows: 16, steps: 6 })
  .skin(96, 60, skin, DEEP, (u, a) => { const cos = Math.cos(a), snow = smooth(0.30, 0.95, cos + 0.13 * Math.sin(17 * u) + 0.08 * Math.sin(41 * u + 2)), belly = smooth(-0.35, -0.95, cos), k = u / 0.11, up = Math.acos(cos), lit = spot(Math.hypot((k - Math.round(k)) * 0.178, (up - 1.75 - 0.25 * Math.sin(3 * Math.round(k))) * 0.29), 0.030) * smooth(0.26, 0.34, u) * smooth(0.95, 0.85, u); return { dye: between(DEEPER, FROST, Math.max(snow, 0.7 * belly, 0.8 * lit)), share: 0.10, milk: 0.07 + 0.45 * snow + 0.24 * belly + 0.36 * lit, sugar: 0.85 * snow }; })
  .petal([0.360, -0.180, 0.225], { way: -2.35, long: 0.30, spread: 1.0, foot: 0.05, out: 0.14, curl: -0.3, hangs: 2, rays: 4, isLeaf: true, paint: FIN, rows: 20, steps: 7 })
  .mouth(skin, { fits: true, cap: 0.095, wide: 0.70, low: 0.52, up: 0.10, along: 0.085, thin: 0.016, thick: 0.018, rises: 0.15, dye: [112, 124, 158] })
  .eye([0.840, 0.090, -0.240], 0.027, { lid: 0.42 }).eye([0.840, 0.090, 0.240], 0.027, { lid: 0.42 });
export const kind: Kind = { make: frostback, tall: 0.68, shows: 0.30, night: [2.9, 2.6, 2.15], keeps: 0.12, light: [0.20, 0.25, 0.34], heart: [0.24, 0, 0.26] };
