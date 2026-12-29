import { capped, Form, hill, smooth, through, type Dye, type Surface } from "./form.ts";

const HIGH = through(0.105, 0.140, 0.150, 0.130, 0.100, 0.100, 0.150, 0.190, 0.200, 0.190, 0.165, 0.120, 0.070, 0.030), LIFT = through(0.000, 0.010, 0.015, 0.005, -0.015, -0.045, -0.070, -0.090, -0.100, -0.100, -0.095, -0.085, -0.080, -0.085);
/** Head, neck and belly: what looks out of its shell. */
const skin: Surface = (u, a) => { const front = capped(u, 0.075, 0.04); return [1 - 1.78 * u, HIGH(u) * front * Math.cos(a) + LIFT(u), 1.02 * HIGH(u) * front * Math.sin(a) * (1 + 0.9 * hill(u - 0.62, 0.22))]; };
const MIDDLE = -0.10, WIDE = 0.560, TALL = 0.600;
/** Shields in a net of six-cornered ones, as they lie on the dome: how near a place is to the seam between two. */
function seam(x: number, z: number): number {
  let one = 9, two = 9;
  const S = 0.235, k = Math.sqrt(3) / 2;
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(x - S * (i + 0.5 * (j & 1)), z - S * k * j); if (d < one) two = one, one = d; else if (d < two) two = d; }
  return (two - one) / S;
}
/** The dome: high, a little higher behind its neck, with a soft brim around it. Its foot is nearly flat. */
const dome: Surface = (u, a) => {
  // From the brim ahead over the top to the brim behind, and round below.
  const x = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u), up = Math.cos(a), out = Math.sin(a), high = up > 0 ? TALL * (1 + 0.10 * x) * up ** 0.92 : 0.115 * up, brim = 0.075 * hill(up - 0.02, 0.13);
  const groove = up > 0.10 ? 0.030 * smooth(0.10, 0.30, up) * smooth(0.13, 0.0, seam(x, r * out)) : 0;
  return [MIDDLE + (WIDE + brim) * x, -0.115 + r * high * (1 - groove), 0.86 * r * out * (WIDE + brim) * (1 - groove)];
};
const LIGHT: Dye = [255, 240, 150], ROW = { thick: 0.42, paint: { dye: [214, 255, 190] as Dye, share: 0.75 } } as const;
/** The giant of the Kelp Forest: an old turtle who carries a dome of jelly, with shields that light has gathered in. */
export const turtle = (): Form => new Form()
  .leaf([0.36, -0.17, -0.30], { ...ROW, way: -2.05, long: 0.58, wide: 0.105, out: -0.16, curl: -0.65 }).leaf([-0.46, -0.16, -0.24], { ...ROW, way: -2.55, long: 0.32, wide: 0.080, out: -0.10, curl: -0.4 })
  .skin(90, 40, skin, HIGH, (_, a) => ({ milk: 0.22 * smooth(-0.1, -0.8, Math.cos(a)) }))
  .skin(96, 96, dome, (u) => 0.40 * Math.sin(Math.PI * u) + 0.03, (u, a) => { const x = Math.cos(Math.PI * u), up = Math.cos(a), at = seam(x, Math.sin(Math.PI * u) * Math.sin(a)), lit = up > 0.10 ? smooth(0.30, 0.85, at) * smooth(0.10, 0.30, up) : 0; return { dye: LIGHT, share: 1 - 0.70 * lit, milk: 0.34 * lit + 0.30 * hill(up - 0.02, 0.10) }; })
  .leaf([-0.44, -0.17, 0.27], { ...ROW, way: -2.50, long: 0.36, wide: 0.090, out: 0.10, curl: -0.4 }).leaf([0.36, -0.18, 0.33], { ...ROW, way: -2.20, long: 0.66, wide: 0.120, out: 0.18, curl: -0.70 })
  .mouth(skin, { cap: 0.17, wide: 0.80, low: 0.40, up: 0.20, along: 0.026, thin: 0.014, thick: 0.022, rises: 0.60, dye: [214, 255, 214] })
  .eye([0.880, 0.055, -0.095], 0.040, { lid: 0.24 }).eye([0.860, 0.050, 0.120], 0.046, { lid: 0.24 });
