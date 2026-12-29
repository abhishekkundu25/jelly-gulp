import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const SHELL: Paint = { dye: [70, 78, 128], milk: 0.75, sugar: 0.4 }, BAND: Paint = { dye: [196, 226, 255], milk: 0.92 }, GEMS: readonly Dye[] = [[206, 150, 255], [255, 168, 226], [150, 200, 255], [178, 130, 255]];
/** Where the Great Squid rests: a hollow stone that has opened, rough outside, a white band, and inside crystals of violet and rose that all point to the middle and shine. 1 high and well over four times as wide. */
function geode(): Form {
  const form = new Form(), on = (a: number, r: number, z = -0.2): Point => [2.25 * r * Math.cos(a), 0.10 + 0.98 * r * Math.sin(a), z], from = -0.10, to = Math.PI + 0.10;
  limb(form, (u) => on(from + (to - from) * u, 1), (u) => 0.105 + 0.02 * Math.sin(23 * u) + 0.012 * Math.sin(51 * u), { rows: 60, round: 10, paint: () => SHELL });
  limb(form, (u) => on(from + (to - from) * u, 0.93, -0.12), () => 0.035, { rows: 48, round: 8, paint: () => BAND });
  for (let i = 0; i < 25; i++) {
    const a = from + 0.12 + ((to - from - 0.24) * i) / 24, long = 0.16 + 0.13 * Math.abs(Math.sin(2.7 * i + 1)), wide = 0.10, foot = on(a, 0.92, 0), way = Math.atan2(0.10 - foot[1], -0.42 * foot[0] * 0.5 - foot[0] * 0.3) + 0.25 * Math.sin(5 * i);
    const at = (along: number, off: number, z: number): Point => [foot[0] + along * Math.cos(way) - off * Math.sin(way), foot[1] + along * Math.sin(way) + off * Math.cos(way), z];
    form.facet([at(-0.04, -wide, 0), at(-0.04, 0, 0.1), at(long, 0, 0.1), at(0.72 * long, -wide, 0)], { dye: GEMS[i % 4]! }).facet([at(-0.04, 0, 0.1), at(-0.04, wide, 0), at(0.72 * long, wide, 0), at(long, 0, 0.1)], { dye: GEMS[(i + 1) % 4]! });
  }
  // A floor of fine crystal sugar.
  return form.skin(34, 14, (u, a) => { const x = 1 - 2 * u, ends = Math.sqrt(Math.max(0, 1 - x ** 6)), c = Math.cos(a); return [2.20 * x, 0.0 + 0.10 * x ** 4 + ends * (c > 0 ? 0.09 + 0.015 * Math.sin(19 * x) : 0.14) * c, 0.3 * ends * Math.sin(a)]; }, () => 0.15, () => ({ dye: [206, 196, 255], milk: 0.92, sugar: 1 }));
}
export const kind: Kind = { make: geode, tall: 1, shows: 0 };
