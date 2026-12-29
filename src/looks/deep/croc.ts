import { capped, Form, through, type Dye, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, hill, smooth } from "./blend.ts";

const HIGH = through(0.085, 0.080, 0.085, 0.115, 0.165, 0.200, 0.210, 0.200, 0.165, 0.125, 0.095, 0.070, 0.045, 0.020), DEEP = through(0.115, 0.120, 0.120, 0.150, 0.190, 0.225, 0.235, 0.215, 0.165, 0.115, 0.075, 0.050, 0.030, 0.014);
const LIFT = through(0.00, -0.005, 0.00, 0.02, 0.02, 0.01, 0.00, 0.00, 0.01, 0.03, 0.05, 0.075, 0.10, 0.12);
/** Soft round humps down its back, each like a gumdrop: how far a place is up one of them, 0 to 1. */
const hump = (u: number): number => (0.5 - 0.5 * Math.cos(68 * (u - 0.370))) * smooth(0.36, 0.42, u) * smooth(0.98, 0.80, u);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.05, 0.03), back = Math.max(0, cos) ** 2.4;
  // Two bumps for its nose, two for its eyes, and the humps.
  const nose = 0.045 * hill(u - 0.035, 0.030) * Math.max(0, cos) ** 3, brow = 0.075 * hill(u - 0.255, 0.035) * hill(Math.abs(sin) - 0.55, 0.35) * Math.max(0, cos);
  return [1 - 2 * u, HIGH(u) * front * cos + LIFT(u) + nose + brow + 0.052 * hump(u) * back, DEEP(u) * front * sin];
};
/** The long line of its mouth, which goes up into its cheek and says nothing. */
const line = (side: number) => (t: number): Point => { const u = 0.015 + 0.265 * t, [x, y, z] = skin(u, Math.PI / 2 + 0.24 - 0.72 * smooth(0.66, 1, t)); return [x, y, side * (z + 0.004)]; };
const LIME: Dye = [104, 226, 34], MINT: Dye = [84, 244, 168], CREAM: Dye = [255, 250, 206], BUBBLE: Dye = [226, 255, 206], SMILE: Dye = [24, 104, 44];
const LEG = { long: 0.24, wide: 0.070, thick: 0.75, paint: { dye: between(LIME, MINT, 0.5), share: 0.06, milk: 0.22 } } as const;
/** The great fish of the Soda Springs: a gummy crocodile, clear as a sweet, who has lain in soda for so long that it rises in it too. */
const croc = (): Form => {
  const form = new Form()
    .leaf([0.18, -0.10, -0.16], { ...LEG, way: -1.9, out: -0.05, curl: -0.5 }).leaf([-0.30, -0.09, -0.12], { ...LEG, way: -2.2, out: -0.05, curl: -0.4 })
    .skin(104, 44, skin, DEEP, (u, a) => { const cos = Math.cos(a), belly = smooth(-0.10, -0.70, cos), up = hump(u) * smooth(0.45, 0.95, cos), side = hill(cos - 0.15, 0.45); return { dye: between(between(between(LIME, MINT, 0.7 * side), CREAM, belly), BUBBLE, 0.75 * up), share: 0.05, milk: 0.08 + 0.40 * belly + 0.42 * up }; });
  // Strings of bubbles: the light climbs from each one to the next above it.
  for (const [u, first, many] of [[0.430, 2.15, 4], [0.535, 2.20, 5], [0.640, 2.15, 4]] as const) for (let i = 0; i < many; i++) { const t = i / (many - 1); form.lamp(skin(u + 0.008 * Math.sin(2.4 * i + 9 * u), first - 1.55 * t), 0.0055 + 0.0055 * t, BUBBLE, 0.02 + 0.55 * t + 0.4 * ((u * 7.3) % 1)); }
  return form.leaf([0.24, -0.09, 0.17], { ...LEG, way: -2.0, out: 0.08, curl: -0.6 }).leaf([-0.24, -0.08, 0.13], { ...LEG, way: -2.3, out: 0.07, curl: -0.5 })
    .string(line(1), 0.009, { dye: SMILE, share: 0, milk: 0.2 }, 34, 1)
    .eye([0.490, 0.205, -0.135], 0.048, { lid: 0.40 }).eye([0.490, 0.205, 0.135], 0.048, { lid: 0.40 });
};
export const kind: Kind = { make: croc, tall: 0.42, shows: 0.34, keeps: 0.85, light: [0.24, 0.58, 0.10], heart: [0.02, 0, 0.17] };
