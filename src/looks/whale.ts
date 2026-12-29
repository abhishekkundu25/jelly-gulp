import { capped, Form, smooth, through, type Surface } from "./form.ts";

const HIGH = through(0.27, 0.31, 0.33, 0.335, 0.325, 0.30, 0.255, 0.20, 0.145, 0.10, 0.07, 0.052, 0.045), DEEP = through(0.26, 0.30, 0.32, 0.32, 0.31, 0.28, 0.235, 0.18, 0.125, 0.085, 0.06, 0.045, 0.035);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.17, 0.02), flutes = 1 + 0.026 * Math.cos(18 * a) * smooth(0.25, -0.2, cos) * smooth(0.06, 0.16, u) * smooth(0.60, 0.45, u);
  return [1 - 1.72 * u, HIGH(u) * front * cos * flutes + 0.29 * smooth(0.55, 1.05, u) - 0.02, DEEP(u) * front * sin * flutes];
};
const LEAF = { paint: { milk: 0.6 } } as const;
/** The giant of the Tide Pool: a whale of blancmange, fluted along its belly by the mould it was turned out of. */
export const whale = (): Form => new Form()
  .leaf([-0.62, 0.21, -0.02], { ...LEAF, way: 1.95, long: 0.36, wide: 0.085, out: -0.16, curl: 0.65, hangs: 0 })
  .leaf([0.40, -0.17, -0.20], { ...LEAF, way: -2.05, long: 0.40, wide: 0.080, out: -0.14, curl: -0.55 })
  .skin(80, 60, skin, DEEP, (_, a) => ({ milk: 0.72 + 0.12 * Math.cos(a) }))
  .leaf([-0.62, 0.21, 0.02], { ...LEAF, way: 3.05, long: 0.42, wide: 0.090, out: 0.16, curl: -0.60, hangs: 0 })
  .leaf([0.42, -0.15, 0.24], { ...LEAF, way: -2.15, long: 0.50, wide: 0.095, out: 0.14, curl: -0.60 })
  .eye([0.655, 0.0, 0.315], 0.020);
