import { Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { glows } from "./lathe.ts";

const LAMPS: readonly Dye[] = [[120, 255, 236], [178, 156, 255]];
/** One mushroom of clear jelly: a round cap, light along its hem and in its middle, on a stem that bows. */
export function cap(form: Form, x: number, high: number, wide: number, lean: number, z = 0, lamp = LAMPS[0]!): Form {
  const top: Point = [x + lean, high - 0.55 * wide, z];
  limb(form, (u): Point => [x + lean * u ** 1.6, -0.04 + (top[1] + 0.04) * u, z - 0.02], (u) => 0.16 * wide * (1.15 - 0.5 * u), { rows: 12, round: 9, paint: () => ({ milk: 0.35 }) });
  form.skin(14, 28, (u, a) => { const r = wide * Math.sin(0.5 * Math.PI * Math.min(1, 1.12 * u)) * (u > 0.89 ? 1 - 2.6 * (u - 0.89) : 1); return [top[0] + r * Math.sin(a), top[1] + 0.62 * wide * Math.cos(0.5 * Math.PI * Math.min(1, 1.10 * u)) - 0.10 * r * Math.cos(a), z + 0.4 * r * Math.cos(a)]; }, () => 0.3 * wide, () => ({ milk: 0.20 }));
  for (let i = 0; i < 7; i++) { const k = (i - 3) / 3.3; glows(form, [top[0] + 0.94 * wide * Math.sin(1.35 * k), top[1] - 0.16 * wide * Math.cos(1.35 * k), z + 0.45], [0.062 * wide, 0.075 * wide, 0.02], lamp); }
  return form;
}
/** Three mushrooms that shine in the dark, one tall and two small. */
function glowcap(): Form {
  const form = new Form();
  cap(form, 0.22, 0.58, 0.20, 0.14, -0.1, LAMPS[1]), cap(form, -0.24, 0.42, 0.15, -0.10, 0, LAMPS[1]);
  return cap(form, 0, 1, 0.34, -0.06, 0.1);
}
export const kind: Kind = { make: glowcap, tall: 1, shows: 0 };
