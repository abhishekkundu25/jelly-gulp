import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";

const ROSE: Dye = [255, 176, 196], MILK: Dye = [255, 246, 240], FLUTES = 11;
/** An open shell of white chocolate with rose in its flutes: one half stands up behind, the other lies in the sand, and between them is a pearl. */
function clam(): Form {
  const form = new Form();
  const half = (y: number, z: number, [wide, high, deep]: readonly [number, number, number], below: number): Form => form.skin(16, 44, (u, a) => {
    // From its hinge the flutes run out to a rim in soft scallops.
    const r = Math.sin(Math.PI * u), way = a - Math.PI, turn = Math.cos(FLUTES * way), far = r * (1 + 0.05 * turn * r);
    return [wide * far * Math.sin(way), y + high * (far * Math.cos(way) * (Math.cos(way) < 0 ? below : 1)), z + deep * Math.cos(Math.PI * u) + 0.02 * turn * r];
  }, () => 0.06, (_, a) => ({ dye: Math.cos(FLUTES * (a - Math.PI)) > 0.1 ? MILK : ROSE, milk: 0.92 }));
  half(0.34, -0.1, [0.60, 0.62, 0.10], 0.45), half(0.13, 0.15, [0.62, 0.17, 0.24], 1);
  return form.ball([0, 0.33, 0.34], [0.155, 0.155, 0.155], { dye: [240, 232, 255], milk: 0.75 }, 14, 18);
}
export const kind: Kind = { make: clam, tall: 1, shows: 0 };
