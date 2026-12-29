import { capped, Form, smooth, through, type Surface } from "./form.ts";

const HIGH = through(0.27, 0.31, 0.33, 0.335, 0.325, 0.30, 0.255, 0.20, 0.145, 0.10, 0.07, 0.052, 0.045), DEEP = through(0.26, 0.30, 0.32, 0.32, 0.31, 0.28, 0.235, 0.18, 0.125, 0.085, 0.06, 0.045, 0.035);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.17, 0.02), flutes = 1 + 0.026 * Math.cos(18 * a) * smooth(0.25, -0.2, cos) * smooth(0.06, 0.16, u) * smooth(0.60, 0.45, u);
  return [1 - 1.72 * u, HIGH(u) * front * cos * flutes + 0.29 * smooth(0.55, 1.05, u) - 0.02, DEEP(u) * front * sin * flutes];
};
/** The giant of the Tide Pool: a whale of blancmange, fluted along its belly by the mould it was turned out of. */
export const whale = (): Form => new Form()
  .petal([-0.66, 0.24, -0.03], { way: 1.75, long: 0.36, spread: 1.0, foot: 0, out: -0.24, hangs: 0, curl: 0.5, wave: 0, rays: 0, full: 2 })
  .petal([0.40, -0.16, -0.24], { way: -2.2, long: 0.38, spread: 0.7, foot: 0, out: -0.2, hangs: 2, curl: -0.4, wave: 0, rays: 0, full: 2 })
  .skin(80, 60, skin, DEEP, (_, a) => ({ milk: 0.72 + 0.12 * Math.cos(a) }))
  .petal([-0.66, 0.24, 0.03], { way: 3.0, long: 0.40, spread: 1.0, foot: 0, out: 0.24, hangs: 0, curl: -0.5, wave: 0, rays: 0, full: 2 })
  .petal([0.42, -0.15, 0.27], { way: -2.3, long: 0.44, spread: 0.75, foot: 0, out: 0.2, hangs: 2, curl: -0.4, wave: 0, rays: 0, full: 2 })
  .eye([0.655, 0.0, 0.315], 0.020);
