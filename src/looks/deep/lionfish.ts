import { capped, Form, hill, smooth, through, type Dye, type Paint, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.150, 0.270, 0.370, 0.430, 0.445, 0.425, 0.375, 0.300, 0.215, 0.140, 0.095, 0.080), DEEP = through(0.150, 0.235, 0.290, 0.310, 0.300, 0.270, 0.225, 0.170, 0.115, 0.070, 0.045, 0.036);
/** It carries its head high, and its breast before it. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.18, 0.04); return [1 - 1.36 * u, HIGH(u) * front * cos * (cos < 0 ? 1.10 : 0.98) + 0.035 * hill(u - 0.24, 0.10) * Math.max(0, cos), DEEP(u) * front * Math.sin(a)]; };
const WINE: Dye = [214, 34, 88], PEARL: Dye = [255, 236, 224], ROSE: Dye = [255, 128, 128], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
/** Bands of light around it, soft at their edges, narrow and broad in turns. */
const band = (u: number): number => smooth(0.12, 0.75, 0.5 + 0.5 * Math.cos(41 * u + 0.9 * Math.sin(20.5 * u)));
/** The same bands on its silk, from the foot outwards. */
const silk = (along: number, out: number): Paint => ({ dye: between(WINE, PEARL, smooth(0.25, 0.80, 0.5 + 0.5 * Math.cos(19 * out - 1.2 * Math.abs(2 * along - 1)))), share: 0.18 });
/** The first hunter of the Coral Garden: silk all around it, and it knows how well that looks. As it winds up it opens all its fans at once. It is modelled with open ones. */
const lionfish = (): Form => {
  const form = new Form().petal([-0.335, 0, 0], { way: Math.PI, long: 0.54, spread: 1.95, foot: 0.070, full: 3.2, rays: 8, tongues: 5, wave: 0.03, hangs: 0, paint: silk, rows: 44, steps: 16 });
  // A mane of seven plumes on its back, each a feather with a round end.
  for (let i = 6; i >= 0; i--) { const t = i / 6; form.petal([0.50 - 0.66 * t, 0.36 - 0.10 * t * t + 0.05 * Math.sin(Math.PI * t), 0], { way: 1.02 + 1.12 * t, long: 0.84 + 0.10 * Math.sin(Math.PI * t) - 0.24 * t, spread: 0.42, foot: 0.045, full: 2.0, rays: 3, wave: 0.02, curl: 0.10, paint: silk, rows: 18, steps: 16 }); }
  form.petal([-0.06, -0.33, 0], { way: -2.00, long: 0.62, spread: 1.1, foot: 0.080, full: 3, rays: 6, tongues: 4, curl: -0.15, paint: silk, rows: 34, steps: 14 })
    .petal([0.40, -0.10, -0.24], { way: -2.05, long: 1.06, spread: 2.3, foot: 0.05, out: -0.30, full: 3.2, rays: 9, tongues: 6, wave: 0.03, hangs: 2, paint: silk, rows: 52, steps: 18 })
    .skin(96, 56, skin, DEEP, (u, a) => { const lit = band(u) * smooth(0.10, 0.22, u), belly = smooth(-0.35, -0.95, Math.cos(a)); return { dye: between(between(WINE, PEARL, lit), ROSE, 0.6 * belly), share: 0.30 * (1 - lit), milk: 0.08 + 0.50 * lit + 0.20 * belly }; });
  return form.petal([0.36, -0.08, 0.29], { way: -2.20, long: 1.16, spread: 2.5, foot: 0.05, out: 0.26, full: 3.2, rays: 9, tongues: 6, wave: 0.03, hangs: 2, isLeaf: true, paint: silk, rows: 60, steps: 20 })
    .mouth(skin, { fits: true, cap: 0.17, wide: 0.52, low: 0.36, up: 0.05, along: 0.075, thin: 0.022, thick: 0.022, rises: 0.15, dye: [255, 170, 190] })
    .eye([0.755, 0.130, -0.255], 0.068, { lid: 0.40 }).eye([0.755, 0.130, 0.255], 0.068, { lid: 0.40 });
};
export const kind: Kind = { make: lionfish, tall: 0.93, shows: 0.34, fans: 0.66, heart: [0.34, -0.02, 0.24] };
