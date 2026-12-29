import { Form, type Dye, type Paint, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { SOLIDS } from "../../seas/solids.ts";
import { glows } from "./lathe.ts";

const ROCK: Paint = { milk: 0.55, sugar: 0.25 }, LEDGE: Paint = { dye: [120, 214, 196], share: 0.35, milk: 0.75, sugar: 0.6 }, DEEP: Paint = { dye: [10, 26, 40], milk: 0.9 }, LAMPS: readonly Dye[] = [[110, 255, 206], [120, 200, 255], [255, 140, 214]];
const some = (n: number): number => { const v = Math.sin(91.7 * n + 1.3) * 43758.5; return v - Math.floor(v); };
/** A wall of the trench that goes up beyond the picture: blocks of rock one on the other, just those of SOLIDS, and between them caves that are open to both sides, dark, with small lights at their mouths. */
function crag(): Form {
  const form = new Form(), bars = SOLIDS["crag"]!, wide = bars[0]!.to, square = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
  for (const [i, { y, half }] of bars.entries()) {
    const next = bars[i + 1], top = y + half;
    if (next) {
      const roof = next.y - next.half;
      form.skin(6, 12, (u, a): Point => [0.80 * wide * Math.cos(Math.PI * u), 0.5 * (top + roof) + 0.62 * (roof - top) * square(Math.cos(a), 0.6) * Math.sin(Math.PI * u) ** 0.2, -0.05 + 0.02 * Math.sin(a)], () => 0.05, () => DEEP);
    }
    form.skin(26, 26, (u, a) => {
      const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.14, h = y + half * square(c, 0.8), side = Math.cos(a) > 0 ? 1 : -1, steps = 0.90 + 0.10 * Math.sin(150 * h + 2 * side) * Math.sin(61 * h + i) + 0.06 * Math.exp(-(((h - top) / 0.012) ** 2));
      return [wide * r * steps * square(Math.cos(a), 0.6), h + 0.004 * Math.sin(9 * a) * r, 0.05 * r * Math.sin(a)];
    }, () => 0.08, (u) => (u < 0.10 ? LEDGE : ROCK));
    if (next) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { const n = 9 * i + 3 * k + side, x = side * wide * (0.98 - 0.22 * k * some(n)), up = (next.y - next.half) - 0.004 - 0.016 * some(n + 0.5); form.string((t): Point => [x, up + 0.020 * (1 - t), 0.06], 0.0008, ROCK, 4), glows(form, [x, up, 0.08], [0.0026, 0.0032, 0.002], LAMPS[(i + k + (side > 0 ? 1 : 0)) % 3]!); }
  }
  return form;
}
export const kind: Kind = { make: crag, tall: 1, shows: 0 };
