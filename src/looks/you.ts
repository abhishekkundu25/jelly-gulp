import { capped, Form, through, type Paint, type Surface } from "./form.ts";

const HIGH = through(0.44, 0.50, 0.53, 0.52, 0.465, 0.36, 0.235, 0.125, 0.06), DEEP = through(0.42, 0.48, 0.50, 0.48, 0.42, 0.31, 0.19, 0.10, 0.05), VEIL: Paint = { dye: [222, 196, 255] };
/** Behind its face the trunk is long: seen from the side it is a drop, half as long again as it is high, and never a ball. */
const behind = (u: number): number => 0.56 * Math.max(0, (u - 0.12) / 0.88) ** 1.25;
const body: Surface = (u, a) => { const end = capped(u, 0.36, 0.06), low = Math.cos(a) < 0 ? 1.05 : 1; return [1 - 1.32 * u - behind(u), HIGH(u) * end * Math.cos(a) * low, DEEP(u) * end * Math.sin(a)]; };
/** You: as clear as water, round in front, with fins like veils that light runs along. */
export const you = (): Form => new Form()
  .petal([-0.77, 0, 0], { way: Math.PI, long: 0.84, spread: 2.0, foot: 0.045, notch: 0.42, wave: 0.10, rays: 11, full: 3, hangs: 0, paint: VEIL, rows: 48, steps: 14 })
  .petal([0.18, -0.24, -0.34], { way: -2.45, long: 0.36, spread: 1.0, foot: 0.05, out: -0.16, hangs: 2, paint: VEIL, rows: 28, steps: 10 })
  .petal([-0.04, 0.27, 0], { way: 2.05, long: 0.54, spread: 0.6, foot: 0.26, curl: 0.35, wave: 0.05, rays: 8, paint: VEIL, rows: 36, steps: 12 })
  .petal([-0.34, -0.22, 0], { way: -2.30, long: 0.34, spread: 0.7, foot: 0.12, curl: -0.3, paint: VEIL })
  .skin(48, 44, body, DEEP)
  .petal([0.20, -0.12, 0.40], { way: -2.55, long: 0.46, spread: 1.35, foot: 0.012, out: 0.14, hangs: 2, curl: -0.25, rays: 6, paint: VEIL, rows: 32, steps: 12 })
  .mouth(body, { cap: 0.36, wide: 0.50, low: 0.46, up: 0.20, along: 0.036, thin: 0.030, thick: 0.028, rises: 0.15, dye: [255, 158, 160] })
  .eye([0.715, 0.125, -0.29], 0.120, { isWhite: true }).eye([0.715, 0.125, 0.29], 0.120, { isWhite: true });
