import { capped, Form, hill, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.080, 0.125, 0.155, 0.178, 0.192, 0.198, 0.198, 0.192, 0.180, 0.160, 0.132, 0.100, 0.070, 0.055), DEEP = through(0.080, 0.115, 0.138, 0.152, 0.160, 0.162, 0.160, 0.152, 0.138, 0.118, 0.092, 0.066, 0.044, 0.034);
const SLIM = 0.76;
/** An arrow: slim to its nose, which is round, and hardly thicker anywhere. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.10, 0.03); return [1 - 1.58 * u, SLIM * HIGH(u) * front * cos, SLIM * DEEP(u) * front * Math.sin(a)]; };
const NIGHT: Dye = [92, 74, 176], SILVER: Dye = [226, 232, 255], LAMP: Dye = [170, 150, 255], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
const FIN = { dye: [150, 136, 236] as Dye, share: 0.25 } as const;
const LAMPS = 11;
/** The great hunter of the old reef: a cold arrow. A row of lights along its side fills from its tail to its head as it winds up, and when it is full it rushes. */
const barracuda = (): Form => {
  const form = new Form()
    .petal([-0.550, 0.020, 0], { way: 2.52, long: 0.52, spread: 0.52, foot: 0.040, curl: 0.16, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 28, steps: 10 })
    .petal([-0.550, -0.020, 0], { way: -2.52, long: 0.52, spread: 0.52, foot: 0.040, curl: -0.16, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 28, steps: 10 })
    .petal([0.16, 0.132, 0], { way: 2.35, long: 0.20, spread: 0.55, foot: 0.055, curl: 0.35, wave: 0.01, rays: 4, paint: FIN, rows: 22, steps: 8 })
    .petal([-0.27, 0.092, 0], { way: 2.35, long: 0.25, spread: 0.55, foot: 0.070, curl: 0.35, wave: 0.01, rays: 4, paint: FIN, rows: 22, steps: 8 })
    .petal([-0.27, -0.092, 0], { way: -2.35, long: 0.25, spread: 0.55, foot: 0.070, curl: -0.35, wave: 0.01, rays: 4, paint: FIN, rows: 22, steps: 8 })
    .petal([0.38, -0.065, -0.10], { way: -2.75, long: 0.26, spread: 0.6, foot: 0.025, out: -0.08, hangs: 2, rays: 4, paint: FIN, rows: 18, steps: 7 })
    .skin(110, 48, skin, (u) => SLIM * DEEP(u), (_, a) => { const cos = Math.cos(a), side = hill(cos - 0.02, 0.30), belly = smooth(-0.25, -0.85, cos); return { dye: between(NIGHT, SILVER, Math.max(0.85 * side, belly)), share: 0.12, milk: 0.06 + 0.34 * side + 0.26 * belly }; });
  // From the tail to the head: the last one shines last.
  for (let i = 0; i < LAMPS; i++) { const t = i / (LAMPS - 1), [x, y, z] = skin(0.86 - 0.62 * t, 1.42); form.lamp([x, y, z], 0.014 + 0.010 * Math.sin(Math.PI * (0.15 + 0.7 * t)), LAMP, -(0.08 + 0.90 * t)); }
  return form.petal([0.38, -0.060, 0.110], { way: -2.75, long: 0.32, spread: 0.8, foot: 0.022, out: 0.09, hangs: 2, rays: 4, isLeaf: true, paint: FIN, rows: 22, steps: 8 })
    .mouth(skin, { fits: true, cap: 0.10, wide: 0.70, low: 0.40, up: -0.06, along: 0.06, thin: 0.012, thick: 0.012, rises: 0.1, dye: [104, 132, 206] })
    .eye([0.815, 0.042, -0.116], 0.031, { lid: 0.46 }).eye([0.815, 0.042, 0.116], 0.031, { lid: 0.46 });
};
export const kind: Kind = { make: barracuda, tall: 0.60, shows: 0.30, night: [4.6, 3.0, 1.7], light: [0.25, 0.60, 1.0], heart: [0.40, 0, 0.16] };
