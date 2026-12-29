import { Form, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { between, smooth } from "./blend.ts";

/** A coin: `a` runs round it, and `u` over it from the middle of the far side past its rim to that of the near one. */
const skin: Surface = (u, a) => { const way = Math.PI * u, r = Math.sin(way) ** 0.42 * (1 + 0.022 * Math.cos(16 * a) * smooth(0.75, 1, Math.sin(way))), thick = 0.17 * (1 - 0.30 * smooth(0.86, 0.62, r) * smooth(0.0, 0.2, r)); return [0.28 + 0.62 * r * Math.sin(a), 0.62 * r * Math.cos(a), -thick * Math.cos(way)]; };
const GOLD: Dye = [255, 158, 16], CREAM: Dye = [255, 236, 170], FIN = { paint: { dye: [255, 206, 96] as Dye, share: 0.12 }, wave: 0, rays: 2, rows: 9, steps: 4 } as const;
/** Chocolate money from the wreck that has learned to swim: golden, with a broad rim, and fins much too small. */
const coin = (): Form => new Form()
  .petal([-0.30, 0.03, 0], { ...FIN, way: 2.55, long: 0.42, spread: 0.60, foot: 0.04, hangs: 0 }).petal([-0.30, -0.03, 0], { ...FIN, way: -2.55, long: 0.42, spread: 0.60, foot: 0.04, hangs: 0 })
  .petal([0.24, 0.60, 0], { ...FIN, way: 2.00, long: 0.22, spread: 0.9, foot: 0.10 })
  .skin(18, 32, skin, (u) => 0.17 * Math.sin(Math.PI * u), (u) => { const r = Math.sin(Math.PI * u) ** 0.42, rim = smooth(0.80, 0.90, r); return { dye: between(GOLD, CREAM, 0.8 * rim), share: 0.10, milk: 0.10 + 0.40 * rim }; })
  .petal([0.22, -0.14, 0.17], { ...FIN, way: 2.95, long: 0.24, spread: 1.3, foot: 0.02, out: 0.08, hangs: 2 })
  .eye([0.60, 0.12, -0.30], 0.084).eye([0.60, 0.12, 0.30], 0.084);
export const kind: Kind = { make: coin, tall: 1.24, shows: 0.30 };
