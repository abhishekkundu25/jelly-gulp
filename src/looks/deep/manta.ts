import { Form, hill, smooth, type Dye, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** One sees it a little from above: so far its wings are tipped to whoever looks. */
const TIPS = 0.66, C = Math.cos(TIPS), S = Math.sin(TIPS), REACH = 0.95;
/** A place on it as it would lie flat: ahead, to its side (towards whoever looks), and up. */
const tipped = (x: number, side: number, up: number): Point => [x, up * C - side * S, side * C + up * S];
/** From wing to wing it is one skin: `u` runs from the tip of the far one to that of the near one, `a` round it from its front over the top to its rear. */
const across = (u: number): number => 2 * u - 1;
const lead = (w: number): number => 0.80 - 0.16 * smooth(0.10, 0.32, w) - 0.62 * w ** 2.3, rear = (w: number): number => -0.42 + 0.62 * w - 0.94 * w ** 2.6;
const skin: Surface = (u, a) => {
  const v = across(u), w = Math.abs(v), end = Math.sqrt(Math.max(0, 1 - Math.max(0, (w - 0.90) / 0.10) ** 2)), front = lead(w), half = 0.5 * (front - Math.min(rear(w), front)) * end, cos = Math.cos(a);
  // In its middle it is as round as a drop, and out there as thin as a leaf.
  const thick = (0.045 * (1 - 0.6 * w) * (0.6 + 0.4 * cos) + 0.120 * hill(w, 0.20) * (0.75 + 0.25 * cos)) * end;
  return tipped(0.5 * (front + Math.min(rear(w), front)) + half * cos, REACH * v, 0.20 * w ** 2.2 + thick * Math.sin(a));
};
const NIGHT: Dye = [44, 22, 190], VIOLET: Dye = [128, 40, 232], SPOT: Dye = [170, 250, 255], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
/** Two rows of lights that follow the front of each wing, smaller and smaller, as it looks from above and from below. */
const spots = (u: number, a: number): number => {
  const w = Math.abs(across(u)), [x] = skin(u, a);
  let most = 0;
  for (let k = 0; k < 6; k++) { const at = 0.24 + 0.115 * k; for (const [back, size] of [[0.13, 0.044 - 0.004 * k], [0.29 - 0.018 * k, 0.031 - 0.0025 * k]] as const) most = Math.max(most, smooth(1.3, 0.6, Math.hypot(REACH * (w - at), x - lead(at) + back) / size)); }
  return most;
};
/** One of the two soft lobes at its mouth. */
const lobe = (form: Form, side: number): Form => form.leaf(tipped(0.72, 0.150 * side, 0.0), { way: -0.10 - 0.16 * side, long: 0.30, wide: 0.052, out: 0.04 * side, curl: -0.45, thick: 0.6, hangs: 2, paint: { dye: VIOLET, share: 0.08, milk: 0.2 } });
/** The giant of the Night Sea: a manta of blackcurrant jelly that flies. Lights run out along its wings. */
export function manta(): Form {
  const form = new Form().leaf(tipped(-0.36, 0, 0.01), { way: Math.PI, long: 0.66, wide: 0.030, thick: 1, hangs: 0, paint: { dye: NIGHT, share: 0.08, milk: 0.1 } });
  lobe(form, -1).skin(150, 56, skin, (u) => 0.045 + 0.12 * hill(across(u), 0.20), (u, a) => { const lit = spots(u, a), w = Math.abs(across(u)); return { dye: between(between(NIGHT, VIOLET, smooth(0.2, 1, w)), SPOT, lit), share: 0.06, milk: 0.03 + 0.85 * lit }; }, { as: 2, much: (u) => smooth(0.20, 1.05, Math.abs(across(u))) });
  return lobe(form, 1).string((t) => { const s = 2 * t - 1; return tipped(0.795 - 0.05 * s * s, 0.095 * s, 0.012 - 0.040 * (1 - s * s)); }, 0.012, { dye: [214, 226, 255], share: 0, milk: 0.5 }, 16, 1)
    .eye(tipped(0.665, -0.190, 0.070), 0.040).eye(tipped(0.665, 0.190, 0.070), 0.040);
}
export const kind: Kind = { make: manta, tall: 1.05, shows: 0.16, keeps: 0.85, shines: true, light: [0.16, 0.05, 0.62], heart: [0.36, 0, 0.14] };
