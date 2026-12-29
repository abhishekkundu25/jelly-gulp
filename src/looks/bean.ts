import { Form } from "./form.ts";

const x = (u: number): number => 0.96 - 1.62 * u, bow = (at: number): number => 0.09 - 0.26 * (at - 0.16) ** 2, thick = (u: number): number => (4 * u * (1 - u)) ** 0.44;
/** A jelly bean, the smallest there is: it swims in shoals and wags a tail as thin as a petal. */
export const bean = (): Form => new Form()
  .petal([-0.56, -0.05, 0], { way: Math.PI, long: 0.46, spread: 2.0, foot: 0.05, notch: 0.25, hangs: 0, rays: 5, rows: 16, steps: 5 })
  .skin(20, 26, (u, a) => [x(u), bow(x(u)) + 0.50 * thick(u) * Math.cos(a), 0.48 * thick(u) * Math.sin(a)], (u) => 0.48 * thick(u))
  .eye([0.66, 0.13, -0.23], 0.105).eye([0.60, 0.11, 0.33], 0.12);
