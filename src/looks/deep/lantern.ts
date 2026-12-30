import { capped, Form, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const WIDE = through(0.230, 0.300, 0.300, 0.290, 0.370, 0.470, 0.520, 0.515, 0.440, 0.290, 0.150);
const skin: Surface = (u, a) => { const r = WIDE(u) * capped(u, 0.16, 0.10); return [1 - 1.50 * u, r * Math.cos(a), 0.96 * r * Math.sin(a)]; };
const WARM: Dye = [255, 226, 130], GLASS: Dye = [176, 244, 255];
const WING = { long: 0.74, spread: 1.05, foot: 0.03, curl: 0.25, full: 2.6, wave: 0.03, rays: 4, hangs: 1, rows: 14, steps: 5 } as const;
/** The food of Midnight: a small bulb of light with the wings of a butterfly. Clouds of them drift in the dark, and the lure of the angler is one just like them. */
export const kind: Kind = { tall: 1.20, shows: 0.34, make: () => new Form()
  .petal([-0.42, 0, 0], { way: Math.PI, long: 0.30, spread: 1.1, foot: 0.05, wave: 0, rays: 3, tongues: 3, hangs: 0, rows: 12, steps: 4 })
  .petal([0.26, 0.24, -0.14], { ...WING, way: 1.35, out: -0.24 })
  .skin(24, 20, skin, WIDE, (u) => ({ dye: GLASS, share: 0.20 + 0.25 * smooth(0.45, 0.20, u), milk: 0.04 }))
  .lamp([-0.03, -0.01, 0.12], 0.31, WARM, 2)
  .petal([0.16, 0.24, 0.16], { ...WING, way: 2.10, out: 0.22 })
  .eye([0.735, 0.062, -0.210], 0.084).eye([0.690, 0.058, 0.215], 0.092) };
