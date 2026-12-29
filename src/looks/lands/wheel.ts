import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { CANE } from "./baked.ts";
import { glows } from "./lathe.ts";

const BARS: Paint = { dye: [236, 236, 255], milk: 0.92 }, LAMPS: readonly Dye[] = [[255, 128, 190], [120, 246, 226], [186, 150, 255], [255, 134, 104]], CABINS: readonly Dye[] = [[255, 120, 160], [130, 220, 210], [180, 150, 255], [255, 160, 130]];
/** The great wheel of a fair that has sunk, its lamps still lit, gondolas of gumdrop on its rim. 1 high. */
export function wheel(): Form {
  const form = new Form(), Y = 0.55, R = 0.40, on = (a: number, r: number, z = 0): Point => [r * Math.cos(a), Y + r * Math.sin(a), z];
  for (const side of [-1, 1]) limb(form, (u): Point => [side * 0.28 * (1 - u), -0.05 + (Y + 0.05) * u, -0.1], () => 0.019, { rows: 16, round: 8, paint: (u, a) => ({ dye: CANE[Math.floor(9 * u + a / (2 * Math.PI)) & 1]!, milk: 0.95 }) });
  for (let i = 0; i < 5; i++) { const a = (Math.PI * i) / 5 + 0.16; form.string((t) => on(a, R * (2 * t - 1)), 0.0085, BARS, 5); }
  for (const r of [R, 0.72 * R]) limb(form, (u) => on(2 * Math.PI * u, r), () => (r === R ? 0.013 : 0.008), { rows: 44, round: 6, paint: () => BARS });
  for (let i = 0; i < 10; i++) {
    const a = (2 * Math.PI * i) / 10 + 0.16, [x, y] = on(a, R);
    form.ball([x, y - 0.045, 0.05], [0.036, 0.034, 0.03], { dye: CABINS[i % 4]!, milk: 0.55, sugar: 0.4 }, 7, 12);
    glows(form, on(a + 0.31, R, 0.08), [0.013, 0.013, 0.01], LAMPS[i % 4]!), glows(form, on(a, 0.72 * R, 0.08), [0.010, 0.010, 0.01], LAMPS[(i + 1) % 4]!), glows(form, on(a, 0.40 * R, 0.08), [0.008, 0.008, 0.01], LAMPS[(i + 2) % 4]!);
  }
  return glows(form, on(0, 0, 0.1), [0.036, 0.036, 0.02], [230, 224, 255]);
}
export const kind: Kind = { make: wheel, tall: 1, shows: 0 };
