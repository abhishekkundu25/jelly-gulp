import { Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { glows, turned, WHITE } from "./lathe.ts";

/** A buoy of red and white sugar that rides on the waves, on a string of beads that goes down until one does not see it any more. It is 1 high, its string six times as long. */
function buoy(): Form {
  const form = new Form();
  for (let i = 0; i < 26; i++) form.ball([0.10 * Math.sin(0.42 * i), -0.62 - 0.215 * i, 0], [0.050 * (1 - 0.018 * i), 0.082, 0.05], { dye: (i & 1 ? [255, 250, 246] : [150, 214, 226]) as Dye, milk: 0.8 }, 7, 10);
  turned(form, (u) => [0.46 * Math.min(1, (6 * u) ** 0.6) * Math.min(1, (3.2 * (1 - u)) ** 0.7), 0.16 - 0.74 * u], { rows: 22, paint: (u) => ({ dye: (Math.floor(5 * u + 0.4) & 1 ? [255, 250, 246] : [238, 84, 100]) as Dye, milk: 0.92 }) });
  for (const side of [-1, 1]) limb(form, (u): Point => [side * (0.26 - 0.20 * u), 0.10 + 0.62 * u, 0.05], () => 0.026, { rows: 4, round: 8, paint: () => WHITE });
  return glows(form, [0, 0.76, 0.08], [0.085, 0.10, 0.05], [120, 236, 226]);
}
export const kind: Kind = { make: buoy, tall: 1, shows: 0 };
