import { LAMP, type Dye, type Form, type Paint, type Surface } from "../form.ts";

export const WHITE: Paint = { dye: [255, 255, 255], milk: 1 };
/** Whatever is turned: `at` tells for each step from above to below how far out it is and how high, `lies` turns it over, in the picture, round its foot. */
export function turned(form: Form, at: (u: number) => readonly [out: number, high: number], { x = 0, z = 0, lies = 0, flat = 1, rows = 18, round = 22, paint }: { readonly x?: number; readonly z?: number; readonly lies?: number; readonly flat?: number; readonly rows?: number; readonly round?: number; readonly paint: (u: number, a: number) => Paint }): Form {
  const c = Math.cos(lies), s = Math.sin(lies), skin: Surface = (u, a) => { const [r, y] = at(u), px = r * Math.cos(a), py = y + 0.10 * r * Math.sin(a); return [x + c * px - s * py, s * px + c * py, z + flat * r * Math.sin(a)]; };
  return form.skin(rows, round, skin, () => 0.08, paint);
}
/** Icing that hangs down from a rim in drops, from `from` to `to`. */
export const drips = (form: Form, from: number, to: number, y: (x: number) => number, z: number, size: number, dye: Dye = [255, 255, 255]): Form => form.string((t) => { const x = from + (to - from) * t; return [x, y(x) - 1.6 * size * Math.abs(Math.sin((9 * x) / Math.max(0.5, to - from) * 2.2)) ** 2, z]; }, size, { dye, milk: 1 }, 48);
/** Something that shines by itself, near and far away: a flat round light. */
export function glows(form: Form, [x, y, z]: readonly [number, number, number], [wide, high, deep]: readonly [number, number, number], dye: Dye): Form {
  const from = form.place.length;
  form.ball([x, y, z], [wide, high, deep], { dye }, 7, 20);
  for (let i = from; i < form.place.length; i += 4) form.place[i + 1] = LAMP;
  return form;
}
