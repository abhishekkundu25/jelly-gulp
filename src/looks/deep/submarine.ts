import { capped, Form, smooth, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import { limb } from "./limb.ts";

const HALF = 0.225, GLOW: Dye = [255, 206, 104], ICING: Paint = { dye: [255, 250, 244], milk: 1 }, CANE: readonly Dye[] = [[255, 250, 244], [240, 70, 92]];
const skin: Surface = (u, a) => { const wide = HALF * capped(u, 0.30, 0.55); return [0.86 - 1.62 * u, wide * Math.cos(a) - 0.05, wide * Math.sin(a)]; };
/** A small submarine of boiled sugar, with a light before it and one behind each window. */
export function submarine(): Form {
  const form = new Form()
    .petal([-0.80, -0.05, -0.02], { way: Math.PI / 2 + 0.25, long: 0.20, spread: 0.7, foot: 0.03, wave: 0.02, rays: 2, rows: 12, steps: 5 }).petal([-0.80, -0.05, -0.02], { way: -Math.PI / 2 - 0.25, long: 0.20, spread: 0.7, foot: 0.03, wave: 0.02, rays: 2, rows: 12, steps: 5 })
    .petal([-0.52, 0.02, 0], { way: 2.0, long: 0.22, spread: 0.3, foot: 0.09, rays: 3, rows: 14, steps: 5 }).petal([-0.52, -0.12, 0], { way: -2.0, long: 0.19, spread: 0.3, foot: 0.09, rays: 3, rows: 14, steps: 5 });
  // What one looks out through above the water is a candy cane.
  limb(form, (u): Point => [0.13 + (u > 0.72 ? 0.10 * Math.sin(5.6 * (u - 0.72)) : 0), 0.28 + 0.27 * Math.min(u, 0.72) / 0.72 + (u > 0.72 ? 0.045 * (1 - Math.cos(5.6 * (u - 0.72) * 1.0)) : 0), 0], (u) => 0.022 * capped(u, 0.03, 0.05), { rows: 40, round: 10, hangs: 1, paint: (u) => ({ dye: CANE[Math.floor(9 * u) % 2]!, milk: 0.9 }) });
  form.skin(22, 28, (u, a) => { const y = 0.33 - 0.26 * u, r = 0.15 * capped(u, 0.35) * (1 + 0.12 * u); return [0.10 + 1.35 * r * Math.cos(a), y, 0.75 * r * Math.sin(a)]; }, () => 0.10, () => ({ share: 1 }));
  form.skin(60, 36, skin, (u) => HALF * capped(u, 0.30, 0.55), (_, a) => ({ milk: 0.10 + 0.10 * smooth(0, -0.9, Math.cos(a)) }));
  // Rings of icing hold it together.
  for (const u of [0.26, 0.60]) form.string((t): Point => { const [x, y, z] = skin(u, Math.PI * (0.02 + 0.96 * t)); return [x, y, z * 1.02]; }, 0.013, ICING, 22);
  for (let i = 0; i < 5; i++) { const [x, y, z] = skin(0.325 + 0.055 * i, 1.32); form.lamp([x, y, z], 0.030, GLOW); }
  form.lamp([0.10, 0.22, 0.13], 0.028, GLOW);
  return form.petal([0.52, -0.14, 0.17], { way: -2.6, long: 0.20, spread: 0.7, foot: 0.03, out: 0.08, hangs: 2, rays: 3, rows: 12, steps: 5 }).lamp([0.80, -0.05, 0.10], 0.060, GLOW);
}
