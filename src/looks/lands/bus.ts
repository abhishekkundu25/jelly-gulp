import { Form, type Dye, type Paint } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const JELLY: Paint = { dye: [238, 66, 92], milk: 0.55 }, GLASS: Paint = { dye: [186, 230, 255], milk: 0.35 }, TYRE: Paint = { dye: [70, 52, 92], milk: 0.8 };
/** A bus of two floors out of raspberry jelly, with icing between them, half sunk in the sand. 1 high and well over twice as long. */
export function bus(): Form {
  const form = new Form(), square = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p, LIES = 0.10, at = (x: number, y: number, z: number): readonly [number, number, number] => [x - LIES * y, y + LIES * x, z];
  form.skin(30, 24, (u, a) => { const r = Math.sin(Math.PI * u) ** 0.16; return at(1.12 * square(Math.cos(Math.PI * u), 0.8), 0.52 + 0.45 * r * square(Math.cos(a), 0.45), 0.30 * r * Math.sin(a)); }, () => 0.3, () => JELLY);
  for (const [y, n] of [[0.72, 6], [0.36, 5]] as const) for (let i = 0; i < n; i++) form.ball(at(-0.82 + 0.33 * i, y, 0.29), [0.125, 0.10, 0.03], GLASS, 8, 14);
  for (const x of [-0.66, 0.66]) form.ball(at(x, 0.08, 0.28), [0.17, 0.17, 0.07], TYRE, 10, 18).ball(at(x, 0.08, 0.34), [0.08, 0.08, 0.03], WHITE, 7, 12);
  return form.string((t) => at(-1.05 + 2.10 * t, 0.545 + 0.012 * Math.sin(16 * t), 0.30), 0.030, WHITE, 24).string((t) => at(-1.0 + 2.0 * t, 0.955 - 0.02 * Math.abs(Math.sin(20 * t)), 0.16), 0.035, WHITE, 40).ball(at(1.06, 0.24, 0.24), [0.045, 0.06, 0.03], { dye: [240, 244, 255] as Dye, milk: 1 }, 6, 10);
}
export const kind: Kind = { make: bus, tall: 1, shows: 0 };
