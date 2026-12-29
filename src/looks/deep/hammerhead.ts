import { capped, Form, through, type Dye, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, smooth, spot } from "./blend.ts";

const HIGH = through(0.085, 0.120, 0.146, 0.166, 0.176, 0.176, 0.168, 0.152, 0.130, 0.104, 0.078, 0.058, 0.046), DEEP = through(0.110, 0.140, 0.158, 0.168, 0.170, 0.164, 0.150, 0.130, 0.106, 0.080, 0.056, 0.040, 0.030);
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.10, 0.03); return [1 - 1.58 * u, HIGH(u) * front * cos * (cos < 0 ? 0.85 : 1.05) + 0.03 * smooth(0.70, 1, u), DEEP(u) * front * Math.sin(a)]; };
/** One sees its head from above: so far that is tipped to whoever looks. */
const TIPS = 0.95, C = Math.cos(TIPS), S = Math.sin(TIPS), tipped = (x: number, side: number, up: number): Point => [x, up * C - side * S, side * C + up * S], REACH = 0.42;
/** The hammer, one skin from its far end to its near one: a soft bar that is bowed back a little, and round at both ends. */
const hammer: Surface = (u, a) => { const v = 2 * u - 1, w = Math.abs(v), end = Math.sqrt(Math.max(0, 1 - Math.max(0, (w - 0.80) / 0.20) ** 2)), long = (0.125 + 0.030 * smooth(0.55, 0.95, w)) * end, x = 0.900 - 0.13 * v * v; return tipped(x + long * Math.cos(a), REACH * v, 0.066 * end * (1 - 0.25 * w) * Math.sin(a)); };
const SLATE: Dye = [70, 122, 206], PALE: Dye = [224, 236, 255], LAMP: Dye = [150, 210, 255], FIN = { dye: [110, 146, 196] as Dye, share: 0.18 } as const, PAINT = (up: number) => ({ dye: between(SLATE, PALE, up), share: 0.14, milk: 0.06 + 0.34 * up });
/** The great hunter of the Open Blue: nobody else carries a head like that. Its lights fill from tail to head as it winds up. */
const hammerhead = (): Form => {
  const form = new Form()
    .petal([-0.560, 0.060, 0], { way: 2.05, long: 0.56, spread: 0.40, foot: 0.045, curl: 0.36, wave: 0.02, rays: 5, hangs: 0, paint: FIN, rows: 26, steps: 12 })
    .petal([-0.560, 0.010, 0], { way: -2.20, long: 0.32, spread: 0.45, foot: 0.040, curl: -0.36, wave: 0.02, rays: 4, hangs: 0, paint: FIN, rows: 22, steps: 9 })
    .petal([0.170, 0.150, 0], { way: 1.85, long: 0.50, spread: 0.36, foot: 0.080, curl: 0.55, wave: 0.01, rays: 5, paint: FIN, rows: 28, steps: 12 })
    .petal([-0.290, -0.080, 0], { way: -2.25, long: 0.17, spread: 0.5, foot: 0.045, curl: -0.4, wave: 0, rays: 3, paint: FIN, rows: 16, steps: 6 })
    .petal([0.330, -0.085, -0.13], { way: -2.25, long: 0.36, spread: 0.5, foot: 0.045, out: -0.15, curl: -0.4, hangs: 2, rays: 4, paint: FIN, rows: 18, steps: 8 })
    .skin(100, 48, skin, DEEP, (_, a) => PAINT(smooth(0.0, -0.6, Math.cos(a))));
  for (let i = 0; i < 9; i++) { const t = i / 8; form.lamp(skin(0.84 - 0.56 * t, 1.34), 0.012 + 0.008 * t, LAMP, -(0.08 + 0.90 * t)); }
  form.skin(56, 28, hammer, () => 0.075, (u, a) => PAINT(0.55 * spot(Math.abs(Math.abs(2 * u - 1) - 0.55), 0.16) * smooth(-0.2, 0.6, Math.sin(a))), { as: 2, much: () => 0.02 });
  return form.petal([0.330, -0.085, 0.145], { way: -2.30, long: 0.42, spread: 0.55, foot: 0.045, out: 0.16, curl: -0.42, hangs: 2, rays: 4, isLeaf: true, paint: FIN, rows: 22, steps: 9 })
    .mouth(skin, { fits: true, cap: 0.090, wide: 0.72, low: 0.72, up: 0.14, along: 0.060, thin: 0.013, thick: 0.014, rises: 0.10, dye: [92, 120, 176] })
    .eye(tipped(0.815, -0.405, 0.030), 0.036, { lid: 0.34 }).eye(tipped(0.815, 0.405, 0.030), 0.036, { lid: 0.34 });
};
export const kind: Kind = { make: hammerhead, tall: 0.58, shows: 0.16, night: [3.9, 3.1, 2.2], light: [0.35, 0.55, 0.95], heart: [0.24, 0, 0.16] };
