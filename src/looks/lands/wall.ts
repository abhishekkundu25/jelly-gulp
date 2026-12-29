import { Form, type Dye, type Paint, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { SOLIDS } from "../../seas/solids.ts";
import { glows } from "./lathe.ts";

const ROCK: Paint = { milk: 0.62, sugar: 0.25 }, LEDGE: Paint = { dye: [132, 226, 206], share: 0.30, milk: 0.75, sugar: 0.7 }, DEEP: Paint = { dye: [16, 40, 60], milk: 0.9 }, LAMPS: readonly Dye[] = [[110, 255, 206], [120, 200, 255], [255, 140, 214]];
const some = (n: number): number => { const v = Math.sin(91.7 * n + 1.3) * 43758.5; return v - Math.floor(v); }, square = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
/** A wall of the trench, from the ground up to the waves: blocks of rock with ledges, just those of SOLIDS, and between them two caves that go through it, dim within, with small lights that hang at their mouths. */
export function wall(): Form {
  const form = new Form(), bars = SOLIDS["wall"]!, wide = bars[0]!.to;
  for (const [i, { y, half }] of bars.entries()) {
    const next = bars[i + 1], top = y + half, isLow = i === 0, isHigh = !next, low = isLow ? y - half - 0.04 : y - half, high = isHigh ? top + 0.05 : top;
    // The back of the cave above it: one sees that something is there, and swims before it.
    if (next) { const roof = next.y - next.half; form.skin(8, 16, (u, a): Point => [0.90 * wide * Math.cos(Math.PI * u), 0.5 * (top + roof) + 0.60 * (roof - top) * square(Math.cos(a), 0.6) * Math.sin(Math.PI * u) ** 0.12, -0.06 + 0.02 * Math.sin(a)], () => 0.05, () => DEEP); }
    form.skin(60, 30, (u, a) => {
      const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.10, h = 0.5 * (low + high) + 0.5 * (high - low) * square(c, 0.85), side = Math.cos(a) > 0 ? 1 : -1, ledges = 0.95 + 0.030 * Math.sin(66 * h + 2 * side) + 0.020 * Math.sin(149 * h + side) + 0.02 * Math.exp(-(((h - top) / 0.02) ** 2));
      return [wide * r * ledges * square(Math.cos(a), 0.5), h, 0.05 * r * Math.sin(a)];
    }, () => 0.08, (u) => (!isHigh && u < 0.13 ? LEDGE : ROCK));
    // Lamps on short threads at both mouths: whoever comes by sees that there is a way in.
    if (next) for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const n = 9 * i + 3 * k + side, x = side * wide * (0.96 - 0.17 * k), roof = next.y - next.half, down = 0.012 + 0.030 * some(n + 0.5); form.string((t): Point => [x, roof + 0.004 - (down + 0.004) * t, 0.06], 0.0012, { dye: [90, 140, 160], milk: 0.9 }, 4), glows(form, [x, roof - down, 0.08], [0.0056, 0.0066, 0.002], LAMPS[(i + k + (side > 0 ? 1 : 0)) % 3]!); }
  }
  return form;
}
export const kind: Kind = { make: wall, tall: 1, shows: 0 };
