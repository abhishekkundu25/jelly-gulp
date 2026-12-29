import { Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { glows } from "./lathe.ts";

const LAMPS: readonly Dye[] = [[112, 226, 255], [255, 140, 214], [150, 255, 214]];
/** A bush of thin soft twigs with a small light at the tip of each: at night one sees only the lights. */
function starfan(): Form {
  const form = new Form();
  for (let i = 0; i < 9; i++) {
    const k = (i - 4) / 4, far = 0.98 - 0.26 * k * k - 0.13 * (i & 1), way = 0.95 * k, at = (u: number): Point => [far * Math.sin(way * (0.35 + 0.65 * u)) * u + 0.03 * k, far * Math.cos(way * u) * u - 0.04 * (1 - u), 0.02 * (i & 1)];
    limb(form, at, (u) => 0.020 * (1 - 0.55 * u), { rows: 12, round: 6, paint: () => ({ milk: 0.5 }) });
    const [x, y] = at(1);
    glows(form, [x, y, 0.1], [0.030, 0.030, 0.02], LAMPS[i % 3]!), glows(form, [at(0.62)[0], at(0.62)[1], 0.1], [0.015, 0.015, 0.01], LAMPS[(i + 1) % 3]!);
  }
  return form;
}
export const kind: Kind = { make: starfan, tall: 1, shows: 0 };
