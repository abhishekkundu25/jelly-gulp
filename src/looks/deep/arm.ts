import { capped, Form, mixed, smooth, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const WINE: Dye = [92, 12, 64], ROSE: Dye = [226, 84, 132], CANDY: Dye = [255, 190, 170];
/** So much of it one bites off. */
export const BITE = 0.24;
/** An arm on any line, with round buttons of candy in a row along the side that it rolls to. It goes until `ends` of the whole, and is round there. */
export function armOn(line: (along: number) => Point, thick: (along: number) => number, { from = 0, ends = 1, rows = 150, buttons = 19 }: { readonly from?: number; readonly ends?: number; readonly rows?: number; readonly buttons?: number } = {}): Form {
  const form = new Form(), at = (u: number): number => from + (ends - from) * u, long = Math.hypot(line(ends)[0] - line(from)[0], line(ends)[1] - line(from)[1]) + 0.2;
  limb(form, (u) => line(at(u)), (u) => thick(at(u)) * capped(u, thick(from) / long, thick(ends) / long + 0.012), { rows, round: 28, paint: (_, a) => { const inner = smooth(0.0, 0.8, Math.cos(a)); return { dye: mixed(WINE, ROSE, inner), share: 0.05, milk: 0.08 + 0.36 * inner }; } });
  for (let i = 0; i < buttons; i++) {
    const t = from + 0.10 + 0.044 * i;
    if (t > ends - 0.03) break;
    const [x, y] = line(t), [p, q] = line(t + 0.003), far = Math.hypot(p - x, q - y) || 1, r = thick(t);
    form.ball([x - ((q - y) / far) * 0.86 * r, y + ((p - x) / far) * 0.86 * r, 0.50 * r], [0.115 * r + 0.010, 0.30 * r, 0.34 * r], { dye: CANDY, share: 0.03, milk: 0.70 }, 8, 12);
  }
  return form;
}
/** Its line as it reaches out: one long bow. Its root is behind, its tip ahead. */
const LINE = (t: number): Point => [-1 + 2 * t, 0.075 * Math.sin(2.6 * t) - 0.05, 0];
/** How thick it is there, without its two ends. */
export const thick = (t: number): number => 0.150 * (1 - 0.80 * t ** 1.15);
/** One arm of the kraken: it comes alone, rolls up its tip for a good while before it reaches for you, and its tip is what one bites off (`arms`: 0 then). */
const arm = (whole = 1): Form => armOn(LINE, thick, { ends: whole ? 1 : 1 - BITE });
export const kind: Kind = { make: () => arm(), limbs: [1, arm], tall: 0.36, shows: 0, keeps: 0.62, light: [0.52, 0.06, 0.16], rolls: [0.02, 9.5] };
