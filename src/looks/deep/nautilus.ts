import { capped, Form, mixed, smooth, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** Its shell winds round this place, gets so much wider with each turn of it, and opens low and ahead. */
const MIDDLE: Point = [-0.26, 0.20, 0], TURNS = 3.7, OUT = 0.86, GROWS = 0.60, OPENS = -1.02;
/** The shell: a tube that lies around the one before it. `u` from its innermost to its mouth, so that the last whorl lies before all others. */
const shell: Surface = (u, a) => {
  const back = TURNS * (1 - u), w = OPENS - 2 * Math.PI * back, r = OUT * Math.exp(-GROWS * back), thick = 0.36 * r * capped(u, 0.02) * (1 + 0.09 * smooth(0.955, 1, u)), mid = r - 0.36 * r, c = thick * Math.cos(a), s = 0.94 * thick * Math.sin(a);
  return [MIDDLE[0] + (mid + c) * Math.cos(w), MIDDLE[1] + (mid + c) * Math.sin(w), s];
};
const CREAM: Dye = [255, 236, 206], TIGER: Dye = [150, 20, 44], CORAL: Dye = [255, 92, 84], ROSE: Dye = [255, 160, 140];
/** Flames of caramel over its back, as they are on every nautilus: broad outside, and pointed towards the middle of the shell. */
const flames = (u: number, a: number): number => { const at = 13 * Math.exp(-0.72 * TURNS * (1 - u)) + 0.16 * Math.sin(a), k = Math.abs(at - Math.round(at)), out = Math.cos(a); return smooth(0.06, -0.06, k - 0.27 * smooth(-0.45, 0.85, out)); };
/** Its head: what looks out of the shell. */
const HEAD = 0.335, AXIS = -0.20;
const head: Surface = (u, a) => { const cos = Math.cos(a), r = HEAD * Math.min(1, 0.80 + 0.25 * u) * capped(u, 0.42); return [1 - 1.02 * u, AXIS + 0.03 * u + r * cos * (cos > 0 ? 1.04 : 0.92), 0.96 * r * Math.sin(a)]; };
/** Its silk: coral at the foot, cream at the rim. */
const silk = (_: number, t: number): Paint => ({ dye: mixed(CORAL, CREAM, smooth(0.55, 1, t)), share: 0.06 });
/** The first hunter of the Dark Trench. It sits in its shell as if nobody was at home, and as it winds up it comes out with a hood and arms like a flower. It is modelled as it looks then. */
const nautilus = (): Form => {
  const form = new Form(), arm = (x: number, way: number, long: number, z: number, curl = 0.55): Form => form.petal([x, -0.38, z], { way, long, spread: 0.26, foot: 0.035, curl, wave: 0.03, rays: 2, full: 2, hangs: 2, paint: silk, rows: 16, steps: 14 });
  // All of that is behind its head: folded it is hidden there. Its hood stands behind its head like a fan.
  form.petal([0.34, 0.00, -0.04], { way: 1.28, long: 0.74, spread: 1.75, foot: 0.16, full: 3.2, rays: 9, tongues: 7, wave: 0.03, hangs: 1, paint: silk, rows: 60, steps: 18 });
  arm(0.50, -1.02, 0.62, -0.14, 0.12), arm(0.62, -1.45, 0.58, -0.16), arm(0.42, -2.00, 0.50, -0.14), arm(0.44, -0.88, 0.68, 0.10, 0.08), arm(0.46, -1.24, 0.66, 0.12, 0.25), arm(0.52, -1.70, 0.62, 0.14), arm(0.32, -2.25, 0.46, 0.12);
  form.skin(44, 44, head, (u) => HEAD * capped(u, 0.42), (_, a) => { const belly = smooth(0.0, -0.8, Math.cos(a)); return { dye: mixed(CORAL, ROSE, belly), share: 0.06, milk: 0.12 + 0.22 * belly }; })
    .skin(230, 44, shell, (u) => 0.33 * OUT * Math.exp(-GROWS * TURNS * (1 - u)), (u, a) => { const lit = flames(u, a); return { dye: mixed(CREAM, TIGER, lit), share: 0.04, milk: 0.58 * (1 - lit) + 0.10 }; });
  return form.mouth(head, { fits: true, axis: AXIS, cap: 0.34, wide: 0.52, low: 0.36, up: 0.04, along: 0.155, thin: 0.016, thick: 0.018, rises: 0.15, dye: [255, 200, 180] })
    .eye([0.735, -0.040, -0.255], 0.085, { lid: 0.40 }).eye([0.735, -0.040, 0.255], 0.085, { lid: 0.40 });
};
export const kind: Kind = { make: nautilus, tall: 1.42, shows: 0.34, fans: 0.86, keeps: 0.82, light: [0.62, 0.11, 0.40] };
