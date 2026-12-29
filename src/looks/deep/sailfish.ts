import { capped, Form, through, type Dye, type Paint, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { along, between, round, smooth, spot, tongues } from "./blend.ts";

const HIGH = through(0.095, 0.150, 0.180, 0.196, 0.200, 0.194, 0.180, 0.160, 0.134, 0.104, 0.074, 0.050, 0.038), DEEP = through(0.090, 0.128, 0.146, 0.152, 0.150, 0.142, 0.128, 0.110, 0.088, 0.066, 0.046, 0.030, 0.022);
const skin: Surface = (u, a) => { const front = capped(u, 0.12, 0.03); return [1 - 1.54 * u, HIGH(u) * front * Math.cos(a), DEEP(u) * front * Math.sin(a)]; };
const NIGHT: Dye = [34, 52, 168], SILVER: Dye = [222, 236, 255], LIGHT: Dye = [120, 226, 255], FIN = { dye: [84, 112, 236] as Dye, share: 0.12 } as const;
/** Its sail: night with rows of round lights, as if somebody were at home. */
const sail = (s: number, t: number): Paint => { let lit = 0; for (const [row, off] of [[0.36, 0], [0.60, 0.5], [0.82, 0]] as const) { const k = 7 * s + off; lit = Math.max(lit, spot(Math.hypot((k - Math.round(k)) * 0.20, (t - row) * 0.9), 0.075)); } return { dye: between(between(NIGHT, FIN.dye, smooth(0.80, 1, t)), LIGHT, lit), share: 0.06 }; };
/** The first hunter of the Open Blue: a small ship of its own. As it winds up it sets its sail. It is modelled with it up. */
const sailfish = (): Form => new Form()
  .petal([-0.505, 0.015, 0], { way: 2.05, long: 0.46, spread: 0.36, foot: 0.032, curl: 0.42, wave: 0.01, rays: 4, hangs: 0, paint: FIN, rows: 22, steps: 10 })
  .petal([-0.505, -0.015, 0], { way: -2.05, long: 0.46, spread: 0.36, foot: 0.032, curl: -0.42, wave: 0.01, rays: 4, hangs: 0, paint: FIN, rows: 22, steps: 10 })
  .veil(along((s) => { const [x, y] = skin(0.14 + 0.62 * s, 0); return [x, 0.92 * y]; }, (s) => 1.36 + 0.66 * s, (s) => 0.74 * round(s, 4) * (1.06 - 0.38 * s) * tongues(s, 7, 0.10), 0.03), { rays: 14, full: 4, paint: sail, rows: 80, steps: 20 })
  .petal([0.480, -0.170, 0], { way: -2.45, long: 0.40, spread: 0.16, foot: 0.018, curl: -0.15, wave: 0.01, rays: 1, paint: FIN, rows: 10, steps: 8 })
  .petal([-0.200, -0.095, 0], { way: -2.25, long: 0.18, spread: 0.6, foot: 0.045, curl: -0.3, wave: 0, rays: 3, paint: FIN, rows: 16, steps: 6 })
  // A long nose, as soft as all of it and round at its end.
  .skin(26, 14, (u, a) => { const r = (0.028 + 0.052 * u ** 1.6) * capped(u, 0.10); return [1.44 - 0.52 * u, 0.030 + r * Math.cos(a), r * Math.sin(a)]; }, () => 0.04, () => ({ dye: NIGHT, share: 0.12, milk: 0.16, sugar: -2 }), 1)
  .skin(84, 44, skin, DEEP, (_, a) => { const cos = Math.cos(a), belly = smooth(0.05, -0.45, cos); return { dye: between(NIGHT, SILVER, belly), share: 0.12, milk: 0.06 + 0.36 * belly }; })
  .petal([0.490, -0.075, 0.130], { way: -2.60, long: 0.34, spread: 0.45, foot: 0.022, out: 0.10, curl: -0.3, hangs: 2, rays: 3, isLeaf: true, paint: FIN, rows: 18, steps: 8 })
  .mouth(skin, { fits: true, cap: 0.10, wide: 0.80, low: 0.62, up: 0.16, along: 0.066, thin: 0.014, thick: 0.014, rises: 0.05, dye: [96, 116, 214] })
  .eye([0.795, 0.060, -0.150], 0.040, { lid: 0.34 }).eye([0.795, 0.060, 0.150], 0.040, { lid: 0.34 });
export const kind: Kind = { make: sailfish, tall: 0.62, shows: 0.28, fans: 0.80, heart: [0.40, 0, 0.17] };
