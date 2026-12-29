import { capped, Form, hill, mixed, smooth, through, type Dye, type Paint, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.140, 0.215, 0.262, 0.292, 0.305, 0.300, 0.275, 0.232, 0.176, 0.120, 0.076, 0.050, 0.038), DEEP = through(0.150, 0.215, 0.252, 0.272, 0.276, 0.266, 0.238, 0.194, 0.142, 0.094, 0.060, 0.040, 0.030), LONG = 1.72;
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.14, 0.02); return [1 - LONG * u, HIGH(u) * front * cos * (cos > 0 ? 0.92 : 1) + 0.045 * smooth(0.55, 1, u), DEEP(u) * front * Math.sin(a)]; };
const BERRY: Dye = [30, 26, 96], CREAM: Dye = [255, 250, 236], LEAF: Paint = { dye: [30, 36, 96], share: 0.04 };
/** Where it is of vanilla: its throat and belly, a flame up its flank, a patch behind its eye, and a saddle behind its fin. */
function vanilla(u: number, a: number): number {
  const cos = Math.cos(a), x = 1 - LONG * u, flank = smooth(0.12, -0.02, Math.abs(u - 0.60 - 0.10 * (cos + 0.5)) - 0.07) * smooth(0.20, -0.05, cos), belly = smooth(-0.38, -0.60, cos) * smooth(0.90, 0.70, u);
  const eye = smooth(1.25, 0.85, Math.hypot((x - 0.565) / 0.135, (cos - 0.42 - 0.6 * (0.565 - x)) / 0.26));
  return Math.max(belly, flank, eye, 0.55 * hill(u - 0.56, 0.07) * smooth(0.45, 0.85, cos));
}
/** Its fin: a sail, broad where it stands on its back, and round at its top, which leans a little back. */
const sail: Surface = (t, a) => { const wide = 0.168 * (1 - t ** 1.25) ** 0.62 + 0.045 * capped(1 - t, 0.10), x = 0.06 - 0.12 * t ** 1.7 - 0.06 * t, c = Math.cos(a); return [x + wide * c, 0.14 + 0.66 * t, 0.16 * wide * Math.sin(a)]; };
/** The great hunter of the Whale Road: an orca of blackcurrant and vanilla, with one tall fin like a sail without wind. */
const orca = (): Form => new Form()
  .leaf([1 - LONG * 0.985, 0.050, -0.02], { paint: LEAF, way: 2.25, long: 0.36, wide: 0.070, out: -0.14, curl: 0.80, hangs: 0 })
  .leaf([0.46, -0.16, -0.20], { paint: LEAF, way: -2.10, long: 0.40, wide: 0.115, out: -0.14, curl: -0.40 })
  .skin(30, 22, sail, () => 0.09, () => LEAF, 1)
  .skin(110, 64, skin, DEEP, (u, a) => { const pale = vanilla(u, a); return { dye: mixed(BERRY, CREAM, pale), share: 0.04 * (1 - pale), milk: 0.84 * pale }; })
  .leaf([1 - LONG * 0.985, 0.045, 0.02], { paint: LEAF, way: 3.20, long: 0.40, wide: 0.075, out: 0.15, curl: -0.70, hangs: 0 })
  .leaf([0.45, -0.150, 0.225], { paint: LEAF, way: -2.20, long: 0.44, wide: 0.125, out: 0.15, curl: -0.45 })
  .mouth(skin, { fits: true, cap: 0.15, wide: 0.80, low: 0.40, up: 0.10, along: 0.064, thin: 0.013, thick: 0.018, rises: 0.16, dye: [214, 206, 255] })
  .eye([0.730, 0.045, -0.225], 0.034, { lid: 0.34 }).eye([0.730, 0.045, 0.225], 0.034, { lid: 0.34 });
export const kind: Kind = { make: orca, tall: 0.92, shows: 0.28, keeps: 0.80, light: [0.62, 0.60, 0.58] };
