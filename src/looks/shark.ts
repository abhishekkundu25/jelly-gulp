import { capped, Form, hill, smooth, through, type Surface } from "./form.ts";

const HIGH = through(0.25, 0.30, 0.325, 0.33, 0.315, 0.275, 0.215, 0.15, 0.095, 0.07, 0.12, 0.23, 0.33), DEEP = through(0.27, 0.32, 0.34, 0.335, 0.305, 0.25, 0.19, 0.13, 0.085, 0.06, 0.055, 0.05, 0.05);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), tail = smooth(0.76, 1, u), front = capped(u, 0.17), folds = 0.09 * (hill(u - 0.300, 0.011) + hill(u - 0.340, 0.011) + hill(u - 0.380, 0.011)) * smooth(0.6, 0.2, Math.abs(cos + 0.10));
  return [1 - 1.62 * u - 0.40 * tail * Math.abs(cos) ** 1.4 * (cos > 0 ? 1 : 0.62), HIGH(u) * front * cos * (cos > 0 ? 1 + 0.30 * tail : 1), DEEP(u) * front * capped(1 - u, 0.05) * sin * (1 - folds)];
};
/** A shark of wine gum: a large soft nose, a broad smile without anything in it, eyes a little too far apart. One minds it all the same. */
export const shark = (): Form => new Form()
  .petal([0.24, -0.20, -0.24], { way: -2.25, long: 0.42, spread: 0.75, foot: 0.07, out: -0.2, hangs: 2, curl: -0.35, wave: 0, rays: 4 })
  .petal([0.03, 0.12, 0], { way: 1.95, long: 0.54, spread: 0.30, foot: 0.22, curl: 0.55, wave: 0.02, rays: 4, rows: 26 })
  .petal([-0.42, -0.10, 0], { way: -2.2, long: 0.17, spread: 0.7, foot: 0.06, curl: -0.4, wave: 0, rays: 3 })
  .skin(72, 44, skin, DEEP)
  .petal([0.28, -0.14, 0.30], { way: -2.4, long: 0.52, spread: 1.0, foot: 0.02, out: 0.18, hangs: 2, curl: -0.35, wave: 0, rays: 4 })
  .mouth(skin, { fits: true, cap: 0.17, wide: 0.85, low: 0.55, up: 0.22, along: 0.08, thin: 0.018, thick: 0.02, rises: 0.2, dye: [196, 176, 255] })
  .eye([0.77, 0.12, -0.235], 0.046).eye([0.74, 0.115, 0.275], 0.052);
