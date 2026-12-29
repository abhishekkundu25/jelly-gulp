import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { glows } from "./lathe.ts";

const STONES: readonly Dye[] = [[255, 140, 96], [214, 104, 120], [255, 170, 130], [186, 92, 130]];
/** A ring of warm stones in a cave that glows like embers under ash: something is being kept warm there. 1 high at its rim, and 3.4 wide. */
function warmnest(): Form {
  const form = new Form();
  // The embers: they shine by themselves, over the stones behind and between those before.
  const embers = (all: readonly (readonly [number, number, number])[], dye: Dye): void => { for (const [x, y, r] of all) glows(form, [x, y, 0.1], [1.5 * r, r, 0.05], dye); };
  embers([[0, 0.50, 0.44], [-0.62, 0.46, 0.34], [0.62, 0.46, 0.34]], [214, 84, 44]), embers([[0, 0.50, 0.28], [-0.60, 0.46, 0.18], [0.60, 0.46, 0.18]], [255, 138, 70]);
  for (const [i, [x, y, r]] of ([[-1.05, 0.70, 0.34], [-0.62, 0.62, 0.30], [0.60, 0.62, 0.31], [1.06, 0.68, 0.33], [-1.36, 0.30, 0.38], [1.36, 0.30, 0.38], [-0.80, 0.22, 0.42], [-0.02, 0.18, 0.46], [0.78, 0.22, 0.42]] as const).entries()) form.ball([x, y, 0.05 * i - 0.2], [1.16 * r, r, r], { dye: STONES[(3 * i) % 4]!, milk: 0.5, sugar: 0.25 }, 10, 18);
  return form;
}
export const kind: Kind = { make: warmnest, tall: 1, shows: 0 };
