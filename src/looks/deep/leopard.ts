import { capped, Form, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.070, 0.110, 0.142, 0.165, 0.178, 0.182, 0.178, 0.166, 0.148, 0.124, 0.098, 0.074, 0.056, 0.046), DEEP = through(0.105, 0.150, 0.172, 0.180, 0.180, 0.174, 0.162, 0.144, 0.122, 0.098, 0.074, 0.054, 0.040, 0.032);
/** A slim shark, flat below its broad soft nose. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.12, 0.03); return [1 - 1.60 * u, HIGH(u) * front * cos * (cos < 0 ? 0.78 : 1.06) + 0.05 * smooth(0.70, 1.0, u), DEEP(u) * front * Math.sin(a)]; };
const MOSS: Dye = [70, 96, 120], PALE: Dye = [226, 240, 228], SPOT: Dye = [255, 190, 96], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
/** Round spots of light: large ones in a row along its flank, smaller ones above between each two. */
function spots(u: number, a: number): number {
  let most = 0;
  const side = Math.acos(Math.cos(a));
  for (const [row, size, off] of [[1.42, 0.034, 0], [0.80, 0.027, 0.5], [0.24, 0.022, 0]] as const) { const at = (u - 0.24) / 0.078 + off, x = (at - Math.round(at)) * 0.078 * 1.60, y = (side - row) * 0.17; most = Math.max(most, smooth(1.25, 0.60, Math.hypot(x, y) / size)); }
  return most * smooth(0.19, 0.26, u) * smooth(0.95, 0.86, u);
}
const FIN = { dye: [120, 160, 176] as Dye, share: 0.22 } as const;
/** The great hunter of the Kelp Forest: it goes its rounds between the groves without a hurry, and light lies on it in spots as it does on the ground there. */
const leopard = (): Form => {
  const form = new Form()
  // A tall forked tail like a new moon, its upper horn the longer one.
  .petal([-0.575, 0.075, 0], { way: 2.02, long: 0.66, spread: 0.40, foot: 0.045, curl: 0.42, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 28, steps: 14 })
  .petal([-0.575, 0.030, 0], { way: -2.12, long: 0.46, spread: 0.42, foot: 0.040, curl: -0.40, wave: 0.02, rays: 4, hangs: 0, paint: FIN, rows: 26, steps: 12 })
  .petal([0.200, 0.150, 0], { way: 2.00, long: 0.38, spread: 0.42, foot: 0.085, curl: 0.50, wave: 0.01, rays: 5, paint: FIN, rows: 28, steps: 11 })
  .petal([-0.300, 0.125, 0], { way: 2.20, long: 0.20, spread: 0.45, foot: 0.050, curl: 0.45, wave: 0.01, rays: 3, paint: FIN, rows: 20, steps: 7 })
  .petal([-0.300, -0.065, 0], { way: -2.25, long: 0.18, spread: 0.45, foot: 0.045, curl: -0.40, wave: 0.01, rays: 3, paint: FIN, rows: 20, steps: 7 })
  .petal([0.430, -0.075, -0.15], { way: -2.35, long: 0.40, spread: 0.55, foot: 0.045, out: -0.16, curl: -0.40, hangs: 2, rays: 4, paint: FIN, rows: 22, steps: 9 })
  .skin(130, 64, skin, DEEP, (u, a) => { const lit = spots(u, a), belly = smooth(-0.20, -0.75, Math.cos(a)); return { dye: between(between(MOSS, PALE, belly), SPOT, lit), share: 0.12 * (1 - lit), milk: 0.05 + 0.70 * lit + 0.30 * belly }; })
  ;
  // Those along its flank are lamps, and shine in the dark of the groves too.
  for (let i = 0; i < 9; i++) for (const [row, size, off] of [[1.42, 0.027, 0], [0.80, 0.020, 0.5]] as const) { const u = 0.25 + 0.072 * (i + off); form.lamp(skin(u, row), size * (1 - 0.055 * i), SPOT); }
  return form.petal([0.430, -0.075, 0.160], { way: -2.40, long: 0.48, spread: 0.62, foot: 0.045, out: 0.17, curl: -0.42, hangs: 2, rays: 4, isLeaf: true, paint: FIN, rows: 26, steps: 10 })
    .mouth(skin, { fits: true, cap: 0.13, wide: 0.78, low: 0.46, up: 0.04, along: 0.066, thin: 0.013, thick: 0.014, rises: 0.1, dye: [150, 112, 74] })
  .eye([0.800, 0.055, -0.168], 0.031, { lid: 0.36 }).eye([0.800, 0.055, 0.168], 0.031, { lid: 0.36 });
};
export const kind: Kind = { make: leopard, tall: 0.60, shows: 0.30, night: [3.0, 3.7, 3.9], light: [1.0, 0.50, 0.12], heart: [0.36, 0, 0.17] };
