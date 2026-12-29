import { Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

const ROSE: Dye = [255, 196, 206], MILK: Dye = [255, 246, 240];
/** An open shell of white chocolate, and in it a pearl. */
function clam(): Form {
  const form = new Form();
  const half = (way: number, z: number): Form => form.skin(16, 32, (u, a) => { const r = 0.56 * Math.sin(1.62 * u), flute = 1 + 0.035 * Math.cos(12 * a) * u, x = r * Math.cos(a) * flute, y = 0.20 * Math.cos(1.5 * u); return [x, 0.16 - way * 0.02 + (way > 0 ? 0.30 + r * Math.sin(a) * flute * 0.86 : -y * 0.55 + 0.06), z + (way > 0 ? -0.25 - y : r * Math.sin(a) * 0.5)] as Point; }, () => 0.06, (_, a) => ({ dye: Math.cos(12 * a) > 0.3 ? ROSE : MILK, milk: 0.95 }));
  half(1, 0), half(-1, 0.1);
  return form.ball([0, 0.24, 0.12], [0.14, 0.14, 0.14], { dye: [246, 238, 255], milk: 0.6 }, 14, 18);
}
export const kind: Kind = { make: clam, tall: 1, shows: 0 };
