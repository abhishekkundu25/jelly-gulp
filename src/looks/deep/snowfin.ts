import { capped, Form, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { smooth } from "./blend.ts";

/** A clear drop of ice with a frosted back. */
const skin: Surface = (u, a) => { const r = Math.sin(Math.PI * (0.06 + 0.90 * u) ** 0.86) * capped(u, 0.10); return [1 - 1.30 * u, 0.330 * r * Math.cos(a), 0.200 * r * Math.sin(a)]; };
const ICE: Dye = [214, 242, 255], SNOW = { paint: { dye: [240, 250, 255] as Dye, share: 0.30 }, wave: 0, rays: 1, full: 2, rows: 9, steps: 4 } as const;
/** A flake of snow that swims: its six fins stand around it as the arms of one do. Very cheap, for shoals below the ice. */
const snowfin = (): Form => new Form()
  .petal([-0.22, 0.02, 0], { ...SNOW, way: 2.50, long: 0.60, spread: 0.62, foot: 0.03, hangs: 0 }).petal([-0.22, -0.02, 0], { ...SNOW, way: -2.50, long: 0.60, spread: 0.62, foot: 0.03, hangs: 0 }).petal([-0.24, 0, 0], { ...SNOW, way: Math.PI, long: 0.56, spread: 0.40, foot: 0.02, hangs: 0 })
  .petal([0.24, 0.24, 0], { ...SNOW, way: 1.72, long: 0.50, spread: 0.60, foot: 0.05 }).petal([0.24, -0.24, 0], { ...SNOW, way: -1.72, long: 0.50, spread: 0.60, foot: 0.05 })
  .skin(20, 18, skin, (u) => 0.2 * Math.sin(Math.PI * u), (_, a) => ({ dye: ICE, share: 0.55, milk: 0.30 * smooth(0.2, 0.9, Math.cos(a)), sugar: 0.5 * smooth(0.2, 0.9, Math.cos(a)) }))
  .eye([0.64, 0.05, -0.245], 0.074).eye([0.64, 0.05, 0.245], 0.074);
export const kind: Kind = { make: snowfin, tall: 0.86, shows: 0.24 };
