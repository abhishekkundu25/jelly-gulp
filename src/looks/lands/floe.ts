import { Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const ICE: readonly Dye[] = [[160, 224, 250], [140, 212, 246], [180, 226, 255], [150, 222, 240]], WIDE = 2.45, ABOVE = 0.20, BELOW = -0.80, BEVEL = BELOW + 0.15;
/** The colours that light breaks into along its lower edge, faint as in a glass. */
const BOW: readonly Dye[] = [[255, 170, 196], [255, 206, 178], [206, 250, 196], [170, 244, 240], [184, 204, 255], [222, 184, 255]];
const upper = (t: number): Point => [WIDE * (2 * t - 1), ABOVE, 0], lower = (t: number): number => (WIDE - 0.16) * (2 * t - 1);
const snow = (form: Form, from: number, to: number, lies: (x: number) => number = () => 0): Form => form.string((t) => { const x = from + (to - from) * t; return [x, ABOVE + 0.02 + lies(x) + 0.035 * Math.sin(9.4 * x), 0.1]; }, 0.085, { ...WHITE, sugar: 0.9 }, Math.round(9 * (to - from)) + 6);
/** What has been frozen in it for ever: a leaf, a star and a coin of chocolate in silver paper, pale as everything in there. */
function frozen(form: Form): void {
  const leaf = { dye: [132, 214, 160] as Dye, milk: 0.55 }, star = { dye: [255, 158, 186] as Dye, milk: 0.65, sugar: 0.5 }, coin = { dye: [206, 196, 236] as Dye, milk: 0.85 };
  form.skin(14, 10, (u, a) => { const x = 0.24 * (1 - 2 * u), y = 0.10 * Math.sin(Math.PI * u) ** 0.8 * Math.cos(a); return [-1.55 + 0.86 * x - 0.5 * y, -0.28 + 0.5 * x + 0.86 * y, 0.16 + 0.02 * Math.sin(a)]; }, () => 0.04, () => leaf).string((t) => [-1.78 + 0.43 * t, -0.41 + 0.25 * t, 0.2], 0.010, WHITE, 6);
  form.skin(12, 40, (u, a) => { const r = 0.17 * Math.sin(Math.PI * u) * (0.72 + 0.28 * Math.cos(5 * a)); return [0.12 + r * Math.sin(a + 0.3), -0.36 + r * Math.cos(a + 0.3), 0.16 + 0.03 * Math.cos(Math.PI * u)]; }, () => 0.05, () => star);
  form.ball([1.58, -0.22, 0.16], [0.135, 0.150, 0.02], coin, 10, 22).ball([1.58, -0.22, 0.19], [0.092, 0.104, 0.012], { dye: [236, 230, 252], milk: 0.9 }, 8, 18);
}
/** A floe of clear ice: it hangs in the water with a fifth of it above, its lower side is smooth, and snow of sugar lies on it. It is 1 thick and nearly five times as long. */
function floe(): Form {
  const form = new Form(), CUTS = [0, 0.17, 0.31, 0.52, 0.66, 0.85, 1], SLANTS = [0, 0.03, -0.04, 0.02, 0.045, -0.03, 0], at = (k: number): number => lower(CUTS[k]! + SLANTS[k]!);
  // Clear facets, each turned a little otherwise, and a bevel along its lower edge that light breaks in.
  for (let i = 0; i < 6; i++) form.facet([upper(CUTS[i]!), upper(CUTS[i + 1]!), [at(i + 1), BEVEL, 0.10 + 0.04 * (i % 2)], [at(i), BEVEL, 0.14 - 0.04 * (i % 2)]], { dye: ICE[i % 4]! });
  for (let i = 0; i < 12; i++) { const a = lower(i / 12), b = lower((i + 1) / 12); form.facet([[a, BEVEL + 0.01, 0.1], [b, BEVEL + 0.01, 0.1], [b * 0.985, BELOW, -0.05], [a * 0.985, BELOW, -0.05]], { dye: BOW[i % 6]! }); }
  frozen(form);
  return snow(form, -WIDE * 1.01, WIDE * 1.01);
}
/** The same one that has had enough: three pieces with gaps between them, each hanging a little askew, white and blind where the blow has gone through. */
export function cracked(): Form {
  const form = new Form(), DEEP = { dye: [34, 84, 142] as Dye, milk: 0.9 }, JAGS = [0, 0.07, -0.05, 0.06, -0.03], EDGES = [[-2.45, -2.29], [-0.86, -0.72], [0.70, 0.56], [2.45, 2.29]] as const;
  for (let i = 0; i < 3; i++) {
    const tilt = [0.030, -0.022, -0.034][i]!, middle = 0.5 * (EDGES[i]![0] + EDGES[i + 1]![0]), down = [0, 0.035, 0.01][i]!, lies = (x: number, y: number, z = 0.1): Point => [x - 0.02 * (y + 0.3) * tilt, y + tilt * (x - middle) - down, z];
    /** One side of a piece, from above to below: jagged where it has broken. */
    const side = (k: number, off: number): Point[] => JAGS.map((jag, n) => { const u = n / 4, isEnd = k === 0 || k === 3; return lies(EDGES[k]![0] + (EDGES[k]![1] - EDGES[k]![0]) * u + (isEnd ? 0 : off + jag), ABOVE + (BELOW - ABOVE) * u); });
    const left = side(i, 0.075), right = side(i + 1, -0.075);
    for (let n = 0; n < 4; n++) form.facet([left[n]!, right[n]!, right[n + 1]!, left[n + 1]!], { dye: [[240, 250, 255], [224, 242, 252], [246, 252, 255]][(n + i) % 3] as unknown as Dye });
    // Deep blue where it gapes, and from there cracks that run far into the piece.
    for (const [edge, is, way] of [[left, i > 0, 1], [right, i < 2, -1]] as const) if (is) {
      form.string((t) => { const n = Math.min(3, Math.floor(4 * t)), u = 4 * t - n, a = edge[n]!, b = edge[n + 1]!; return [a[0] + (b[0] - a[0]) * u - 0.02 * way, a[1] + (b[1] - a[1]) * u, 0.17]; }, 0.030, DEEP, 24);
      for (const [n, long, up] of [[1, 0.95, 0.16], [2, 0.70, -0.10], [3, 1.00, 0.10], [2, 0.42, 0.24]] as const) form.string((t) => { const [x, y] = edge[n]!; return [x + way * long * t, y + up * t + 0.05 * Math.sin(13 * t + n) * t, 0.2]; }, 0.032, WHITE, 14), form.string((t) => { const [x, y] = edge[n]!; return [x + way * long * (0.42 + 0.30 * t), y + up * 0.42 - 0.20 * Math.sign(up) * t + 0.03, 0.2]; }, 0.020, WHITE, 6);
    }
    snow(form, left[0]![0] - 0.02, right[0]![0] + 0.02, (x) => tilt * (x - middle) - down);
  }
  return form;
}
export const kind: Kind = { make: floe, tall: 1, shows: 0 };
