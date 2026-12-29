import { capped, Form, smooth, type Point } from "./form.ts";

const FROM = -0.10, TO = 3.55, WIDE = 0.62, LOW = -0.18;
/** Its back is a bow: from the head on the right over the top to the tail below on the left. */
const bow = (u: number): readonly [x: number, y: number, way: number] => { const way = FROM + (TO - FROM) * u, r = WIDE * (1 - 0.12 * u); return [0.08 + 1.12 * r * Math.cos(way), LOW + r * Math.sin(way), way]; };
const arc = (from: Point, by: Point, to: Point) => (u: number): Point => { const v = 1 - u; return [0, 1, 2].map((k) => v * v * from[k]! + 2 * u * v * by[k]! + u * u * to[k]!) as unknown as Point; };

/** A shrimp of sherbet: seven soft rings with sugar on them, a fan for a tail. */
export function shrimp(): Form {
  const form = new Form(), thick = (u: number): number => (0.31 - 0.18 * u) * capped(u, 0.16, 0.06) * (0.91 + 0.12 * Math.abs(Math.sin(7 * Math.PI * u)) ** 0.6), [ex, ey, way] = bow(0.97);
  for (const side of [-0.62, 0.62, 0]) form.petal([ex, ey, 0.03 * side], { way: way + Math.PI / 2 + side, long: 0.36, spread: 0.9, foot: 0.02, rays: 3, wave: 0, hangs: 0, rows: 12, steps: 5 });
  for (let i = 0; i < 5; i++) { const [x, y, at] = bow(0.18 + 0.105 * i), c = Math.cos(at), s = Math.sin(at); form.string(arc([x - 0.16 * c, y - 0.14 * s, 0.05], [x - 0.36 * c, y - 0.34 * s, 0.1], [x - 0.40 * c - 0.08, y - 0.50 * s - 0.05, 0.1]), 0.026, {}, 8); }
  form.string(arc([0.76, -0.02, -0.08], [1.05, 0.32, -0.1], [0.74, 0.70, -0.12]), 0.015).string(arc([0.78, -0.04, 0.1], [1.22, 0.16, 0.1], [1.02, 0.60, 0.12]), 0.017);
  form.skin(56, 24, (u, a) => { const [x, y, at] = bow(u), r = thick(u); return [x + r * Math.cos(at) * Math.cos(a), y + r * Math.sin(at) * Math.cos(a), 0.92 * r * Math.sin(a)]; }, (u) => 0.92 * thick(u), (u) => ({ sugar: 0.55 * smooth(0.05, 0.25, u), milk: 0.12 }));
  return form.eye([0.76, 0.02, -0.17], 0.080).eye([0.72, 0.00, 0.24], 0.092);
}
