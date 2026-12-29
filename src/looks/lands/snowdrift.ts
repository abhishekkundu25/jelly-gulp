import { Form } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** Drifts of sugar snow, one behind the other, soft and round as whipped cream. 1 high and nearly four times as wide. */
function snowdrift(): Form {
  const form = new Form();
  for (const [x, wide, high, z] of [[0.62, 1.30, 1.0, -0.2], [-0.70, 1.20, 0.72, -0.1], [0.15, 1.55, 0.50, 0]] as const) form.skin(26, 16, (u, a) => { const k = 1 - 2 * u, ends = (1 - k * k) ** 1.3, c = Math.cos(a); return [x + wide * k + 0.16 * wide * ends, -0.1 + ends * (high + 0.1) * Math.max(0, c) - 0.1 * ends * Math.max(0, -c), z + 0.3 * ends * Math.sin(a)]; }, () => 0.2, () => ({ dye: [250, 253, 255], milk: 1, sugar: 0.8 }));
  return form;
}
export const kind: Kind = { make: snowdrift, tall: 1, shows: 0 };
