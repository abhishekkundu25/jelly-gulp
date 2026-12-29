import { hill, smooth, type Dye, type Point } from "../form.ts";

/** A dye that lies so far between two others. */
export const between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
/** How much a place lies in the light of the nearest of some round spots, `far` from its middle beside its size: 1 in it, soft at its edge. */
export const spot = (far: number, size: number): number => smooth(1.3, 0.55, far / size);
/** A rim of soft tongues along a fin, for `reach`. */
export const tongues = (along: number, many: number, deep = 0.18): number => 1 - deep + deep * Math.abs(Math.cos(Math.PI * many * along)) ** 0.7;
/** How far a fin reaches along its foot: full in the middle, round at both ends. */
export const round = (along: number, full = 3): number => Math.max(1e-3, 1 - Math.abs(2 * along - 1) ** full) ** 0.5;
/** A fin whose foot follows a line: `way` is where it points there, as an angle, and `reach` how far. */
export const along = (foot: (s: number) => readonly [number, number], way: (s: number) => number, reach: (s: number) => number, wave = 0.02) => (s: number, t: number): Point => { const [x, y] = foot(s), w = way(s), r = reach(s) * t; return [x + Math.cos(w) * r, y + Math.sin(w) * r, wave * t * Math.sin(9 * s + 2.4 * t)]; };
export { hill, smooth };
