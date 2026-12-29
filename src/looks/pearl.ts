import { Form } from "./form.ts";

/** A pearl that pops: a clear round shell with a core of juice. The smallest one of Soda Springs. */
export const pearl = (): Form => new Form()
  .petal([-0.86, 0, 0], { way: Math.PI, long: 0.62, spread: 1.8, foot: 0.08, notch: 0.35, hangs: 0, rays: 4, rows: 18, steps: 6 })
  .ball([0, 0, 0], [1, 1, 1], { dye: [255, 250, 240], share: 0.35 }, 22, 30)
  .ball([-0.16, -0.12, 0.10], [0.62, 0.62, 0.62], {}, 16, 22)
  .eye([0.52, 0.18, 0.42], 0.20).eye([0.80, 0.20, -0.30], 0.18);
