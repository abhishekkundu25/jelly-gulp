import { capped, Form, hill, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.105, 0.140, 0.150, 0.130, 0.100, 0.100, 0.150, 0.190, 0.200, 0.190, 0.165, 0.120, 0.070, 0.030), LIFT = through(0.000, 0.010, 0.015, 0.005, -0.015, -0.045, -0.070, -0.090, -0.100, -0.100, -0.095, -0.085, -0.080, -0.085);
/** Head, neck and belly: what looks out of its shell. */
const skin: Surface = (u, a) => { const front = capped(u, 0.075, 0.04); return [1 - 1.78 * u, HIGH(u) * front * Math.cos(a) + LIFT(u), 1.02 * HIGH(u) * front * Math.sin(a) * (1 + 0.9 * hill(u - 0.62, 0.22))]; };
const MIDDLE = -0.10, WIDE = 0.570, TALL = 0.600;
/** Where its shields are on the dome, as on a ball: a row over the top, one on each side between them, and small ones above the brim. */
const SHIELDS = [[0, 5, 0.15], [0.92, 4, 0.235], [-0.92, 4, 0.235], [1.40, 5, 0.13], [-1.40, 5, 0.13]].flatMap(([a, many, first]) => Array.from({ length: many! }, (_, i) => { const u = Math.PI * (first! + ((1 - 2 * first!) * i) / (many! - 1)); return [Math.cos(u), Math.sin(u) * Math.cos(a!), Math.sin(u) * Math.sin(a!)] as const; }));
/** How much light a place of the dome has: much in the middle of a shield, none between two. */
const light = (u: number, a: number): number => {
  const x = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u), y = r * Math.cos(a), z = r * Math.sin(a);
  let one = 9, two = 9;
  for (const [p, q, s] of SHIELDS) { const d = Math.hypot(x - p, y - q, z - s); if (d < one) two = one, one = d; else if (d < two) two = d; }
  return smooth(0.03, 0.26, two - one) * smooth(0.12, 0.26, y);
};
/** The dome: high, a little higher behind its neck, with a soft round brim. Its foot is nearly flat. */
const dome: Surface = (u, a) => {
  const x = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u), up = Math.cos(a), y = r * up, wide = WIDE + 0.050 * hill(y - 0.01, 0.17), high = y > 0 ? TALL * (1 + 0.10 * x) * y : 0.13 * y;
  return [MIDDLE + wide * x, -0.115 + high, 0.86 * r * Math.sin(a) * wide];
};
const JADE: Dye = [34, 205, 104], MOSS: Dye = [84, 190, 48], LIGHT: Dye = [255, 226, 104], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
const ROW = { thick: 0.42, paint: { dye: JADE, share: 0.08, milk: 0.34 } } as const;
/** The giant of the Kelp Forest: an old turtle who carries a dome of jelly, with shields that light has gathered in. */
export const turtle = (): Form => new Form()
  .leaf([0.36, -0.17, -0.30], { ...ROW, way: -2.05, long: 0.58, wide: 0.105, out: -0.16, curl: -0.65 }).leaf([-0.46, -0.16, -0.24], { ...ROW, way: -2.55, long: 0.32, wide: 0.080, out: -0.10, curl: -0.4 })
  .leaf([-0.60, -0.150, 0], { ...ROW, way: 3.24, long: 0.34, wide: 0.058, curl: -0.30, thick: 0.8, hangs: 0 })
  .skin(90, 40, skin, HIGH, (_, a) => { const belly = smooth(-0.1, -0.8, Math.cos(a)); return { dye: between(JADE, LIGHT, 0.55 * belly), share: 0.08, milk: 0.24 + 0.26 * belly }; })
  .skin(110, 110, dome, (u) => 0.40 * Math.sin(Math.PI * u) + 0.03, (u, a) => { const lit = light(u, a), rim = hill(Math.sin(Math.PI * u) * Math.cos(a) - 0.01, 0.10); return { dye: between(MOSS, LIGHT, Math.max(lit, 0.6 * rim)), share: 0.12, milk: 0.08 + 0.50 * lit + 0.30 * rim }; })
  .leaf([-0.44, -0.17, 0.27], { ...ROW, way: -2.50, long: 0.36, wide: 0.090, out: 0.10, curl: -0.4 }).leaf([0.36, -0.18, 0.33], { ...ROW, way: -2.20, long: 0.66, wide: 0.120, out: 0.18, curl: -0.70 })
  .mouth(skin, { cap: 0.14, wide: 0.66, low: 0.42, up: 0.22, along: 0.026, thin: 0.017, thick: 0.022, rises: 0.60, dye: [255, 246, 190] })
  .eye([0.865, 0.055, -0.180], 0.046, { lid: 0.22 }).eye([0.865, 0.055, 0.180], 0.046, { lid: 0.22 });
export const kind: Kind = { make: turtle, tall: 0.95, shows: 0.26, keeps: 0.85, shines: true, light: [0.30, 0.56, 0.12], heart: [-0.08, 0.10, 0.26] };
