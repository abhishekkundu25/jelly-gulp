import { capped, Form, hill, mixed, smooth, through, type Dye, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const HALF = 0.60, MIDDLE = 1 - HALF * 1.04;
/** A ball that is nearly all face: heavy below its lip, and small where its tail begins. */
const skin: Surface = (u, a) => {
  const way = Math.PI * u, cos = Math.cos(a), r = HALF * Math.sin(way) ** 0.94 * (1 + 0.10 * hill(u - 0.36, 0.20) * Math.max(0, -cos) - 0.10 * smooth(0.55, 1, u));
  // Its lower lip stands out before the upper one.
  return [MIDDLE + HALF * 1.04 * Math.cos(way) - 0.16 * smooth(0.86, 1, u) - 0.05 * hill(u - 0.17, 0.09) * Math.max(0, cos), r * cos - 0.05 * smooth(0.5, 0, u), 0.98 * r * Math.sin(a)];
};
const NIGHT: Dye = [58, 34, 132], PLUM: Dye = [150, 96, 226], SPOT: Dye = [150, 190, 255];
/** Its rod: out of its forehead, up, and over its face. At its end hangs what looks like a lantern (`lure`). */
const ROD = through(0.40, 0.42, 0.56, 0.78, 0.98), RISES = through(0.52, 0.92, 1.16, 1.20, 1.04);
const rod = (t: number): Point => [ROD(t), RISES(t), 0.02];
const angler = (): Form => {
  const form = new Form()
    .petal([-0.300, 0.00, 0], { way: Math.PI, long: 0.46, spread: 1.05, foot: 0.080, full: 2.8, rays: 5, tongues: 4, wave: 0.03, hangs: 0, paint: { dye: PLUM, share: 0.10 }, rows: 32, steps: 9 })
    .petal([-0.06, 0.46, 0], { way: 2.45, long: 0.30, spread: 0.9, foot: 0.08, curl: 0.2, rays: 4, tongues: 3, paint: { dye: PLUM, share: 0.10 }, rows: 24, steps: 7 })
    .petal([-0.10, -0.46, 0], { way: -2.45, long: 0.26, spread: 0.9, foot: 0.07, curl: -0.2, rays: 4, tongues: 3, paint: { dye: PLUM, share: 0.10 }, rows: 24, steps: 7 });
  limb(form, rod, (u) => 0.026 * (1 - 0.55 * u) * capped(u, 1e-3, 0.03), { rows: 40, round: 10, hangs: 1, paint: () => ({ dye: PLUM, share: 0.10, milk: 0.20 }) });
  form.skin(76, 72, skin, (u) => HALF * Math.sin(Math.PI * u), (_, a) => { const belly = smooth(-0.10, -0.75, Math.cos(a)); return { dye: mixed(NIGHT, PLUM, belly), share: 0.10, milk: 0.06 + 0.36 * belly }; });
  for (const [u, turn, size] of [[0.50, 1.10, 0.030], [0.60, 1.38, 0.025], [0.70, 1.14, 0.021], [0.62, 0.86, 0.018], [0.78, 1.42, 0.016]] as const) form.lamp(skin(u, turn), size, SPOT);
  return form.petal([0.16, -0.12, 0.56], { way: -2.85, long: 0.30, spread: 1.7, foot: 0.03, out: 0.15, hangs: 2, rays: 5, tongues: 3, isLeaf: true, paint: { dye: PLUM, share: 0.10 }, rows: 28, steps: 8 })
    .mouth(skin, { fits: true, cap: 0.40, wide: 0.86, low: 0.40, up: 0.10, along: 0.22, thin: 0.030, thick: 0.03, rises: 0.04, dye: [190, 160, 255] })
    .eye([0.700, 0.230, -0.385], 0.112, { lid: 0.46 }).eye([0.700, 0.230, 0.385], 0.112, { lid: 0.50 });
};
export const kind: Kind = { make: angler, tall: 1.22, shows: 0.38, puffs: 1.40, lure: [1.02, 0.90, 0.56], heart: [0.20, -0.04, 0.24] };
