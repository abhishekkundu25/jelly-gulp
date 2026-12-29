import { capped, Form, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, smooth, spot } from "./blend.ts";

const HIGH = through(0.070, 0.104, 0.126, 0.140, 0.150, 0.156, 0.158, 0.160, 0.160, 0.158, 0.150, 0.132, 0.100, 0.070, 0.056), DEEP = through(0.078, 0.104, 0.116, 0.122, 0.126, 0.128, 0.130, 0.130, 0.128, 0.124, 0.114, 0.096, 0.070, 0.048, 0.038);
const SLIM = 0.86;
/** Hardly any shape: a log that hangs in the water. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.085, 0.03); return [1 - 1.62 * u, SLIM * HIGH(u) * front * cos , SLIM * DEEP(u) * front * Math.sin(a)]; };
/** Its long flat snout, a spoon that begins on its forehead and is a part of nothing else: it lifts when the mouth below it opens. */
const spoon: Surface = (u, a) => { const wide = (0.050 + 0.045 * u) * capped(u, 0.10, 0.05); return [1.40 - 0.62 * u, 0.045 + 0.030 * u * u + 0.60 * wide * Math.cos(a), wide * Math.sin(a) * 1.10]; };
const MOSS: Dye = [52, 120, 84], PALE: Dye = [232, 250, 214], LAMP: Dye = [150, 255, 130], BUBBLE: Dye = [196, 255, 176], FIN = { dye: [120, 200, 130] as Dye, share: 0.25 } as const;
/** The great hunter of the Soda Springs: it hangs still among the bubbles, all its fins far behind like the feathers of an arrow. Lights run up its side, and then it darts. */
const pike = (): Form => {
  const form = new Form()
    .petal([-0.590, 0.040, 0], { way: 2.62, long: 0.36, spread: 0.62, foot: 0.045, curl: 0.05, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 24, steps: 9 })
    .petal([-0.590, -0.010, 0], { way: -2.62, long: 0.36, spread: 0.62, foot: 0.045, curl: -0.05, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 24, steps: 9 })
    .petal([-0.330, 0.122, 0], { way: 2.00, long: 0.36, spread: 0.85, foot: 0.105, curl: 0.25, wave: 0.01, rays: 7, full: 3.4, paint: FIN, rows: 30, steps: 10 })
    .petal([-0.340, -0.086, 0], { way: -2.00, long: 0.33, spread: 0.85, foot: 0.095, curl: -0.25, wave: 0.01, rays: 7, full: 3.4, paint: FIN, rows: 30, steps: 10 })
    .petal([-0.020, -0.120, 0.03], { way: -2.30, long: 0.20, spread: 0.7, foot: 0.030, curl: -0.3, wave: 0.01, rays: 4, paint: FIN, rows: 16, steps: 6 })
    .skin(44, 26, spoon, () => 0.05, (_, a) => ({ dye: between(MOSS, PALE, smooth(-0.2, -0.9, Math.cos(a))), share: 0.16, milk: 0.10, sugar: -2 }), 1)
    .skin(110, 44, skin, (u) => SLIM * DEEP(u), (u, a) => { const cos = Math.cos(a), belly = smooth(-0.15, -0.8, cos), k = (u - 0.36) / 0.055, up = Math.acos(cos), lit = Math.max(spot(Math.hypot((k - Math.round(k)) * 0.090, (up - 0.70) * 0.14), 0.024), spot(Math.hypot((k + 0.5 - Math.round(k + 0.5)) * 0.090, (up - 1.95) * 0.14), 0.020)) * smooth(0.32, 0.38, u) * smooth(0.93, 0.86, u); return { dye: between(between(MOSS, PALE, belly), PALE, lit), share: 0.16, milk: 0.06 + 0.30 * belly + 0.36 * lit }; });
  for (let i = 0; i < 9; i++) { const t = i / 8; form.lamp(skin(0.84 - 0.50 * t, 1.36), 0.012 + 0.009 * t, LAMP, -(0.08 + 0.90 * t)); }
  // Soda has got into it: small bubbles all through its body.
  for (const [u, a, r] of [[0.34, 2.0, 0.011], [0.40, 0.75, 0.014], [0.47, 1.95, 0.010], [0.52, 0.60, 0.010], [0.58, 2.10, 0.015], [0.63, 0.85, 0.012], [0.70, 1.90, 0.010], [0.76, 0.70, 0.013], [0.82, 1.95, 0.011]] as const) form.lamp(skin(u, a), r, BUBBLE);
  return form.petal([0.300, -0.085, 0.115], { way: -2.55, long: 0.22, spread: 0.85, foot: 0.024, out: 0.08, hangs: 2, rays: 4, isLeaf: true, paint: FIN, rows: 20, steps: 7 })
    .mouth(skin, { fits: true, cap: 0.085, wide: 0.72, low: 0.62, up: 0.10, along: 0.06, thin: 0.013, thick: 0.013, rises: 0.05, dye: [92, 146, 88] })
    .eye([0.730, 0.112, -0.104], 0.034, { lid: 0.44 }).eye([0.730, 0.112, 0.104], 0.030, { lid: 0.44 });
};
export const kind: Kind = { make: pike, tall: 0.52, shows: 0.28, night: [4.6, 2.5, 3.9], light: [0.30, 1.0, 0.25], heart: [0.24, 0, 0.14] };
