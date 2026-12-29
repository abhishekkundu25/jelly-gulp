import { Form, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { drips } from "./lathe.ts";

const LAYERS: readonly (readonly [wide: number, low: number, high: number, dye: Dye])[] = [[3.75, -0.25, 0.40, [214, 150, 255]], [3.20, 0.32, 0.72, [255, 160, 190]], [2.60, 0.64, 1.0, [255, 196, 160]]];
/** Where the crocodile lies: three broad terraces of sherbet, one on the other, each with icing that has run over its rim. 1 high, and seven times as long. */
function basin(): Form {
  const form = new Form();
  for (const [wide, low, high, dye] of LAYERS) {
    const slab: Surface = (u, a) => { const x = 1 - 2 * u, ends = Math.max(0, 1 - Math.abs(x) ** 14) ** 0.5, c = Math.cos(a), s = Math.sin(a); return [wide * x, 0.5 * (low + high) + 0.5 * (high - low) * Math.sign(c) * Math.abs(c) ** 0.45 * ends, 0.5 * Math.sign(s) * Math.abs(s) ** 0.6 * ends]; };
    form.skin(30, 14, slab, () => 0.2, (_, a) => ({ dye, share: 0.3, milk: 0.74, sugar: Math.cos(a) > 0.5 ? 0.6 : 0.1 }));
    drips(form, -0.965 * wide, 0.965 * wide, () => high - 0.03, 0.5, 0.042);
  }
  return form;
}
export const kind: Kind = { make: basin, tall: 1, shows: 0 };
