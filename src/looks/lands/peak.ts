import { Form, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** A mountain under water, far away: 1 high and well over twice as wide. */
const skin: Surface = (u, a) => { const r = 1.25 * u ** 0.86, c = Math.cos(a), s = Math.sin(a), ridge = 1 + 0.10 * Math.sin(5 * a + 1) * u + 0.05 * Math.sin(11 * a); return [r * c * ridge + 0.10 * (1 - u), 1 - 1.12 * u ** 1.5 + 0.03 * Math.sin(11 * u) * u, 0.5 * r * s]; };
export const kind: Kind = { make: () => new Form().skin(26, 40, skin, () => 0.4), tall: 1, shows: 0 };
