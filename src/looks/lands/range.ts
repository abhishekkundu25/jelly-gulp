import { Form, smooth } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { RANGE } from "../../seas/lands.ts";

/** Its tops and its valleys, from one end to the other, all round. It is as high at both ends and level there, so that one goes on in the next, mirrored or not. */
const LINE = [[0, 0.44], [0.11, 0.80], [0.21, 0.52], [0.33, 1], [0.46, 0.48], [0.56, 0.72], [0.65, 0.54], [0.81, 0.92], [1, 0.44]] as const;
function highAt(u: number): number {
  // Beyond its ends it sinks behind the next one: as a new sea grows it is only a range that ends.
  if (u < 0 || u > 1) return 0.44 - 0.62 * smooth(0, 0.13, u < 0 ? -u : u - 1);
  const i = Math.max(1, LINE.findIndex(([at]) => at >= u)), [from, low] = LINE[i - 1]!, [to, high] = LINE[i]!;
  return low + (high - low) * (0.5 - 0.5 * Math.cos((Math.PI * (u - from)) / (to - from)));
}
/** Mountains under water far away, that run into each other in round valleys: 1 high, `RANGE` long, and the lower the more water lies before them. */
function range(): Form {
  const form = new Form(), MANY = 150, FOOT = -0.2, point = (x: number, y: number, front: number): void => { form.position.push(x, y, 0), form.normal.push(0, Math.sqrt(1 - front * front), front), form.colour.push(255, 255, 255, 255), form.place.push(2 + 0.62 * Math.max(0, 1 - y), 0, 0, 0), form.loose.push(0, 0); };
  for (let i = 0; i <= MANY; i++) {
    const u = -0.13 + (1.26 * i) / MANY, x = RANGE * (u - 0.5), top = Math.max(FOOT + 0.03, highAt(u));
    // Its edge is soft, as those of all that is far.
    point(x, top, 0.02), point(x, top - 0.018, 1), point(x, FOOT, 1);
    if (i < MANY) for (const k of [0, 1]) { const a = 3 * i + k; form.index.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); }
  }
  return form;
}
export const kind: Kind = { make: range, tall: 1, shows: 0 };
