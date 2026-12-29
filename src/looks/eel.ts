import { capped, Form, smile, smooth, type Dye, type Surface } from "./form.ts";

const HALF = 0.165;
const skin: Surface = (u, a) => {
  // Soft rings all along it, as from its mould, and a head that is a little fuller.
  const rings = 1 + 0.055 * Math.abs(Math.sin(30 * u)) ** 0.8 * smooth(0.10, 0.18, u), wide = HALF * capped(u, 0.095, 0.05) * (1 + 0.16 * smooth(0.16, 0.04, u) - 0.55 * smooth(0.50, 1, u)) * rings;
  return [1 - 2 * u, wide * Math.cos(a), 0.94 * wide * Math.sin(a)];
};
/** The second juice of a sour worm: it takes turns with the first one from its head to its tail. */
const OTHER: Dye = [255, 224, 70];
/** An eel that is a sour worm: long, in two juices that run into each other, with sugar all over it. */
export const eel = (): Form => new Form()
  .skin(110, 26, skin, () => 0.94 * HALF, (u) => ({ sugar: 0.9 * smooth(0.09, 0.17, u), dye: OTHER, share: 0.5 - 0.5 * Math.tanh(3.2 * Math.sin(9.4 * u - 1.2)) }))
  .string(smile(skin, 0.020, 0.85, 0.006), 0.010, { dye: [255, 240, 240] })
  .eye([0.875, 0.055, -0.125], 0.044).eye([0.855, 0.050, 0.150], 0.050);
