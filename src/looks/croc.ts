import { capped, Form, hill, smooth, through, type Point, type Surface } from "./form.ts";

const HIGH = through(0.085, 0.080, 0.085, 0.115, 0.165, 0.200, 0.210, 0.200, 0.165, 0.125, 0.095, 0.070, 0.045, 0.020), DEEP = through(0.115, 0.120, 0.120, 0.150, 0.190, 0.225, 0.235, 0.215, 0.165, 0.115, 0.075, 0.050, 0.030, 0.014);
const LIFT = through(0.00, -0.005, 0.00, 0.02, 0.02, 0.01, 0.00, 0.00, 0.01, 0.03, 0.05, 0.075, 0.10, 0.12);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.05, 0.03), back = Math.max(0, cos) ** 6;
  // Two bumps for its nose, two for its eyes, and a row of soft gumdrops down its back.
  const nose = 0.045 * hill(u - 0.035, 0.030) * Math.max(0, cos) ** 3, brow = 0.075 * hill(u - 0.255, 0.035) * hill(Math.abs(sin) - 0.55, 0.35) * Math.max(0, cos), drops = 0.075 * Math.abs(Math.sin(34 * u)) ** 0.8 * smooth(0.36, 0.42, u) * smooth(0.98, 0.80, u) * back;
  return [1 - 2 * u, HIGH(u) * front * cos + LIFT(u) + nose + brow + drops, DEEP(u) * front * sin];
};
/** The long line of its mouth, which goes up into its cheek. */
const line = (side: number) => (t: number): Point => { const u = 0.015 + 0.265 * t, [x, y, z] = skin(u, Math.PI / 2 + 0.20 - 0.55 * smooth(0.72, 1, t) + 0.05 * Math.sin(14 * t)); return [x, y, side * (z + 0.004)]; };
const LEG = { long: 0.24, wide: 0.070, thick: 0.75 } as const;
/** The hunter of Soda Springs: a gummy crocodile. All of its long mouth smiles, and there is nothing in it. */
export const croc = (): Form => new Form()
  .leaf([0.18, -0.10, -0.16], { ...LEG, way: -1.9, out: -0.05, curl: -0.5 }).leaf([-0.30, -0.09, -0.12], { ...LEG, way: -2.2, out: -0.05, curl: -0.4 })
  .string(line(-1), 0.011, { dye: [255, 240, 255] }, 30)
  .skin(110, 40, skin, DEEP, (_, a) => ({ milk: 0.25 * smooth(-0.3, -0.8, Math.cos(a)) }))
  .leaf([0.24, -0.09, 0.17], { ...LEG, way: -2.0, out: 0.08, curl: -0.6 }).leaf([-0.24, -0.08, 0.13], { ...LEG, way: -2.3, out: 0.07, curl: -0.5 })
  .string(line(1), 0.011, { dye: [255, 240, 255] }, 30)
  .eye([0.50, 0.205, -0.095], 0.046).eye([0.475, 0.200, 0.115], 0.052);
