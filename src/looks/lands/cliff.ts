import { Form, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** A wall that goes up beyond all that one sees: 1 high, with ledges to both sides, far apart below and nearer above. */
const skin: Surface = (u, a) => { const y = 1.04 * u - 0.02, c = Math.cos(a), out = 0.17 + 0.05 * (1 - u) + 0.030 * Math.sin(9 * y + (c > 0 ? 0 : 2)) + 0.022 * Math.sin(23 * y + (c > 0 ? 1 : 4)) + 0.010 * Math.sin(51 * y); return [out * Math.sign(c) * Math.abs(c) ** 0.6, y, 0.2 * Math.sin(a)]; };
export const kind: Kind = { make: () => new Form().skin(90, 24, skin, () => 0.2, () => ({ milk: 0.5 })), tall: 1, shows: 0 };
