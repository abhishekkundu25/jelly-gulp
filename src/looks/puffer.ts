import { capped, Form, hill, smooth, through, type Dye, type Surface } from "./form.ts";

const HIGH = through(0.40, 0.55, 0.625, 0.645, 0.625, 0.56, 0.45, 0.30, 0.175, 0.115, 0.095), DEEP = through(0.40, 0.54, 0.61, 0.63, 0.61, 0.54, 0.43, 0.28, 0.155, 0.095, 0.070);
/** Rows of soft round knobs, each between two of the row before it, none on its face and none at its tail. */
const knob = (u: number, a: number): number => { const at = (u - 0.30) / 0.130, row = Math.round(at), k = a / (Math.PI / 4) + 0.5 * (row & 1), off = (k - Math.round(k)) * (Math.PI / 4) * HIGH(u); return row < 0 || row > 3 ? 0 : Math.exp(-(((at - row) * 0.21) ** 2 + off * off) / 0.0052); };
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), front = capped(u, 0.24), out = 1 + 0.15 * knob(u, a), pout = 0.055 * hill(u, 0.035) * hill(Math.abs(a - Math.PI), 0.9);
  return [1 - 1.60 * u + pout, HIGH(u) * front * cos * out - 0.02 * smooth(0.5, 0, u), DEEP(u) * front * Math.sin(a) * out];
};
const PALE: Dye = [255, 238, 196];
/** The first who hunts: a ball of bad temper with fins much too small for it. As it winds up it swells, and then lets go again. */
export const puffer = (): Form => new Form()
  .petal([-0.56, 0, 0], { way: Math.PI, long: 0.34, spread: 1.25, foot: 0.055, full: 3.2, rays: 5, tongues: 3, hangs: 0, rows: 28, steps: 8 })
  .petal([-0.20, 0.30, 0], { way: 2.25, long: 0.33, spread: 0.9, foot: 0.085, curl: 0.3, rays: 4, rows: 22, steps: 7 })
  .petal([-0.24, -0.27, 0], { way: -2.30, long: 0.28, spread: 0.85, foot: 0.070, curl: -0.3, rays: 3, rows: 20, steps: 6 })
  .petal([0.18, -0.08, -0.55], { way: -2.7, long: 0.24, spread: 1.4, foot: 0.03, out: -0.14, hangs: 2, rays: 4 })
  .skin(84, 72, skin, DEEP, (u, a) => ({ dye: PALE, share: 1 - 0.85 * smooth(0.05, -0.55, Math.cos(a)) * smooth(1, 0.8, u) - 0.55 * knob(u, a) * smooth(-0.4, 0.2, Math.cos(a)), milk: 0.30 * smooth(0, -0.7, Math.cos(a)) }))
  .petal([0.12, -0.12, 0.60], { way: -2.75, long: 0.32, spread: 1.7, foot: 0.02, out: 0.14, hangs: 2, rays: 5, isLeaf: true, rows: 26, steps: 8 })
  .mouth(skin, { along: 0.045, wide: 0.62, up: -0.030, thin: 0.018, thick: 0.034, rises: 0.35, dye: [196, 176, 255] })
  .eye([0.700, 0.225, -0.330], 0.112, { lid: 0.46 }).eye([0.610, 0.215, 0.455], 0.128, { lid: 0.46 });
