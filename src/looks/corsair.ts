import { capped, Form, smooth, through, type Dye, type Surface } from "./form.ts";

const HIGH = through(0.215, 0.240, 0.258, 0.278, 0.290, 0.285, 0.260, 0.220, 0.175, 0.130, 0.095, 0.072, 0.060), DEEP = through(0.225, 0.240, 0.250, 0.258, 0.260, 0.250, 0.225, 0.185, 0.140, 0.100, 0.070, 0.050, 0.040);
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), front = capped(u, 0.17, 0.05);
  // It carries its head low, and its belly is where there is room. Its middle stays on the line, or its mouth would fold when it opens.
  return [1 - 1.52 * u, HIGH(u) * front * cos * (cos < 0 ? 1.10 + 0.22 * smooth(0.24, 0, u) : 1 - 0.18 * smooth(0.24, 0, u)), DEEP(u) * front * Math.sin(a)];
};
/** The cold lights along its side. */
const LAMPS: Dye = [120, 214, 255];
/** Half of its tail: a long ribbon that ends in soft tongues. */
const ribbon = { long: 0.62, foot: 0.035, wave: 0.05, rays: 7, full: 2.2, tongues: 3, rows: 36, steps: 12, hangs: 0 } as const;
/** The great hunter of the Tide Pool: a fighting fish of dark wine gum with a sail like a flame. Beautiful, and one had better be somewhere else. */
export function corsair(): Form {
  const form = new Form()
    .petal([-0.46, 0.05, -0.01], { ...ribbon, way: 2.50, spread: 0.62, curl: 0.42 }).petal([-0.46, 0.0, 0.01], { ...ribbon, way: -2.58, spread: 0.60, curl: -0.40, long: 0.58 })
    .petal([0.20, 0.15, 0], { way: 1.92, long: 0.60, spread: 0.62, foot: 0.40, curl: 0.62, wave: 0.05, rays: 14, full: 3.4, tongues: 6, lean: -0.34, rows: 72, steps: 14 })
    .petal([-0.14, -0.14, 0], { way: -2.05, long: 0.36, spread: 0.55, foot: 0.25, curl: -0.62, wave: 0.04, rays: 8, full: 3, tongues: 3, lean: -0.2, rows: 40, steps: 9 })
    .petal([0.42, -0.14, -0.18], { way: -2.2, long: 0.34, spread: 0.45, foot: 0.02, isLeaf: true, out: -0.14, curl: -0.5, wave: 0, rays: 4, hangs: 2 })
    .skin(64, 40, skin, DEEP);
  for (let i = 0; i < 6; i++) { const u = 0.30 + 0.095 * i, [x, y, z] = skin(u, 1.42 + 0.035 * i); form.lamp([x, y, z * 0.985], 0.024 - 0.0026 * i, LAMPS); }
  return form.petal([0.44, -0.13, 0.215], { way: -2.45, long: 0.52, spread: 0.60, foot: 0.02, isLeaf: true, out: 0.10, curl: -0.3, wave: 0, rays: 4, hangs: 2 })
    .mouth(skin, { fits: true, cap: 0.17, wide: 0.75, low: 0.42, up: -0.16, along: 0.066, thin: 0.018, thick: 0.018, rises: 0.2, dye: [196, 176, 255] })
    .eye([0.765, 0.070, -0.170], 0.044, { lid: 0.42 }).eye([0.735, 0.068, 0.212], 0.050, { lid: 0.42 });
}
