import { capped, Form, hill, smooth, through, type Dye, type Point, type Surface } from "../form.ts";

const HIGH = through(0.120, 0.152, 0.178, 0.198, 0.208, 0.206, 0.190, 0.158, 0.120, 0.085, 0.058, 0.042, 0.032), DEEP = through(0.150, 0.178, 0.196, 0.206, 0.208, 0.200, 0.180, 0.146, 0.108, 0.074, 0.050, 0.036, 0.028), CREAM: Dye = [246, 250, 255];
/** Its long back is a calm bow, and its tail swings up at the end. */
const lift = (u: number): number => 0.035 * Math.sin(3.0 * u) - 0.030 + 0.15 * smooth(0.64, 1.05, u);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.085, 0.02), throat = smooth(0.60, 0.34, u) * smooth(0.01, 0.10, u), flutes = 1 + 0.034 * Math.cos(20 * a) * smooth(0.05, -0.30, cos) * throat;
  // Flat above from its lips to the little hill where it breathes, and full below.
  return [1 - 1.76 * u, HIGH(u) * front * cos * flutes * (cos > 0 ? 1 - 0.34 * smooth(0.27, 0.02, u) : 1 + 0.26 * throat) + lift(u) + 0.022 * hill(u - 0.225, 0.030) * Math.max(0, cos) ** 4, DEEP(u) * front * sin * flutes];
};
/** The long line of its mouth: low along its jaw, and up in a bow before its eye. */
const line = (side: number) => (t: number): Point => { const u = 0.004 + 0.215 * t, [x, y, z] = skin(u, 1.50 + 0.10 * Math.sin(Math.PI * t) + 0.42 * smooth(0.60, 1, t)); return [x, y, side * (z + 0.003)]; };
const LEAF = { paint: { milk: 0.25 } } as const, CREAMY = { dye: CREAM, share: 0.12 } as const;
/** A blue whale: long and noble, of blueberry jelly with a belly of cream, fluted by its mould. */
export const blue = (): Form => new Form()
  .leaf([-0.74, 0.105, -0.02], { ...LEAF, way: 2.05, long: 0.30, wide: 0.056, out: -0.12, curl: 0.75, hangs: 0 })
  .leaf([0.40, -0.12, -0.15], { ...LEAF, way: -2.25, long: 0.36, wide: 0.046, out: -0.12, curl: -0.45 })
  .leaf([-0.27, 0.100, 0], { ...LEAF, way: 2.30, long: 0.10, wide: 0.032, curl: 0.6, hangs: 1 })
  .string(line(-1), 0.006, { dye: [235, 246, 255] }, 30)
  .skin(76, 64, skin, DEEP, (u, a) => { const cream = smooth(0.0, -0.45, Math.cos(a)) * smooth(0.85, 0.55, u); return { ...(cream > 0 && { ...CREAMY, share: 1 - 0.85 * cream }), milk: 0.72 * cream }; })
  .leaf([-0.74, 0.105, 0.02], { ...LEAF, way: 3.15, long: 0.34, wide: 0.060, out: 0.14, curl: -0.70, hangs: 0 })
  .leaf([0.42, -0.115, 0.18], { ...LEAF, way: -2.35, long: 0.46, wide: 0.056, out: 0.14, curl: -0.50 })
  .string(line(1), 0.006, { dye: [235, 246, 255] }, 30)
  .eye([0.590, 0.005, 0.190], 0.015);
