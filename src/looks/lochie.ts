import { capped, Form, smile, smooth, through, type Surface } from "./form.ts";

const HIGH = through(0.090, 0.095, 0.070, 0.062, 0.070, 0.105, 0.175, 0.235, 0.250, 0.225, 0.165, 0.105, 0.065, 0.040, 0.020), DEEP = through(0.085, 0.090, 0.066, 0.060, 0.070, 0.105, 0.180, 0.240, 0.255, 0.225, 0.160, 0.098, 0.058, 0.034, 0.016);
/** Its neck rises out of its back and bows at its head, and its tail swings up a little. */
const LIFT = through(0.300, 0.330, 0.325, 0.265, 0.165, 0.065, 0.005, -0.010, 0.000, 0.000, -0.010, -0.015, 0.000, 0.035, 0.080);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), front = capped(u, 0.055, 0.03), humps = 0.055 * Math.max(0, cos) ** 3 * (Math.exp(-(((u - 0.50) / 0.045) ** 2)) + 0.8 * Math.exp(-(((u - 0.63) / 0.045) ** 2)) + 0.55 * Math.exp(-(((u - 0.75) / 0.04) ** 2)));
  return [1 - 2 * u, HIGH(u) * front * cos + LIFT(u) + humps, DEEP(u) * front * Math.sin(a)];
};
const LEAF = { paint: { milk: 0.5 }, thick: 0.34 } as const;
/** The giant of Soda Springs: whoever has ever looked out over a loch has hoped for it. Of raspberry cream, with humps like scoops. */
export const lochie = (): Form => new Form()
  .leaf([0.12, -0.12, -0.18], { ...LEAF, way: -2.0, long: 0.40, wide: 0.075, out: -0.16, curl: -0.6 }).leaf([-0.30, -0.10, -0.14], { ...LEAF, way: -2.3, long: 0.28, wide: 0.058, out: -0.12, curl: -0.5 })
  .skin(120, 48, skin, DEEP, (u, a) => ({ milk: 0.55 + 0.15 * Math.cos(a), sugar: 0.35 * smooth(0.55, 0.95, Math.cos(a)) * smooth(0.42, 0.50, u) * smooth(0.86, 0.78, u) }))
  .leaf([0.18, -0.10, 0.19], { ...LEAF, way: -2.15, long: 0.50, wide: 0.088, out: 0.16, curl: -0.6 }).leaf([-0.24, -0.09, 0.15], { ...LEAF, way: -2.45, long: 0.33, wide: 0.066, out: 0.12, curl: -0.5 })
  .string(smile(skin, 0.018, 1.1, 0.020), 0.006, { dye: [255, 240, 240] })
  .eye([0.885, 0.355, -0.068], 0.019).eye([0.870, 0.352, 0.083], 0.022);
