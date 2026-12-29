import { smooth } from "../../core.ts";
import { capped, Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

/** The same liquorice as the kraken itself (kraken.ts), and the light of its ember. */
export const WINE: Dye = [54, 8, 36], EMBER: Dye = [255, 146, 70], GLOWS = { keeps: 0.55, light: [0.30, 0.045, 0.05] } as const;
/** So much of it one bites off. */
export const BITE = 0.11;
/** Its line: two soft bends, wide ones at its root and closer ones towards its tip. It is never straight, and in the water it goes on bending (`rolls` in swims.glsl). */
const LINE = (t: number): Point => [-1 + 2 * t, 0.063 * Math.sin(1.0 + 7.0 * t ** 1.2) * (0.5 + 0.5 * t) * (1 - 0.7 * smooth(0.75, 1, t)), 0];
/** It gets thinner all the way, from a wide root to a fine tip. */
const thick = (t: number): number => 0.083 * (1 - t) ** 0.80 + 0.0056;
const LAMPS = 21;
/** One arm of the kraken. It comes from beyond the edge of the picture, so nobody ever sees its root. A row of lights runs along it, small and round, and fills towards the tip as it winds up. `whole`: 0 once its tip is bitten off. */
const arm = (whole = 1): Form => {
  const form = new Form(), ends = whole ? 1 : 1 - BITE;
  limb(form, (u) => LINE(ends * u), (u) => thick(ends * u) * capped(u, 0.01, whole ? 0.012 : 0.022), { rows: 200, round: 26, paint: () => ({ dye: WINE, share: 0.05, milk: 0.05 }) });
  for (let i = 0; i < LAMPS; i++) {
    const t = 0.50 + (0.47 * i) / (LAMPS - 1);
    if (t > ends - 0.02) break;
    const [x, y] = LINE(t), r = thick(t);
    form.lamp([x, y + 0.34 * r, 0.80 * r], 0.0037 + 0.15 * r, EMBER, -(0.06 + (0.90 * i) / (LAMPS - 1)));
  }
  return form;
};
export const kind: Kind = { make: () => arm(), limbs: [1, arm], tall: 0.1786, shows: 0, ...GLOWS, rolls: [0.523, 8.2] };
