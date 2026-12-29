import { capped, Form, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** Round ahead, and cut off softly behind. */
const HIGH = (u: number): number => 0.600 * (u < 0.5 ? (1 - (1 - 2 * u) ** 2) ** 0.5 : (1 - ((u - 0.5) / 0.60) ** 3) ** 0.5), DEEP = through(0.170, 0.225, 0.250, 0.260, 0.255, 0.240, 0.210, 0.170, 0.120, 0.070);
/** A moon: round, flat to its sides, and cut off behind, where others have a tail. */
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = u < 0.5 ? 1 : capped(u, 0.01, 0.05);
  return [1 - 1.34 * u - 0.06 * smooth(0.8, 1, u) * (1 - cos * cos), HIGH(u) * front * cos, DEEP(u) * Math.min(1, HIGH(u) / 0.42) * front * sin];
};
const PEACH: Dye = [255, 128, 52], MOON: Dye = [255, 226, 140], FIN = { dye: [255, 132, 60] as Dye, share: 0.05 } as const, between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
/** Soft round lights on it, as the moon has its seas. */
const moons = (u: number, a: number): number => { const x = 1 - 1.34 * u, y = HIGH(u) * Math.cos(a); let most = 0; for (const [p, q, r] of [[0.10, 0.27, 0.115], [-0.10, -0.12, 0.085], [0.24, -0.30, 0.095], [-0.17, 0.12, 0.060], [0.02, -0.40, 0.050]] as const) most = Math.max(most, smooth(1.35, 0.45, Math.hypot(x - p, y - q) / r)); return most; };
/** The giant of the open water: a moon with two tall fins that looks a little surprised to be here. */
export const sunfish = (): Form => new Form()
  .petal([-0.27, 0, 0], { way: Math.PI, long: 0.27, spread: 1.0, foot: 0.40, full: 5, wave: 0.03, rays: 11, tongues: 6, hangs: 0, paint: FIN, rows: 60, steps: 9 })
  .petal([-0.06, 0.48, 0], { way: 1.86, long: 0.80, spread: 0.24, foot: 0.17, curl: 0.42, wave: 0.02, rays: 6, full: 2.2, paint: FIN, rows: 40, steps: 14 })
  .petal([-0.06, -0.48, 0], { way: -1.86, long: 0.80, spread: 0.24, foot: 0.17, curl: -0.42, wave: 0.02, rays: 6, full: 2.2, paint: FIN, rows: 40, steps: 14 })
  .skin(100, 90, skin, DEEP, (u, a) => { const lit = moons(u, a), pale = Math.max(lit, 0.8 * smooth(0.45, 0.05, u)); return { dye: between(PEACH, MOON, pale), share: 0.08, milk: 0.16 + 0.36 * pale }; })
  .petal([0.20, -0.03, 0.245], { way: 2.75, long: 0.22, spread: 1.7, foot: 0.02, out: 0.08, hangs: 2, rays: 5, isLeaf: true, paint: FIN, rows: 26, steps: 8 })
  .mouth(skin, { cap: 0.30, wide: 0.42, low: 0.20, up: 0.14, along: 0.030, thin: 0.018, thick: 0.030, rises: 0.80, dye: [255, 120, 110] })
  .eye([0.690, 0.125, -0.250], 0.056).eye([0.690, 0.125, 0.250], 0.056);
export const kind: Kind = { make: sunfish, tall: 1.20, shows: 0.26, keeps: 0.85, shines: true, light: [0.92, 0.46, 0.10], heart: [0.30, 0, 0.30] };
