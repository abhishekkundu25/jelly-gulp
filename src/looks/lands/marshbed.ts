import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";

const SOFT: readonly Dye[] = [[238, 246, 255], [190, 196, 255], [226, 236, 255], [170, 222, 250]];
/** Where the whale rests: a long row of great marshmallows, pressed a little flat, as soft as they look. 1 high at both its ends and over six times as long. */
function marshbed(): Form {
  const form = new Form(), square = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
  const mallow = (x: number, y: number, wide: number, high: number, lies: number, dye: Dye, z: number): Form => form.skin(14, 22, (u, a) => { const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.42, px = wide * square(c, 0.55) * (1 - 0.05 * Math.cos(a) ** 2), py = high * r * square(Math.cos(a), 0.75); return [x + px * Math.cos(lies) - py * Math.sin(lies), y + px * Math.sin(lies) + py * Math.cos(lies), z + 0.3 * r * Math.sin(a)]; }, () => 0.2, () => ({ dye, milk: 0.94, sugar: 0.35 }));
  for (const side of [-1, 1]) mallow(side * 2.78, 0.62, 0.36, 0.34, side * 1.25, SOFT[1]!, -0.2), mallow(side * 2.92, 0.20, 0.42, 0.29, side * 0.35, SOFT[2]!, -0.05);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.76; mallow(x, 0.06 + 0.016 * x * x, 0.43, 0.24, 0.035 * x, SOFT[(i + 1) % 4]!, 0.05 * (i & 1)); }
  return form;
}
export const kind: Kind = { make: marshbed, tall: 1, shows: 0 };
