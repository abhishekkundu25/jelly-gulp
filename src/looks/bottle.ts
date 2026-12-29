import { capped, Form, hill, smile, smooth, through, type Surface } from "./form.ts";

const HIGH = through(0.40, 0.45, 0.455, 0.42, 0.40, 0.43, 0.44, 0.36, 0.235, 0.165, 0.150, 0.150, 0.150);
const skin: Surface = (u, a) => {
  // The rings of its belly, the crown at its end, and the ribs that its mould has left.
  const wide = HIGH(u) * capped(u, 0.10, 0.03) * (1 + 0.05 * (hill(u - 0.27, 0.022) + hill(u - 0.42, 0.022)) + 0.34 * smooth(0.93, 0.945, u)) + 0.010 * Math.cos(12 * a) * smooth(0.45, 0.52, u) * smooth(0.72, 0.62, u);
  return [1 - 1.85 * u, wide * Math.cos(a), 0.94 * wide * Math.sin(a)];
};
/** A gummy bottle, full below and clear in its neck. It swims with its bottom first. */
export const bottle = (): Form => new Form()
  .petal([-0.82, 0, 0], { way: Math.PI, long: 0.42, spread: 1.9, foot: 0.05, notch: 0.35, hangs: 0, rays: 5 })
  .petal([0.10, 0.26, 0], { way: 2.1, long: 0.36, spread: 0.7, foot: 0.12, curl: 0.4, rays: 4 })
  .skin(70, 32, skin, (u) => HIGH(u), (u) => ({ dye: [255, 252, 236], share: 1 - 0.80 * smooth(0.50, 0.66, u) }))
  .petal([0.24, -0.10, 0.40], { way: -2.5, long: 0.30, spread: 1.2, foot: 0.012, out: 0.08, hangs: 2, rays: 3, rows: 18, steps: 6 })
  .string(smile(skin, 0.035, 0.70, 0.012), 0.014, { dye: [255, 240, 240] })
  .eye([0.74, 0.13, -0.24], 0.090).eye([0.69, 0.12, 0.33], 0.105);
