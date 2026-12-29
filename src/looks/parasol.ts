import { Form, smooth, type Point } from "./form.ts";

/** A thread of candy lace that trails in waves. */
const lace = (form: Form, y: number, z: number, long: number, turn: number): Form => form.string((u): Point => [0.10 - long * u, y * (1 - 0.35 * u) + 0.075 * Math.sin(7 * u + turn) * u ** 0.6, z * (1 - 0.3 * u) + 0.06 * Math.cos(6 * u + turn) * u], 0.038 - 0.010 * Math.abs(y), {}, 26);
/** A parasol: a jelly fish that really is one, with a frill and laces. */
export function parasol(): Form {
  const form = new Form();
  for (const [y, z, long, turn] of [[0.42, -0.2, 0.92, 0], [-0.40, -0.22, 1.0, 2], [0.16, -0.38, 1.12, 4]] as const) lace(form, y, z, long, turn);
  // Its dome, whose rim is turned in and frilled.
  form.skin(44, 48, (u, a) => {
    const out = u < 0.74, t = out ? u / 0.74 : (u - 0.74) / 0.26, way = out ? 1.78 * t : 0, frill = 1 + 0.055 * Math.cos(10 * a) * smooth(0.45, 0.74, u) * smooth(1, 0.8, u);
    const r = out ? 0.66 * Math.sin(way) ** 0.92 : 0.66 * Math.sin(1.78) ** 0.92 * (1 - t) ** 0.6, x = out ? 0.18 + 0.80 * Math.cos(way) : 0.18 + 0.80 * Math.cos(1.78) + 0.34 * t;
    return [x, r * frill * Math.cos(a), r * frill * Math.sin(a)];
  }, (u) => 0.34 * smooth(1.05, 0.5, u) + 0.06, (u) => ({ dye: [255, 250, 245], share: 0.35 + 0.65 * smooth(0.10, 0.55, u) }));
  lace(form, 0.02, 0.10, 1.30, 1), lace(form, 0.30, 0.34, 0.95, 5), lace(form, -0.28, 0.36, 1.10, 3);
  return form.eye([0.66, 0.06, 0.40], 0.105).eye([0.86, 0.08, -0.14], 0.095);
}
