import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";

const PEARL: Dye = [236, 246, 255], TEAL: Dye = [120, 206, 226], LILAC: Dye = [196, 186, 255];
/** Where the Lake Monster rests: a giant scallop of mother of pearl that lies open on a mountain top in the blue. Its lower half is a broad dish, the upper one stands behind it like the back of a sofa. 1 high at its back, well over four times as wide as its dish is deep. */
function shellbed(): Form {
  const form = new Form(), FLUTES = 13;
  // Behind: flutes run out from its hinge to a rim in soft scallops.
  form.skin(16, 10 * FLUTES, (u, a) => { const r = Math.sin(Math.PI * u), way = a - Math.PI, turn = Math.cos(FLUTES * way), far = r * (1 + 0.035 * turn * r); return [2.05 * far * Math.sin(way), 0.10 + (Math.cos(way) < 0 ? 0.12 : 1.05) * far * Math.cos(way), -0.3 + 0.12 * Math.cos(Math.PI * u) + 0.02 * turn * r]; }, () => 0.1, (u, a) => ({ dye: Math.sin(Math.PI * u) > 0.93 ? TEAL : Math.cos(FLUTES * (a - Math.PI)) > 0 ? PEARL : LILAC, milk: 0.92 }));
  // The dish: broad and shallow, and thick at its rim.
  form.skin(90, 14, (u, a) => { const x = 1 - 2 * u, ends = Math.sqrt(Math.max(0, 1 - x ** 6)), c = Math.cos(a), flute = 1 + 0.12 * Math.cos(34 * x); return [2.25 * x, 0.10 + 0.20 * x ** 4 + ends * (c > 0 ? 0.05 : 0.20 * flute) * c, 0.3 * ends * Math.sin(a)]; }, () => 0.12, (u) => ({ dye: Math.cos(34 * (1 - 2 * u)) > 0 ? PEARL : LILAC, milk: 0.92 }));
  return form.string((t) => { const x = 2 * t - 1; return [2.22 * x, 0.15 + 0.20 * x ** 4, 0.28]; }, 0.040, { dye: [255, 255, 255], milk: 1 }, 40);
}
export const kind: Kind = { make: shellbed, tall: 1, shows: 0 };
