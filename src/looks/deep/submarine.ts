import { capped, Form, smooth, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const HALF = 0.225, GLOW: Dye = [255, 214, 120], BARLEY: Dye = [255, 178, 34], ICING: Paint = { dye: [255, 250, 244], milk: 1 }, FIN: Paint = { dye: [255, 120, 70], share: 0.2 }, CANE: readonly Dye[] = [[255, 250, 244], [240, 70, 92]];
const skin: Surface = (u, a) => { const wide = HALF * capped(u, 0.30, 0.55); return [0.86 - 1.62 * u, wide * Math.cos(a) - 0.05, wide * Math.sin(a)]; };
/** A small submarine of boiled sugar, with a light before it and one behind each window. */
function submarine(): Form {
  const form = new Form()
    .petal([-0.80, -0.05, -0.02], { way: Math.PI / 2 + 0.25, long: 0.20, spread: 0.7, foot: 0.03, wave: 0.02, rays: 2, rows: 12, steps: 5, paint: FIN }).petal([-0.80, -0.05, -0.02], { way: -Math.PI / 2 - 0.25, long: 0.20, spread: 0.7, foot: 0.03, wave: 0.02, rays: 2, rows: 12, steps: 5, paint: FIN })
    .petal([-0.52, 0.02, 0], { way: 2.0, long: 0.22, spread: 0.3, foot: 0.09, rays: 3, rows: 14, steps: 5, paint: FIN }).petal([-0.52, -0.12, 0], { way: -2.0, long: 0.19, spread: 0.3, foot: 0.09, rays: 3, rows: 14, steps: 5, paint: FIN });
  // What one looks out through above the water is a candy cane.
  limb(form, (u): Point => [0.13 + (u > 0.72 ? 0.10 * Math.sin(5.6 * (u - 0.72)) : 0), 0.28 + 0.27 * Math.min(u, 0.72) / 0.72 + (u > 0.72 ? 0.045 * (1 - Math.cos(5.6 * (u - 0.72) * 1.0)) : 0), 0], (u) => 0.022 * capped(u, 0.03, 0.05), { rows: 27, round: 8, hangs: 1, paint: (u) => ({ dye: CANE[Math.floor(9 * u) % 2]!, milk: 0.9 }) });
  form.skin(22, 28, (u, a) => { const y = 0.33 - 0.26 * u, r = 0.15 * capped(u, 0.35) * (1 + 0.12 * u); return [0.10 + 1.35 * r * Math.cos(a), y, 0.75 * r * Math.sin(a)]; }, () => 0.10, () => ({ dye: BARLEY, share: 0.40 }));
  form.skin(44, 32, skin, (u) => HALF * capped(u, 0.30, 0.55), (_, a) => ({ dye: BARLEY, share: 0.40, milk: 0.10 + 0.10 * smooth(0, -0.9, Math.cos(a)) }));
  // Rings of icing hold it together.
  for (const u of [0.26, 0.60]) form.string((t): Point => { const [x, y, z] = skin(u, Math.PI * (0.02 + 0.96 * t)); return [x, y, z * 1.02]; }, 0.013, ICING, 22);
  for (let i = 0; i < 5; i++) { const at = skin(0.325 + 0.055 * i, 1.32); form.ball(at, [0.036, 0.036, 0.014], ICING, 8, 14).lamp(at, 0.026, GLOW); }
  form.ball([0.10, 0.22, 0.12], [0.036, 0.036, 0.014], ICING, 8, 14).lamp([0.10, 0.22, 0.125], 0.026, GLOW);
  return form.petal([0.52, -0.14, 0.17], { way: -2.6, long: 0.20, spread: 0.7, foot: 0.03, out: 0.08, hangs: 2, rays: 3, rows: 12, steps: 5, paint: FIN }).lamp([0.80, -0.05, 0.10], 0.060, GLOW);
}
export const kind: Kind = { make: submarine, tall: 0.68, shows: 0.34, heart: [0.30, -0.05, 0.20] };
