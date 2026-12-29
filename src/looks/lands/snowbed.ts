import { Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

const SNOW: Dye = [246, 250, 255], CLEAR: readonly Dye[] = [[190, 230, 255], [214, 196, 255], [210, 246, 250]];
/** Where the Narwhal rests: a long soft drift of sugar snow, and at both its ends a fan of clear crystals. 1 high at its crystals, six times as long. */
function snowbed(): Form {
  const form = new Form();
  for (const side of [-1, 1]) for (const [i, [x, lean, high, wide]] of ([[2.62, 0.62, 0.62, 0.10], [2.40, 0.36, 0.86, 0.125], [2.14, 0.12, 1.02, 0.14], [1.90, -0.10, 0.66, 0.11], [2.86, 0.86, 0.42, 0.09]] as const).entries()) {
    const at = (k: number, up: number, r: number): Point => { const w = (Math.PI / 3) * k + 0.5 + i, a = r * Math.cos(w); return [side * (x + a * Math.cos(lean) + up * Math.sin(lean)), up * Math.cos(lean) - a * Math.sin(lean) - 0.08, r * Math.sin(w)]; };
    for (let k = 0; k < 6; k++) {
      if (Math.sin((Math.PI / 3) * (k + 0.5) + 0.5 + i) < -0.05) continue;
      form.facet([at(k, 0, wide), at(k + 1, 0, wide), at(k + 1, high, wide), at(k, high, wide)], { dye: CLEAR[(i + k) % 3]! });
      form.facet([at(k, high, wide), at(k + 1, high, wide), at(k + 1, high + 1.1 * wide, 0.3 * wide), at(k, high + 1.1 * wide, 0.3 * wide)], { dye: CLEAR[(i + k + 1) % 3]! });
    }
  }
  form.skin(34, 14, (u, a) => { const x = 1 - 2 * u, ends = Math.sqrt(Math.max(0, 1 - x ** 6)), c = Math.cos(a); return [2.95 * x, 0.02 + ends * (c > 0 ? 0.17 + 0.05 * Math.sin(5.2 * x + 1) : 0.22) * c, 0.3 * ends * Math.sin(a)]; }, () => 0.15, () => ({ dye: SNOW, milk: 0.97, sugar: 0.7 }));
  return form;
}
export const kind: Kind = { make: snowbed, tall: 1, shows: 0 };
