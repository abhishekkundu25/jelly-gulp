import { Form } from "./form.ts";

/** A stand-in: a table of coral, 1 high, 1.55 to both sides, with room for somebody small below it, and a foot far behind. */
export const table = (): Form => new Form()
  .skin(12, 16, (u, a) => [0.16 * Math.cos(a), 0.80 * u, -0.45 + 0.16 * Math.sin(a)], () => 0.3, () => ({ dye: [255, 180, 150], share: 0.8 }))
  .skin(40, 24, (u, a) => { const r = Math.sin(Math.PI * u) ** 0.45; return [-1.55 * Math.cos(Math.PI * u), 0.845 + 0.155 * r * Math.cos(a), 0.55 * r * Math.sin(a)]; }, () => 0.3, () => ({ dye: [255, 170, 140], share: 0.7 }));
