import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { fanAt } from "./fan.ts";

const STALK: Paint = { dye: [255, 226, 170], share: 0.3, milk: 0.85 };
/** Where the Royal Seahorse rests: two tall fans that lean towards each other like curtains, and between them a stalk with a loop, on which it can hold on. */
function throne(): Form {
  const form = new Form();
  fanAt(form, -0.62, 1.0, -0.2, 0.10, 9), fanAt(form, 0.62, 0.96, -0.2, -0.10, 9);
  limb(form, (u): Point => (u < 0.55 ? [0.03 * Math.sin(5.712 * u), -0.05 + 0.80 * u, 0] : [0.075 * Math.sin(((u - 0.55) / 0.45) * 5.4), 0.465 - 0.075 * Math.cos(((u - 0.55) / 0.45) * 5.4), 0]), (u) => 0.026 * (1 - 0.35 * u), { rows: 30, round: 9, paint: () => STALK });
  for (const [x, high, lean] of [[-0.98, 0.42, -0.25], [0.98, 0.46, 0.25], [-0.26, 0.24, -0.1], [0.27, 0.26, 0.1]] as const) fanAt(form, x, high, 0.1, lean, 5);
  return form;
}
export const kind: Kind = { make: throne, tall: 1, shows: 0 };
