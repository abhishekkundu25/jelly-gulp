import { capped, Form, hill, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.060, 0.125, 0.190, 0.245, 0.285, 0.305, 0.305, 0.285, 0.245, 0.190, 0.130, 0.080, 0.050, 0.035), DEEP = through(0.060, 0.100, 0.130, 0.148, 0.156, 0.156, 0.150, 0.136, 0.115, 0.088, 0.062, 0.042, 0.030, 0.022);
/** A leaf: broad in its middle, flat to its sides, and slim at both ends. Its back is a little bowed, as a blade of kelp is. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.11, 0.02); return [1 - 1.66 * u, HIGH(u) * front * cos + 0.07 * Math.sin(Math.PI * u), DEEP(u) * front * Math.sin(a)]; };
const LEAF: Dye = [64, 164, 40], LIGHT: Dye = [206, 236, 96], DARK: Dye = [6, 16, 34], GLOW: Dye = [226, 255, 190], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
/** The veins of a leaf: one along its middle, and others that leave it backwards. */
const vein = (u: number, a: number): number => { const up = Math.cos(a), side = Math.abs(up), at = 9.5 * (u - 0.32 * side); return Math.max(hill(up, 0.10), 0.75 * smooth(0.22, 0.05, Math.abs(at - Math.round(at))) * smooth(1.0, 0.75, side)) * smooth(0.10, 0.22, u) * smooth(0.97, 0.88, u); };
/** Its cloak is leaf at the hem and dark towards the body, with two rows of round lights that nobody sees until it opens. */
const inside = (many: number) => (along: number, out: number): Paint => {
  let lit = 0;
  for (const [row, size] of [[0.48, 0.115], [0.76, 0.085]] as const) { const k = along * many + (row > 0.6 ? 0.5 : 0); lit = Math.max(lit, smooth(1.2, 0.55, Math.hypot((k - Math.round(k)) * 0.34, out - row) / size)); }
  return { dye: between(between(DARK, LEAF, smooth(0.86, 0.98, out)), GLOW, lit), share: 0.06 };
};
/** One half of the cloak, above (0) or below it: its foot follows the leaf itself, so that folded it is no more than the edge of that. */
const half = (side: 0 | 1) => (along: number, out: number): Point => {
  const [x, y] = skin(0.16 + 0.50 * along, side * Math.PI), k = 2 * along - 1, way = side ? -1.20 - 1.25 * along : 1.20 + 1.25 * along;
  const reach = 0.72 * Math.max(1e-3, 1 - Math.abs(k) ** 3) ** 0.5 * (0.82 + 0.18 * Math.abs(Math.cos(Math.PI * 5 * along)) ** 0.7);
  return [x + Math.cos(way) * reach * out, 0.94 * y + Math.sin(way) * reach * out, 0.03 * out * Math.sin(4.2 * k + 2.6 * out)];
};
/** The first hunter of the Kelp Forest: one leaf more between the stems, until it opens its cloak. It is modelled with an open one. */
const cloak = (): Form => new Form()
  .petal([-0.640, 0.02, 0], { way: Math.PI + 0.06, long: 0.40, spread: 0.60, foot: 0.030, full: 2.0, rays: 3, wave: 0.03, hangs: 0, paint: { dye: LEAF, share: 0.10 }, rows: 20, steps: 8 })
  .veil(half(0), { rays: 10, full: 3, paint: inside(5), rows: 96, steps: 24 })
  .veil(half(1), { rays: 10, full: 3, paint: inside(5), rows: 96, steps: 24 })
  .skin(120, 60, skin, DEEP, (u, a) => { const lit = vein(u, a), belly = smooth(-0.55, -1, Math.cos(a)); return { dye: between(LEAF, LIGHT, Math.max(lit, 0.5 * belly)), share: 0.10, milk: 0.10 + 0.34 * lit + 0.16 * belly }; })
  .petal([0.34, -0.02, 0.140], { way: -2.75, long: 0.40, spread: 1.3, foot: 0.03, out: 0.14, full: 2.8, rays: 5, tongues: 3, hangs: 2, isLeaf: true, paint: { dye: LEAF, share: 0.10 }, rows: 34, steps: 12 })
  .mouth(skin, { fits: true, cap: 0.11, wide: 0.60, low: 0.36, up: -0.04, along: 0.06, thin: 0.015, thick: 0.014, rises: 0.15, dye: [214, 255, 190] })
  .eye([0.800, 0.085, -0.172], 0.044, { lid: 0.38 }).eye([0.800, 0.085, 0.172], 0.044, { lid: 0.38 });
export const kind: Kind = { make: cloak, tall: 0.84, shows: 0.26, fans: 0.82, keeps: 0.70, light: [0.035, 0.12, 0.035], heart: [0.30, 0.05, 0.18] };
