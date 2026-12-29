import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { DROPS, post } from "./baked.ts";
import { WHITE } from "./lathe.ts";

const WAFER: Dye = [255, 214, 150], LINES: Dye = [206, 128, 62];
/** Where the Manta rests: a great sail of wafer that hangs like a hammock between two broken masts of candy cane. 1 high at its masts, and nearly three times as wide. */
function sailbed(): Form {
  const form = new Form(), sags = (x: number): number => 0.18 + 0.46 * Math.abs(x / 1.3) ** 2.2;
  post(form, -1.34, -0.08, 0.95, 0.058, -0.05, 7), post(form, 1.36, -0.08, 0.86, 0.058, -0.05, 7);
  // Two sides of cloth that is a little thick, with its lines baked in.
  form.skin(40, 18, (u, a) => { const x = 1.31 * (1 - 2 * u), c = Math.cos(a), s = Math.sin(a); return [x, sags(x) - 0.10 * (c < 0 ? 1 : 0.2) * Math.abs(c) ** 0.6 * (1 - Math.abs(x / 1.31) ** 8) * -Math.sign(c) * -1, 0.4 * s]; }, () => 0.08, (u, a) => ({ dye: Math.cos(2 * Math.PI * 9 * u) > 0.86 || Math.abs(Math.cos(a) + 0.45) < 0.12 ? LINES : WAFER, milk: 0.9 }));
  form.string((t) => { const x = 1.31 * (1 - 2 * t); return [x, sags(x) + 0.015, 0.3]; }, 0.020, WHITE, 40);
  for (const [x, y] of [[-1.34, 0.98], [1.36, 0.89]] as const) form.ball([x, y, 0], [0.085, 0.075, 0.07], { dye: DROPS[x > 0 ? 0 : 1]!, milk: 0.45, sugar: 0.8 }, 9, 14);
  return form.string((t) => [1.36 - 0.02 * t, 0.86 - 0.30 * t, 0.1], 0.02, WHITE, 5);
}
export const kind: Kind = { make: sailbed, tall: 1, shows: 0 };
