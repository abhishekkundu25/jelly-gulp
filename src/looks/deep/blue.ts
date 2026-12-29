import { capped, Form, hill, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.120, 0.152, 0.178, 0.198, 0.208, 0.206, 0.190, 0.158, 0.120, 0.085, 0.058, 0.042, 0.032), DEEP = through(0.150, 0.178, 0.196, 0.206, 0.208, 0.200, 0.180, 0.146, 0.108, 0.074, 0.050, 0.036, 0.028);
const CREAM: Dye = [255, 250, 240], BERRY: Dye = [56, 116, 246], LINE: Paint = { dye: [235, 246, 255] }, LEAF: Paint = { dye: BERRY, share: 0.25, milk: 0.25 };
/** Its long back is a calm bow, and its tail swings up at the end. */
const lift = (u: number): number => 0.035 * Math.sin(3.0 * u) - 0.030 + 0.15 * smooth(0.64, 1.05, u);
/** `young`: how much of a child it still is, 0 to 1. Its head is larger then, its body shorter and rounder, and its eye large. */
export function whaleOf(young: number, rows: number, round: number): Form {
  const long = 1.76 - 0.12 * young, thick = (u: number): number => 1 + young * (0.18 * smooth(0.55, 0.1, u) + 0.10);
  const skin: Surface = (u, a) => {
    const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.085 + 0.05 * young, 0.02) * thick(u), throat = smooth(0.62, 0.36, u) * smooth(0.01, 0.10, u), flutes = 1 + 0.050 * Math.cos(16 * a) * smooth(0.0, -0.30, cos) * throat;
    // Flat above from its lips to the little hill where it breathes, and full below.
    return [1 - long * u, HIGH(u) * front * cos * flutes * (cos > 0 ? 1 - 0.34 * (1 - 0.6 * young) * smooth(0.27, 0.02, u) : 1 + 0.26 * throat) + lift(u) + 0.022 * hill(u - 0.225, 0.030) * Math.max(0, cos) ** 4, DEEP(u) * front * sin * flutes];
  };
  /** The long line of its mouth: low along its jaw, and up in a bow before its eye. */
  const line = (side: number) => (t: number): Point => { const u = 0.004 + (0.215 - 0.03 * young) * t, [x, y, z] = skin(u, 1.50 + 0.10 * Math.sin(Math.PI * t) + 0.42 * smooth(0.60, 1, t)); return [x, y, side * (z + 0.003)]; };
  const tail = 1 - long * 0.99, side = (u: number, a: number, out: number): Point => { const [x, y, z] = skin(u, a); return [x, y, z + out]; };
  return new Form()
    .leaf([tail, 0.105, -0.02], { paint: LEAF, way: 2.05, long: 0.30, wide: 0.056, out: -0.12, curl: 0.75, hangs: 0 })
    .leaf([0.40, -0.12, -0.15], { paint: LEAF, way: -2.25, long: 0.36, wide: 0.046 + 0.01 * young, out: -0.12, curl: -0.45 })
    .leaf([-0.27, 0.100, 0], { paint: LEAF, way: 2.30, long: 0.10, wide: 0.032, curl: 0.6, hangs: 1 })
    .string(line(-1), 0.006, LINE, 24)
    .skin(rows, round, skin, (u) => DEEP(u) * thick(u), (u, a) => { const cream = smooth(0.0, -0.45, Math.cos(a)) * smooth(0.90, 0.60, u); return { dye: [0, 1, 2].map((c) => BERRY[c]! + (CREAM[c]! - BERRY[c]!) * cream) as unknown as Dye, share: 0.25 * (1 - cream), milk: 0.16 + 0.52 * cream }; })
    .leaf([tail, 0.105, 0.02], { paint: LEAF, way: 3.15, long: 0.34, wide: 0.060, out: 0.14, curl: -0.70, hangs: 0 })
    .leaf([0.42, -0.115, 0.18], { paint: LEAF, way: -2.35, long: 0.46 - 0.08 * young, wide: 0.056 + 0.012 * young, out: 0.14, curl: -0.50 })
    .string(line(1), 0.006, LINE, 24)
    .eye(side(0.232, 1.50, -0.004), 0.015 + 0.022 * young);
}
/** A blue whale: long and noble, of blueberry jelly with a belly of cream, fluted by its mould. */
export const kind: Kind = { make: () => whaleOf(0, 60, 64), tall: 0.48, shows: 0.26, keeps: 0.85, light: [0.03, 0.10, 0.34], heart: [0.42, 0, 0.24] };
