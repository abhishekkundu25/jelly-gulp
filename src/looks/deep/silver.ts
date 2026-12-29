import { capped, Form, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.120, 0.185, 0.225, 0.240, 0.235, 0.210, 0.170, 0.120, 0.075, 0.048), DEEP = through(0.080, 0.115, 0.135, 0.140, 0.135, 0.120, 0.095, 0.065, 0.040, 0.026);
/** Its sides are nearly flat, so all of one flashes at once as it turns. */
const skin: Surface = (u, a) => { const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.13); return [1 - 1.52 * u, HIGH(u) * front * Math.sign(cos) * Math.abs(cos) ** 0.88 * (cos < 0 ? 1.12 : 0.92), DEEP(u) * front * Math.sign(sin) * Math.abs(sin) ** 0.62]; };
const SHINE: Dye = [236, 248, 255];
/** One of very many: a slip of light. A shoal of them turns as one, and flashes. */
export const silver = (): Form => new Form()
  .petal([-0.48, 0.02, 0], { way: 2.52, long: 0.50, spread: 0.36, foot: 0.03, curl: 0.12, wave: 0, rays: 3, hangs: 0, rows: 10, steps: 4 })
  .petal([-0.48, -0.02, 0], { way: -2.52, long: 0.50, spread: 0.36, foot: 0.03, curl: -0.12, wave: 0, rays: 3, hangs: 0, rows: 10, steps: 4 })
  .petal([0.06, 0.155, 0], { way: 2.10, long: 0.22, spread: 0.3, foot: 0.09, curl: 0.5, wave: 0, rays: 3, rows: 10, steps: 4 })
  .skin(26, 20, skin, DEEP, (_, a) => ({ dye: SHINE, share: 0.35 + 0.65 * smooth(0.25, 0.75, Math.abs(Math.cos(a))) * (Math.cos(a) > 0 ? 1 : 0.4), milk: 0.55 * smooth(0.45, 0.05, Math.abs(Math.cos(a) - 0.08)) }))
  .eye([0.785, 0.045, -0.165], 0.050).eye([0.785, 0.045, 0.165], 0.050);
export const kind: Kind = { make: silver, tall: 0.48, shows: 0.24 };
