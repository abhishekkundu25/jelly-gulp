import { Form, smooth } from "./form.ts";

const WIDE = 0.68, THICK = 0.30;
/** A sour ring: one looks through it. Its outside is sugared, its inside is a second juice. */
export const ring = (): Form => new Form()
  .petal([-0.92, 0.02, 0], { way: Math.PI, long: 0.42, spread: 1.9, foot: 0.06, notch: 0.3, hangs: 0, rays: 5, rows: 18, steps: 6 })
  .skin(56, 26, (u, a) => { const way = 2 * Math.PI * u, far = WIDE + THICK * Math.cos(a) * (1 + 0.04 * Math.cos(9 * way)); return [far * Math.cos(way), far * Math.sin(way), THICK * Math.sin(a)]; }, () => THICK,
    (_, a) => ({ sugar: 0.8 * smooth(-0.1, 0.5, Math.cos(a)), dye: [255, 236, 150], share: smooth(-0.35, 0.25, Math.cos(a)) }), undefined, true)
  .eye([0.70, 0.22, 0.30], 0.125).eye([0.86, 0.20, -0.16], 0.115);
