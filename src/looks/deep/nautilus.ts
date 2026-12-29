import { capped, Form, hill, mixed, smooth, type Dye, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** Its shell winds round this place, and gets so much wider with each turn of it. */
const MIDDLE: Point = [-0.27, 0.12, 0], TURNS = 2.6, OUT = 0.80, GROWS = 0.62;
/** The shell: a tube that lies around the one before it. `u` from its innermost to its mouth, so that the last whorl lies before all others. */
const shell: Surface = (u, a) => { const back = TURNS * (1 - u), w = -0.75 + 2 * Math.PI * back, r = OUT * Math.exp(-GROWS * back), thick = 0.36 * r * capped(u, 0.02) * (1 + 0.10 * smooth(0.93, 1, u)), mid = r - 0.36 * r, ribs = 1 + 0.018 * Math.cos(110 * u) * smooth(0.5, 0.8, u), c = thick * ribs * Math.cos(a), s = 0.90 * thick * ribs * Math.sin(a); return [MIDDLE[0] + (mid + c) * Math.cos(w), MIDDLE[1] + (mid + c) * Math.sin(w), s]; };
const CREAM: Dye = [255, 238, 214], TIGER: Dye = [232, 84, 34], CORAL: Dye = [255, 116, 92], ROSE: Dye = [255, 176, 160];
/** Flames of caramel over its back, as they are on every nautilus. */
const flames = (u: number, a: number): number => { const at = 17 * u ** 1.6 + 0.30 * Math.sin(2 * a), k = Math.abs(at - Math.round(at)); return smooth(0.30, 0.14, k) * smooth(-0.35, 0.35, Math.cos(a)); };
/** Its head: what looks out of the shell. */
const head: Surface = (u, a) => { const cos = Math.cos(a), r = 0.300 * Math.sin(Math.PI * Math.min(1, 0.10 + 0.90 * u) * 0.62) * capped(u, 0.30, 0.10); return [1 - 0.80 * u, -0.20 + r * cos * (cos > 0 ? 1.05 : 0.90) + 0.03 * u, 0.94 * r * Math.sin(a)]; };
/** The first hunter of the Dark Trench. It sits in its shell as if nobody was at home, and as it winds up it comes out: a hood, and arms like a flower. It is modelled as it looks then. */
const nautilus = (): Form => {
  const form = new Form(), arm = (turn: number, long: number, z: number): Form => form.petal([0.60, -0.26 + 0.02 * turn, z], { way: turn, long, spread: 0.24, foot: 0.030, curl: 0.55 * Math.sign(-turn - 0.55), wave: 0.03, rays: 2, full: 2, hangs: 2, paint: (_, t) => ({ dye: mixed(CORAL, CREAM, t ** 1.5), share: 0.06 }), rows: 14, steps: 12 });
  arm(-0.20, 0.52, -0.10), arm(-0.95, 0.56, -0.12), arm(-1.75, 0.50, -0.10);
  form.skin(150, 40, shell, (u) => 0.33 * OUT * Math.exp(-GROWS * TURNS * (1 - u)), (u, a) => { const lit = flames(u, a); return { dye: mixed(CREAM, TIGER, lit), share: 0.06, milk: 0.44 - 0.16 * lit }; });
  // The whorls lie one over the other: the last one, with the mouth of the shell, before all others.
  form.petal([0.42, 0.05, 0], { way: 1.20, long: 0.52, spread: 1.7, foot: 0.12, full: 3, rays: 7, tongues: 5, wave: 0.02, hangs: 1, paint: (_, t) => ({ dye: mixed(CORAL, CREAM, smooth(0.80, 1, t)), share: 0.06 }), rows: 40, steps: 14 });
  form.skin(40, 36, head, (u) => 0.28 * Math.sin(Math.PI * Math.min(1, 0.1 + u)), (_, a) => ({ dye: mixed(CORAL, ROSE, smooth(0.1, -0.7, Math.cos(a))), share: 0.08, milk: 0.20 + 0.20 * hill(Math.cos(a) + 0.8, 0.5) }));
  arm(0.05, 0.40, 0.14), arm(-0.60, 0.50, 0.17), arm(-1.35, 0.54, 0.16), arm(-2.10, 0.44, 0.13);
  return form.mouth(head, { axis: -0.20, cap: 0.26, wide: 0.50, low: 0.36, up: 0.04, along: 0.08, thin: 0.015, thick: 0.026, rises: 0.6, dye: [255, 200, 180] })
    .eye([0.760, -0.080, -0.215], 0.072, { lid: 0.42 }).eye([0.760, -0.080, 0.215], 0.072, { lid: 0.42 });
};
export const kind: Kind = { make: nautilus, tall: 1.36, shows: 0.32, fans: 0.80, heart: [-0.10, 0.02, 0.26] };
