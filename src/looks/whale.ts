import { capped, Form, smooth, through, type Point, type Surface } from "./form.ts";

const HIGH = through(0.27, 0.31, 0.33, 0.335, 0.325, 0.30, 0.255, 0.20, 0.145, 0.10, 0.07, 0.052, 0.045), DEEP = through(0.26, 0.30, 0.32, 0.32, 0.31, 0.28, 0.235, 0.18, 0.125, 0.085, 0.06, 0.045, 0.035);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.17, 0.02), flutes = 1 + 0.026 * Math.cos(18 * a) * smooth(0.25, -0.2, cos) * smooth(0.06, 0.16, u) * smooth(0.60, 0.45, u);
  return [1 - 1.72 * u, HIGH(u) * front * cos * flutes + 0.29 * smooth(0.55, 1.05, u) - 0.02, DEEP(u) * front * sin * flutes];
};
/** A flipper or a fluke: a flat leaf of the same blancmange, thick at its root and bent like a sickle. */
const leaf = (form: Form, [x, y, z]: Point, way: number, long: number, wide: number, out: number, curl: number, hangs: 0 | 2): Form => form.skin(26, 20, (u, a) => {
  const turned = way + curl * u, half = wide * capped(u, 0.42, 0.62), along = long * u;
  return [x + along * Math.cos(turned) - half * Math.cos(a) * Math.sin(turned), y + along * Math.sin(turned) + half * Math.cos(a) * Math.cos(turned), z + out * u + 0.30 * half * Math.sin(a)];
}, () => 0.10, () => ({ milk: 0.6 }), hangs);
/** The giant of the Tide Pool: a whale of blancmange, fluted along its belly by the mould it was turned out of. */
export function whale(): Form {
  const form = new Form();
  leaf(form, [-0.62, 0.21, -0.02], 1.95, 0.36, 0.085, -0.16, 0.65, 0), leaf(form, [0.40, -0.17, -0.20], -2.05, 0.40, 0.080, -0.14, -0.55, 2);
  form.skin(80, 60, skin, DEEP, (_, a) => ({ milk: 0.72 + 0.12 * Math.cos(a) }));
  leaf(form, [-0.62, 0.21, 0.02], 3.05, 0.42, 0.090, 0.16, -0.60, 0), leaf(form, [0.42, -0.15, 0.24], -2.15, 0.50, 0.095, 0.14, -0.60, 2);
  return form.eye([0.655, 0.0, 0.315], 0.020);
}
