import { Form, smooth, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { glows, turned, WHITE } from "./lathe.ts";

const some = (n: number): number => { const v = Math.sin(91.7 * n + 1.3) * 43758.5; return v - Math.floor(v); };
/** The tower alone, its foot at 0 and 1 high, in red and white, with a cool light. */
export function tower(form: Form, x = 0, y = 0, size = 1): Form {
  const own = { x, rows: 24, round: 16 };
  turned(form, (u) => [size * (0.115 + 0.055 * u) * Math.min(1, (9 * u) ** 0.5 + 0.4), y + size * 0.76 * (1 - u)], { ...own, paint: (u) => ({ dye: (Math.floor(5 * u) & 1 ? [240, 92, 104] : [255, 250, 246]) as Dye, milk: 0.92 }) });
  turned(form, (u) => [size * 0.165 * Math.sin(Math.PI * u) ** 0.4, y + size * (0.79 - 0.05 * u)], { ...own, rows: 8, paint: () => WHITE });
  glows(form, [x, y + size * 0.86, 0.1], [size * 0.072, size * 0.075, 0.03], [226, 238, 255]);
  return turned(form, (u) => [size * 0.115 * u ** 0.7, y + size * (1.04 - 0.11 * u)], { ...own, rows: 8, paint: () => ({ dye: [240, 92, 104], milk: 0.9 }) });
}
const CREST: Dye = [232, 242, 255];
/** The steps of the rock: how deep below the waves each row of columns begins, in heights of the tower, and how many stand in it. */
const ROWS = [[-0.10, 1], [0.45, 2], [1.25, 3], [2.35, 3], [3.75, 4], [5.5, 4], [7.7, 5], [10.4, 5], [13.8, 5], [18, 5], [23, 5]] as const, DEEP = 28;
/** How far the rock goes out at a depth. */
const outAt = (down: number): number => 0.34 + 0.265 * Math.max(0, down) ** 0.80;
/** Weeds that have found a hold: three soft leaves. */
function weeds(form: Form, x: number, y: number, size: number, dye: Dye): void { for (const [way, long] of [[-0.42, 0.72], [0.05, 1], [0.46, 0.66]] as const) form.petal([x + 0.06 * size * way, y - 0.03, 0.3], { way: Math.PI / 2 - way, long: size * long, spread: 0.34, foot: 0.03 * size, rays: 3, rows: 8, steps: 6, curl: -0.3 * way, paint: { dye, milk: 0.2 } }); }
/** A small scallop that leans at the rock. */
function shell(form: Form, x: number, y: number, size: number, dye: Dye): void { form.skin(8, 28, (u, a) => { const r = Math.sin(Math.PI * u), way = a - Math.PI, far = size * r * (1 + 0.05 * Math.cos(7 * way)); return [x + far * Math.sin(way), y + (Math.cos(way) < 0 ? 0.2 : 0.9) * far * Math.cos(way), 0.3 + 0.03 * Math.cos(Math.PI * u)]; }, () => 0.05, (_, a) => ({ dye: Math.cos(7 * (a - Math.PI)) > 0 ? dye : [255, 248, 246], milk: 0.9 })); }
/**
 * A lighthouse on the tip of a rock in the sea, no higher than you are now: the tower above the waves, 1 high. Under it the rock goes down in steps of basalt, six-sided columns of all heights
 * with flat light tops, on which weeds and shells have found a hold; the deeper the more water lies before it.
 */
function lighthouse(): Form {
  const form = new Form(), grown: (() => void)[] = [];
  for (const [r, [down, many]] of ROWS.entries()) {
    const next = ROWS[r + 1]?.[0] ?? DEEP, wide = outAt(down + 0.3), step = next - down, half = wide / many;
    // From both sides to the middle, so that those in the middle stand before the others.
    for (const i of [...Array(many).keys()].sort((a, b) => Math.abs(b - 0.5 * (many - 1)) - Math.abs(a - 0.5 * (many - 1)))) {
      const own = 7 * r + i, off = many > 1 ? (2 * i) / (many - 1) - 1 : 0, size = half * (1.06 + 0.16 * some(own)), x = off * (wide - half) + 0.10 * half * (some(own + 0.3) - 0.5), top = down + step * (0.10 + 0.34 * off * off + 0.22 * some(own + 0.6)) * (r ? 1 : 0), high = next - top + (0.34 + 0.34 * off * off) * ((ROWS[r + 2]?.[0] ?? DEEP) - next) + (r ? 0.12 : 0.5), y = 0.12 - top, turn = some(own + 0.9), LID = 0.30;
      form.skin(14, 18, (u, a) => {
        // Six sides with worn edges, seen a little from above.
        const edge = 1 / Math.cos(((a + turn) % (Math.PI / 3)) - Math.PI / 6), out = size * (u < LID ? u / LID : 1 + 0.05 * (u - LID)) * (0.55 * edge + 0.42) * Number(u < 0.999), fall = u < LID ? 0.02 * size * (u / LID) ** 6 : 0.02 * size + high * ((u - LID) / (1 - LID)) ** 1.5;
        return [x + out * Math.cos(a), y - 0.24 * out * Math.sin(a) - fall, 0.1 + 0.8 * out * Math.sin(a)];
      }, (u) => 2 + 0.55 * Math.min(1, (top + Math.max(0, (u - LID) / (1 - LID)) ** 1.5 * high) / 16), (u) => (u < LID + 0.02 ? { dye: CREST, share: 0.40, milk: 0.92, sugar: 0.5 } : { dye: CREST, share: 0.74 + 0.26 * smooth(LID, 0.75, u), milk: 0.85, sugar: 0.08 }));
      const holds = some(own + 0.45), side = x - 0.25 * size, at = y - 0.05 * size;
      if (r > 0 && r < 9 && holds > 0.62) grown.push(() => { weeds(form, side, at, 0.24 + 0.62 * size, holds > 0.82 ? [206, 160, 244] : [140, 186, 255]), weeds(form, side + 0.55 * size, at - 0.04 * size, 0.14 + 0.38 * size, [126, 214, 226]); });
      else if (r > 1 && r < 9 && holds < 0.16) grown.push(() => shell(form, x + 0.2 * size, at + 0.02 * size, 0.06 + 0.17 * size, [255, 190, 204]));
    }
    // What grows on one row stands behind the next one.
    for (const grows of grown.splice(0)) grows();
  }
  // Nobody ever sees it from behind, and there it would cost as much as in front.
  const seen: number[] = [], { index, normal } = form;
  for (let i = 0; i < index.length; i += 3) if ([0, 1, 2].some((k) => normal[3 * index[i + k]! + 2]! > 0)) seen.push(index[i]!, index[i + 1]!, index[i + 2]!);
  index.length = 0;
  for (const i of seen) index.push(i);
  form.body = [0, 0];
  return tower(form, 0, 0.08);
}
export const kind: Kind = { make: lighthouse, tall: 1, shows: 0 };
