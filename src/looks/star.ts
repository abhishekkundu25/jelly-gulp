import { Form, smooth } from "./form.ts";

/** Five arms, soft at their ends. */
const armed = (a: number): number => { const at = ((a / (2 * Math.PI)) * 5 + 5.5) % 1, k = Math.abs(2 * at - 1); return 0.47 + 0.53 * (1 - smooth(0, 1, k) ** 0.9) ** 1.15; };
/** A gummy star. It looks at whoever looks at it. */
export const star = (): Form => new Form()
  .skin(36, 80, (u, a) => {
    const from = Math.sin(Math.PI * u) ** 0.80, far = armed(a) * from, puff = 0.36 * (1 - 0.45 * from ** 2.5);
    return [far * Math.cos(a), far * Math.sin(a), puff * Math.cos(Math.PI * u) * (1 - 0.25 * (1 - armed(a)) * from)];
  }, () => 0.32, (u) => ({ sugar: 0.7 * smooth(0.30, 0.42, u), dye: [255, 244, 170], share: 1 - 0.75 * smooth(0.24, 0.10, u) }))
  .string((t) => { const k = 2 * t - 1; return [0.06 + 0.13 * k, -0.115 + 0.05 * k * k, 0.365]; }, 0.018, { dye: [255, 240, 240] })
  .eye([-0.09, 0.07, 0.36], 0.088).eye([0.20, 0.07, 0.36], 0.088);
