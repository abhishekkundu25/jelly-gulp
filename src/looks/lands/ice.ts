import { Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

const DYES: readonly Dye[] = [[222, 244, 255], [196, 230, 255], [240, 250, 255]];
/** Clear ice that hangs down from the surface: a broad floe with blunt cones of sugar under it. It is 1 deep and more than twice as wide. */
function ice(): Form {
  const form = new Form();
  for (const [i, [x, deep, wide]] of ([[-0.95, 0.34, 0.26], [0.98, 0.42, 0.28], [-0.56, 0.62, 0.27], [0.55, 0.78, 0.30], [0.02, 1.0, 0.36], [-0.28, 0.46, 0.24], [0.28, 0.52, 0.22]] as const).entries()) {
    const at = (k: number, down: number, r: number): Point => { const w = (Math.PI / 3) * k + 0.4 * i; return [x + r * Math.cos(w) + 0.04 * Math.sin(3 * i) * down, 0.10 - down, r * Math.sin(w)]; };
    for (let k = 0; k < 6; k++) {
      if (Math.sin((Math.PI / 3) * (k + 0.5) + 0.4 * i) < -0.05) continue;
      form.facet([at(k, 0, wide), at(k + 1, 0, wide), at(k + 1, 0.45 * deep, 0.74 * wide), at(k, 0.45 * deep, 0.74 * wide)], { dye: DYES[i % 3]! });
      form.facet([at(k, 0.45 * deep, 0.74 * wide), at(k + 1, 0.45 * deep, 0.74 * wide), at(k + 1, deep, 0.12 * wide), at(k, deep, 0.12 * wide)], { dye: DYES[(i + 1) % 3]! });
    }
  }
  return form;
}
export const kind: Kind = { make: ice, tall: 1, shows: 0 };
