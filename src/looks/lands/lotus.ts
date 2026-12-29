import { Form, type Dye, type Paint, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { glows } from "./lathe.ts";

const mix = (a: Dye, b: Dye, t: number): Dye => a.map((v, i) => Math.round(v + (b[i]! - v) * t)) as unknown as Dye;
const ICE: Dye = [112, 176, 255], LILAC: Dye = [178, 170, 255], DAWN: Dye = [255, 226, 250], PEARL: Dye = [244, 252, 255];
/** Where THE WHALE rests, and where its song comes from: a water lily as large as a house, open, its petals clear as glass, pale blue at their feet and like the dawn at their tips, with a bed of white marshmallow in it and lights like dew. 1 high at its middle petals would be 0.6 of it: they rise to 1.6, and it is five wide. */
function lotus(): Form {
  const form = new Form(), square = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
  /** A petal from its foot: `way` to where it goes, 0 straight up, and it bows outwards the more the farther it is. Smooth and full, with a round tip. */
  const petal = (foot: Point, way: number, long: number, wide: number, bows: number, tip: Dye): Form => form.skin(20, 18, (t, a): Point => {
    const turned = way + bows * t * t, x = foot[0] + long * t * Math.sin(way + 0.5 * bows * t), y = foot[1] + long * t * Math.cos(way + 0.6 * bows * t), full = (0.32 + 0.68 * Math.sin(1.57 * Math.min(1, 1.55 * t))) * Math.max(0, 1 - t ** 4) ** 0.5, half = wide * full * Math.cos(a);
    return [x + half * Math.cos(turned), y - half * Math.sin(turned), foot[2] + 0.10 * full * Math.sin(a)];
  }, () => 0.06, (t, a): Paint => ({ dye: mix(t < 0.5 ? mix(ICE, LILAC, t / 0.5) : mix(LILAC, tip, (t - 0.5) / 0.5), PEARL, 0.35 * Math.max(0, Math.cos(6 * Math.cos(a))) ** 6), milk: 0.78 }));
  for (let i = -4; i <= 4; i++) petal([0.40 * i, 0.06, -0.4], 0.20 * i, 1.62 - 0.035 * i * i, 0.36, 0.10 * i, DAWN);
  for (let i = -4; i < 4; i++) petal([0.46 * (i + 0.5), 0.04, -0.3], 0.25 * (i + 0.5), 1.18 - 0.02 * i * i, 0.33, 0.14 * (i + 0.5), PEARL);
  // The bed: marshmallows close together, a little higher at both ends.
  for (let i = -3; i <= 3; i++) form.skin(14, 22, (u, a) => { const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.42; return [0.60 * i + 0.36 * square(c, 0.55), 0.07 + 0.020 * i * i + 0.19 * r * square(Math.cos(a), 0.75), 0.05 * (i & 1) + 0.3 * r * Math.sin(a)]; }, () => 0.2, () => ({ dye: i & 1 ? [214, 224, 255] : [244, 248, 255], milk: 0.94, sugar: 0.35 }));
  // The lowest petals lie open before it, and there is dew of light on them.
  for (const side of [-1, 1]) for (const [x, way, long] of [[1.55, 1.05, 1.02], [1.85, 1.34, 0.86]] as const) petal([side * x, 0.02, 0.25], side * way, long, 0.24, side * 0.30, DAWN);
  for (const [i, [x, y]] of ([[-2.36, 0.34], [-1.98, 0.84], [-1.30, 1.22], [-0.62, 1.42], [0.08, 1.55], [0.72, 1.40], [1.36, 1.18], [2.02, 0.80], [2.40, 0.32]] as const).entries()) glows(form, [x, y, 0.3], [0.020, 0.022, 0.01], i & 1 ? [255, 176, 216] : [190, 232, 255]);
  return form;
}
export const kind: Kind = { make: lotus, tall: 1, shows: 0 };
