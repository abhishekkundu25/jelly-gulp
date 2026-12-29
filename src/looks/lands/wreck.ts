import { Form, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const CAKE: Paint = { dye: [178, 88, 34], milk: 0.75, sugar: 0.15 }, ICING: Paint = { dye: [255, 255, 255], milk: 1 };
/** A room of a gingerbread ship that lies on the ground: beams, planks with gaps between them, and round windows with light in them. */
function wreck(): Form {
  const form = new Form();
  const plank = (y: number, from: number, to: number, high: number): Form => form.skin(12, 16, (u, a) => { const c = Math.cos(a), s = Math.sin(a), square = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.35; return [from + (to - from) * u, y + 0.03 * Math.sin(2.2 * (from + (to - from) * u)) + high * square(c), 0.03 * square(s)]; }, () => 0.05, () => CAKE);
  plank(0.13, -1.05, 1.0, 0.052), plank(0.26, -1.0, 0.55, 0.052), plank(0.39, -0.98, 0.95, 0.052), plank(0.86, -0.70, 0.92, 0.05), plank(0.73, 0.10, 0.96, 0.05);
  for (const [x, lean, high] of [[-0.92, 0.10, 1.0], [-0.20, 0.02, 0.94], [0.52, -0.08, 0.98], [1.0, -0.20, 0.80]] as const) limb(form, (u): Point => [x + lean * u * u, -0.10 + (high + 0.10) * u, 0.05], () => 0.055, { rows: 10, round: 10, paint: () => CAKE });
  for (const x of [-0.56, 0.16, 0.76]) form.ball([x, 0.39, 0.05], [0.085, 0.085, 0.03], ICING, 8, 18).lamp([x, 0.39, 0.06], 0.040, [214, 96, 34]);
  return form;
}
export const kind: Kind = { make: wreck, tall: 1, shows: 0 };
