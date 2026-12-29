import { capped, Form, hill, smile, smooth, through, type Surface } from "./form.ts";

const HIGH = through(0.34, 0.41, 0.45, 0.45, 0.41, 0.33, 0.21, 0.15, 0.24, 0.38, 0.44), DEEP = through(0.32, 0.36, 0.38, 0.375, 0.34, 0.28, 0.20, 0.14, 0.13, 0.12, 0.11);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.24), tail = smooth(0.74, 1, u), crest = 0.10 * hill(u - 0.36, 0.14) * Math.max(0, cos) ** 3;
  // Scales in rows, a bow behind the head, and rays in the tail: the lines of its mould.
  const scales = 0.05 * smooth(0.32, 0.38, u) * smooth(0.66, 0.58, u) * Math.abs(Math.sin(26 * u)) ** 6, gill = 0.10 * hill(u - 0.265 - 0.05 * sin * sin, 0.014), rays = 0.22 * tail * Math.abs(Math.sin(7 * cos)) ** 4;
  return [1 - 1.72 * u - 0.24 * tail * Math.abs(cos) ** 1.5, HIGH(u) * front * cos + crest, DEEP(u) * front * capped(1 - u, 0.05) * sin * (1 - scales - gill - rays)];
};
/** A gummy fish as it comes out of its mould: one piece with its tail, plump, with soft lines pressed into it. */
export const gummy = (): Form => new Form()
  .skin(60, 44, skin, DEEP, () => ({ milk: 0.10 }))
  .petal([0.22, -0.10, 0.36], { way: -2.5, long: 0.32, spread: 1.3, foot: 0.012, out: 0.08, hangs: 2, rays: 3, paint: { milk: 0.5 }, rows: 12, steps: 5 })
  .string(smile(skin, 0.05, 0.8, 0.01), 0.014, { dye: [255, 240, 240] })
  .eye([0.72, 0.12, -0.20], 0.082).eye([0.68, 0.11, 0.28], 0.094);
