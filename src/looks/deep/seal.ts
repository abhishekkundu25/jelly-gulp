import { capped, Form, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, hill, smooth, spot } from "./blend.ts";

const HIGH = through(0.120, 0.205, 0.245, 0.240, 0.235, 0.265, 0.310, 0.335, 0.335, 0.310, 0.265, 0.205, 0.145, 0.095, 0.062), DEEP = through(0.140, 0.215, 0.245, 0.235, 0.225, 0.250, 0.290, 0.310, 0.305, 0.275, 0.230, 0.175, 0.120, 0.078, 0.050), LIFT = through(0.120, 0.130, 0.120, 0.090, 0.050, 0.015, -0.010, -0.025, -0.030, -0.030, -0.025, -0.015, 0.000, 0.012, 0.020);
/** A round head held up on a thick soft neck, and a body like a cushion. */
const skin: Surface = (u, a) => { const front = capped(u, 0.12, 0.02); return [1 - 1.62 * u, HIGH(u) * front * Math.cos(a) + LIFT(u), DEEP(u) * front * Math.sin(a)]; };
const SLATE: Dye = [72, 96, 168], FROST: Dye = [226, 240, 255], HOOD: Dye = [120, 150, 255], ROW = { thick: 0.42, paint: { dye: [84, 108, 186] as Dye, share: 0.25, milk: 0.14 } } as const;
/** Its hood: a bubble of its own jelly on nose and forehead. It stands behind the head, and folded it slips into that as a whole. */
const hood: Surface = (u, a) => { const w = Math.PI * u, r = Math.sin(w); return [0.690 + 0.430 * Math.cos(w) * (1 - 0.16 * r * Math.cos(a)), 0.400 + 0.470 * r * Math.cos(a) + 0.060 * r, 0.380 * r * Math.sin(a)]; };
/** The first hunter of Sugar Ice: a seal who thinks a lot of itself, and all of that goes into its hood as it winds up. It is modelled with a full one. */
const seal = (): Form => new Form()
  .leaf([0.18, -0.19, -0.22], { ...ROW, way: -2.35, long: 0.40, wide: 0.085, out: -0.14, curl: -0.5 })
  .leaf([-0.590, 0.03, -0.02], { ...ROW, way: 2.60, long: 0.36, wide: 0.080, out: -0.10, curl: 0.35, hangs: 0 })
  .skin(30, 32, hood, (u) => 0.36 * Math.sin(Math.PI * u), (_, a) => ({ dye: between(HOOD, FROST, 0.8 * hill(Math.cos(3 * a), 0.35)), share: 0.10, milk: 0.10 + 0.22 * hill(Math.cos(3 * a), 0.35), sugar: -1 }), 1)
  .skin(96, 56, skin, DEEP, (u, a) => { const cos = Math.cos(a), belly = smooth(0.0, -0.75, cos); let lit = 0; for (const [x, up, r] of [[0.42, 0.75, 0.050], [0.55, 1.25, 0.060], [0.66, 0.60, 0.045], [0.49, 1.65, 0.034], [0.75, 1.30, 0.040], [0.60, 0.15, 0.040]] as const) lit = Math.max(lit, spot(Math.hypot((u - x) * 1.62, (Math.acos(cos) - up) * 0.30), r)); return { dye: between(SLATE, FROST, Math.max(0.85 * belly, 0.8 * lit)), share: 0.20, milk: 0.08 + 0.34 * belly + 0.30 * lit, sugar: 0.30 * smooth(0.4, 1, cos) * smooth(0.3, 0.5, u) }; })
  .leaf([-0.590, 0.03, 0.02], { ...ROW, way: 3.60, long: 0.38, wide: 0.085, out: 0.12, curl: -0.40, hangs: 0 })
  .leaf([0.18, -0.19, 0.24], { ...ROW, way: -2.45, long: 0.48, wide: 0.100, out: 0.16, curl: -0.55 })
  .mouth(skin, { fits: true, axis: 0.12, cap: 0.085, wide: 0.62, low: 0.46, up: 0.16, along: 0.066, thin: 0.018, thick: 0.02, rises: 0.15, dye: [112, 122, 206] })
  .eye([0.835, 0.185, -0.215], 0.046, { lid: 0.34 }).eye([0.835, 0.185, 0.215], 0.046, { lid: 0.34 });
export const kind: Kind = { make: seal, tall: 0.72, shows: 0.30, fans: 0.80, heart: [0.10, -0.02, 0.26] };
