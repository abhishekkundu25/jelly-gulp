import { Form, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, hill, smooth, spot } from "./blend.ts";

const R = through(0.000, 0.225, 0.335, 0.390, 0.408, 0.404, 0.390, 0.366, 0.338, 0.312, 0.282, 0.226, 0.120);
/** A head like a bun, and a short body below it that ends round. */
const skin: Surface = (u, a) => [1 - 1.12 * u, 1.02 * R(u) * Math.cos(a) + 0.05 * hill(u - 0.35, 0.2), 0.96 * R(u) * Math.sin(a)];
const BAKED: Dye = [196, 108, 44], CRUST: Dye = [146, 70, 26], ICING: Dye = [255, 246, 236], ARMS = 8;
/** Its web: eight arms with silk between them, open like an umbrella that the wind has got hold of. `s` runs round it, `t` out. */
const web = (s: number, t: number): Point => { const a = 2 * Math.PI * s + 0.2, arm = Math.abs(Math.cos(0.5 * ARMS * 2 * Math.PI * s)) ** 0.8, far = (0.62 + 0.38 * arm) * t, r = 0.250 + 0.76 * far ** 0.86; return [0.10 - 0.62 * far ** 1.25 + 0.17 * arm * t ** 5, r * Math.cos(a), 0.92 * r * Math.sin(a)]; };
/** Each arm has a line of icing, and at the hem hangs a drop of it. */
const iced = (s: number, t: number): Paint => { const arm = hill(Math.sin(0.5 * ARMS * 2 * Math.PI * s), 0.26), k = t * 7, lit = arm * smooth(0.44, 0.24, Math.abs(k - Math.round(k))) * smooth(0.06, 0.2, t); return { dye: between(between(BAKED, CRUST, 0.6 * arm), ICING, Math.max(lit, smooth(0.93, 0.99, t))), share: 0.05 }; };
/** The first hunter of the Wreck: a piece of gingerbread like all the others there, until it opens its web. It is modelled with an open one. */
const octopus = (): Form => new Form()
  .veil((s, t) => web(0.5 + 0.5 * s, t), { rays: 8, full: 40, hangs: 0, paint: (s, t) => iced(0.5 + 0.5 * s, t), rows: 64, steps: 18 })
  .skin(84, 64, skin, (u) => R(u), (u, a) => { const wave = 0.44 + 0.030 * Math.sin(8 * a), line = hill(u - wave, 0.026), k = (4 * a) / Math.PI, dots = spot(Math.hypot((u - 0.60) * 1.12, (k - Math.round(k)) * 0.26), 0.050), lit = Math.max(line, dots); return { dye: between(between(BAKED, CRUST, smooth(0.55, 0.85, u)), ICING, lit), share: 0.05, milk: 0.34 + 0.66 * lit, sugar: 0.35 * (1 - lit) }; })
  .veil((s, t) => web(0.5 * s, t), { rays: 8, full: 40, hangs: 0, paint: (s, t) => iced(0.5 * s, t), rows: 64, steps: 18 })
  .mouth((u, a) => skin(Math.max(u, 0.002), a), { fits: true, cap: 0.30, wide: 0.42, low: 0.34, up: -0.10, along: 0.10, thin: 0.020, thick: 0.022, rises: 0.2, dye: [140, 74, 34] })
  .eye([0.780, 0.080, -0.300], 0.056, { lid: 0.36 }).eye([0.780, 0.080, 0.300], 0.056, { lid: 0.36 });
export const kind: Kind = { make: octopus, tall: 0.90, shows: 0.34, fans: 0.74, hides: true, keeps: 0.9, light: [0.40, 0.155, 0.025], heart: [0.52, 0, 0.26] };
