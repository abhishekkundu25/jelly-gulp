import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { glows } from "./lathe.ts";

const CAKE: Paint = { dye: [240, 106, 34], milk: 0.82, sugar: 0.30 }, CRUST: Paint = { dye: [190, 66, 20], milk: 0.82, sugar: 0.15 }, ICING: Paint = { dye: [255, 255, 255], milk: 1 };
const CANE: readonly Dye[] = [[255, 250, 246], [240, 84, 104]], DROPS: readonly Dye[] = [[120, 224, 190], [255, 128, 168], [176, 140, 255], [255, 156, 84]];
const LIGHTS: readonly Dye[] = [[120, 255, 206], [255, 128, 190], [178, 150, 255], [255, 134, 104]];
/** A room of a gingerbread ship that lies on the ground: boards baked and iced, with gaps between them, posts of candy cane, gumdrops along the rail and round windows. Not `isLit` it is without the many small lights. */
export function wreck(isLit = true): Form {
  const form = new Form(), lies = (x: number): number => 0.03 * Math.sin(2.2 * x);
  /** A board with round edges, a bite out of its broken end, and icing that has run down from its upper edge. */
  const board = (y: number, from: number, to: number, high: number, isIced = true): void => {
    form.skin(20, 14, (u, a) => { const c = Math.cos(a), s = Math.sin(a), square = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.5, x = from + (to - from) * u, ends = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(2 * u - 1) - 0.94) ** 2 / 0.0036)), bite = 1 - 0.35 * Math.exp(-(((u - 0.90) / 0.03) ** 2)); return [x, y + lies(x) + high * square(c) * ends * bite, 0.035 * square(s)]; }, () => 0.05, (u) => (Math.sin(47 * u) > 0.93 ? CRUST : CAKE));
    if (isIced) limb(form, (u) => { const x = from + (to - from) * (0.03 + 0.94 * u); return [x, y + lies(x) + 0.78 * high - 0.55 * high * Math.abs(Math.sin(9 * x)) ** 2.2, 0.035]; }, () => 0.0125, { rows: Math.round(34 * (to - from)), round: 6, paint: () => ICING });
  };
  board(0.13, -1.05, 1.0, 0.056, false), board(0.265, -1.0, 0.55, 0.056), board(0.40, -0.98, 0.95, 0.060), board(0.74, 0.10, 0.96, 0.052, false), board(0.87, -0.72, 0.94, 0.056);
  for (const [x, lean, high] of [[-0.92, 0.10, 1.0], [-0.20, 0.02, 0.94], [0.52, -0.08, 0.98], [1.0, -0.20, 0.80]] as const) {
    limb(form, (u): Point => [x + lean * u * u, -0.10 + (high + 0.10) * u, 0.05], (u) => 0.042 * (u < 0.98 ? 1 : 0.7), { rows: 36, round: 9, paint: (u, a) => ({ dye: CANE[Math.floor(9 * u * (high + 0.1) + a / (2 * Math.PI)) & 1]!, milk: 0.95 }) });
    form.ball([x + lean, high + 0.02, 0.05], [0.058, 0.050, 0.05], { dye: DROPS[Math.abs(Math.round(7 * x)) % 4]!, milk: 0.45, sugar: 0.8 }, 8, 12);
  }
  // Gumdrops along the rail.
  for (let i = 0; i < 7; i++) { const x = -0.60 + 0.235 * i; form.ball([x, 0.945 + lies(x), 0.02], [0.040, 0.044, 0.036], { dye: DROPS[i % 4]!, milk: 0.45, sugar: 0.9 }, 8, 12), isLit && glows(form, [x, 0.940 + lies(x), 0.06], [0.020, 0.022, 0.01], DROPS[i % 4]!); }
  // Small lights in all colours on strings from post to post.
  if (isLit) for (const [n, [x, y, toX, toY]] of ([[-0.82, 1.0, -0.18, 0.95], [-0.18, 0.95, 0.44, 0.99], [0.44, 0.99, 0.80, 0.82]] as const).entries()) {
    const at = (t: number): Point => [x + (toX - x) * t, y + (toY - y) * t + 0.10 + 0.10 * (1 - Math.sin(Math.PI * t)) - 0.08, 0.09], many = n < 2 ? 6 : 4;
    form.string(at, 0.0065, { dye: [58, 70, 96], milk: 1 }, 16);
    for (let i = 1; i <= many; i++) { const [a, b] = at(i / (many + 1)); glows(form, [a, b - 0.026, 0.11], [0.019, 0.025, 0.01], LIGHTS[(i + 2 * n) % 4]!); }
  }
  // Windows: a ring of icing, a cross of it, and warm light as of a hearth. Never golden, that is for food alone.
  for (const x of [-0.56, 0.16, 0.76]) {
    form.ball([x, 0.40 + lies(x), 0.06], [0.088, 0.088, 0.02], ICING, 8, 20).lamp([x, 0.40 + lies(x), 0.07], 0.066, isLit ? [255, 128, 52] : [214, 92, 46]);
    for (const way of [0, Math.PI / 2]) form.string((t): Point => [x + 0.06 * (2 * t - 1) * Math.cos(way), 0.40 + lies(x) + 0.06 * (2 * t - 1) * Math.sin(way), 0.13], 0.010, ICING, 6);
  }
  return form;
}
export const kind: Kind = { make: () => wreck(), tall: 1, shows: 0 };
