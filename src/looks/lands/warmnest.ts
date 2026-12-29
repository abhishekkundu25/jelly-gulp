import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";

const STONES: readonly Dye[] = [[255, 140, 96], [214, 104, 120], [255, 170, 130], [186, 92, 130]];
/** A ring of warm stones in a cave that glows like embers under ash: something is being kept warm there. 1 high at its rim, and 3.4 wide. */
function warmnest(): Form {
  const form = new Form();
  for (const [i, [x, y, r]] of ([[-1.05, 0.70, 0.34], [-0.62, 0.62, 0.30], [0.60, 0.62, 0.31], [1.06, 0.68, 0.33], [-1.36, 0.30, 0.38], [1.36, 0.30, 0.38], [-0.80, 0.22, 0.42], [-0.02, 0.18, 0.46], [0.78, 0.22, 0.42]] as const).entries()) form.ball([x, y, 0.05 * i - 0.2], [1.16 * r, r, r], { dye: STONES[(3 * i) % 4]!, milk: 0.5, sugar: 0.25 }, 10, 18);
  return form;
}
export const kind: Kind = { make: warmnest, tall: 1, shows: 0 };
