import { capped, Form, hill, mixed, smooth, through, type Dye, type Paint, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.160, 0.250, 0.318, 0.362, 0.380, 0.372, 0.338, 0.284, 0.222, 0.164, 0.114, 0.074, 0.048), DEEP = through(0.200, 0.285, 0.330, 0.350, 0.348, 0.326, 0.286, 0.234, 0.178, 0.128, 0.086, 0.054, 0.034), LONG = 1.64;
/** A mountain: its back is a hump, its broad head hangs before it, and behind it there is hardly anything. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.17, 0.03); return [1 - LONG * u, HIGH(u) * front * cos * (cos > 0 ? 1.14 : 0.86) + 0.055 * hill(u - 0.36, 0.15) * Math.max(0, cos) + 0.03 * smooth(0.6, 1, u) - 0.05 * smooth(0.30, 0, u), DEEP(u) * front * Math.sin(a)]; };
const STONE: Dye = [92, 52, 86], AMBER: Dye = [255, 178, 84], PALE: Dye = [240, 214, 226], FIN: Paint = { dye: [146, 88, 132], share: 0.14 };
/** Rings of light on its flank, one in the other, as those of an old tree: one for each age of the sea. */
function rings(u: number, a: number): number {
  let most = 0;
  for (const [p, q, size] of [[0.37, 1.18, 0.150], [0.60, 1.30, 0.100], [0.77, 1.40, 0.062]] as const) { const far = Math.hypot((u - p) * LONG, (Math.acos(Math.cos(a)) - q) * 0.30) / size, at = far * 3.4; most = Math.max(most, smooth(0.26, 0.08, Math.abs(at - Math.round(at))) * smooth(1.08, 0.94, far) * (far > 0.08 ? 1 : 0.7)); }
  return most;
}
/** The great hunter of the Great Deep: the largest shark there ever was, as old as the sea, and in no hurry at all. */
const ancient = (): Form => new Form()
  .petal([-0.575, 0.050, 0], { way: 2.02, long: 0.46, spread: 0.46, foot: 0.055, curl: 0.42, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 28, steps: 12 })
  .petal([-0.575, 0.010, 0], { way: -2.25, long: 0.30, spread: 0.50, foot: 0.045, curl: -0.36, wave: 0.02, rays: 4, hangs: 0, paint: FIN, rows: 24, steps: 9 })
  .petal([0.160, 0.420, 0], { way: 2.10, long: 0.52, spread: 0.50, foot: 0.130, curl: 0.42, wave: 0.01, rays: 6, tongues: 2, paint: FIN, rows: 32, steps: 12 })
  .petal([-0.310, 0.190, 0], { way: 2.30, long: 0.17, spread: 0.55, foot: 0.055, curl: 0.35, wave: 0.01, rays: 3, paint: FIN, rows: 18, steps: 6 })
  .leaf([0.36, -0.22, -0.28], { paint: { ...FIN, milk: 0.10 }, way: -1.95, long: 0.70, wide: 0.105, out: -0.24, curl: -0.75, thick: 0.20 })
  .skin(120, 72, skin, DEEP, (u, a) => { const lit = rings(u, a), belly = smooth(-0.15, -0.70, Math.cos(a)); return { dye: mixed(mixed(STONE, PALE, belly), AMBER, lit), share: 0.10 * (1 - lit), milk: 0.06 + 0.66 * lit + 0.30 * belly }; })
  .leaf([0.36, -0.20, 0.31], { paint: { ...FIN, milk: 0.10 }, way: -2.05, long: 0.78, wide: 0.115, out: 0.25, curl: -0.80, thick: 0.20 })
  .mouth(skin, { axis: -0.05, cap: 0.18, wide: 0.86, low: 0.46, up: 0.06, along: 0.055, thin: 0.015, thick: 0.030, rises: 0.55, dye: [255, 206, 190] })
  .eye([0.740, 0.030, -0.300], 0.032, { lid: 0.44 }).eye([0.740, 0.030, 0.300], 0.032, { lid: 0.44 });
export const kind: Kind = { make: ancient, tall: 0.92, shows: 0.30, keeps: 0.35, light: [0.26, 0.10, 0.03], heart: [0.34, 0.02, 0.27] };
