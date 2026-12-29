import { capped, Form, through, type Dye, type Paint, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { along, between, hill, round, smooth, spot } from "./blend.ts";

const HIGH = through(0.110, 0.165, 0.190, 0.185, 0.160, 0.160, 0.180, 0.190, 0.170, 0.128, 0.088, 0.062, 0.046, 0.034, 0.024), DEEP = through(0.170, 0.245, 0.275, 0.260, 0.200, 0.180, 0.190, 0.190, 0.175, 0.145, 0.105, 0.070, 0.048, 0.034, 0.024);
/** A broad flat head, a soft neck and a body that ends in a long tail. */
const skin: Surface = (u, a) => { const front = capped(u, 0.10, 0.02); return [1 - 1.80 * u, HIGH(u) * front * Math.cos(a) + 0.03 * hill(u - 0.10, 0.08), DEEP(u) * front * Math.sin(a)]; };
const DUSK: Dye = [92, 60, 160], ROSE: Dye = [255, 158, 196], GILL: Dye = [255, 84, 150], LIGHT: Dye = [255, 226, 236];
/** A feather of a gill: a dark quill with light at its rim. */
const gill = (_: number, out: number): Paint => ({ dye: between(GILL, LIGHT, smooth(0.45, 0.95, out)), share: 0.10 });
/** The first hunter of the Soda Springs: a newt with a kind face and a collar of soft gills, which it flares as it winds up. It is modelled with a flared one. */
const newt = (): Form => {
  const form = new Form(), leg = { thick: 0.7, paint: { dye: DUSK, share: 0.35, milk: 0.15 } } as const, back = (s: number) => { const [x, y] = skin(0.46 + 0.53 * s, 0); return [x, 0.92 * y] as const; }, below = (s: number) => { const [x, y] = skin(0.66 + 0.33 * s, Math.PI); return [x, 0.92 * y] as const; };
  form.veil(along(back, (s) => 2.0 + 0.9 * s, (s) => 0.105 * round(s, 2.6) * (0.75 + 0.5 * s)), { rays: 7, full: 2.6, hangs: 0, paint: { dye: ROSE, share: 0.30 }, rows: 44, steps: 7 })
    .veil(along(below, (s) => -2.1 - 0.8 * s, (s) => 0.085 * round(s, 2.6)), { rays: 5, full: 2.6, hangs: 0, paint: { dye: ROSE, share: 0.30 }, rows: 30, steps: 6 })
    .leaf([0.30, -0.02, -0.11], { ...leg, way: -1.85, long: 0.34, wide: 0.060, out: -0.08, curl: 0.4 }).leaf([-0.16, -0.02, -0.09], { ...leg, way: -2.05, long: 0.32, wide: 0.056, out: -0.07, curl: 0.4 });
  // Eight plumes stand around its neck. Those of the far side lie behind its head, the others before it.
  const plume = (a: number): void => { const up = Math.cos(a), out = Math.sin(a); form.petal([0.50, 0.150 * up + 0.01, 0.215 * out], { way: up > 0 ? 1.46 + 0.30 * Math.abs(out) : -1.46 - 0.30 * Math.abs(out), long: 0.30 + 0.38 * Math.abs(up), spread: 0.62, foot: 0.030, out: 0.42 * out, curl: 0.16 * Math.sign(up), full: 2, rays: 5, tongues: 3, wave: 0.02, hangs: out > 0.3 ? 2 : 1, paint: gill, rows: 18, steps: 12 }); };
  for (const a of [-0.25, 0.55, -1.05, Math.PI + 0.25, Math.PI + 1.0]) plume(a);
  form.skin(100, 52, skin, DEEP, (u, a) => { const cos = Math.cos(a), belly = smooth(-0.1, -0.8, cos), k = (u - 0.30) / 0.085, lit = spot(Math.hypot((k - Math.round(k)) * 0.15, (Math.acos(cos) - 0.95) * 0.17), 0.030) * smooth(0.24, 0.32, u) * smooth(0.95, 0.85, u); return { dye: between(between(DUSK, ROSE, belly), LIGHT, lit), share: 0.45 * (1 - lit) * (1 - belly), milk: 0.08 + 0.30 * belly + 0.45 * lit }; });
  for (const a of [Math.PI - 0.75, 0.75]) plume(a);
  return form.leaf([0.28, -0.03, 0.150], { ...leg, way: -1.95, long: 0.36, wide: 0.066, out: 0.07, curl: 0.4 }).leaf([-0.17, -0.03, 0.125], { ...leg, way: -2.15, long: 0.33, wide: 0.060, out: 0.06, curl: 0.4 })
    .mouth(skin, { fits: true, axis: 0.02, cap: 0.10, wide: 0.92, low: 0.34, up: 0.18, along: 0.06, thin: 0.016, thick: 0.016, rises: 0.15, dye: [255, 196, 214] })
    .eye([0.800, 0.115, -0.225], 0.040, { lid: 0.30 }).eye([0.800, 0.115, 0.225], 0.040, { lid: 0.30 });
};
export const kind: Kind = { make: newt, tall: 0.62, shows: 0.34, fans: 0.62, heart: [0.18, 0, 0.18] };
