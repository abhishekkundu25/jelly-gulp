import { capped, Form, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { EMBER, GLOWS } from "./arm.ts";
import { limb } from "./limb.ts";

/** Two whole turns, closer and closer. */
const LINE = (t: number): Point => { const w = 0.5 + 11.5 * t, r = 0.80 * Math.exp(-0.135 * w); return [0.06 + r * Math.cos(w), r * Math.sin(w), 0]; };
/** What one has bitten off an arm of the kraken: a little snail of liquorice, with three embers in it. That is the meal. */
const tip = (): Form => {
  const form = limb(new Form(), (u) => LINE(1 - u), (u) => (0.055 + 0.150 * u) * capped(u, 0.05, 0.05), { rows: 110, round: 18, paint: () => ({ dye: [22, 3, 18], share: 0.05, milk: 0.05 }) });
  for (const t of [0.10, 0.24, 0.38]) { const [x, y] = LINE(t); form.lamp([x, y, 0.13], 0.055 - 0.05 * t, EMBER, 2); }
  return form;
};
export const kind: Kind = { make: tip, tall: 1.55, shows: 0.12, ...GLOWS };
