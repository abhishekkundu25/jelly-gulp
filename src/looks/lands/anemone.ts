import { capped, Form, type Paint } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const FOOT: Paint = { milk: 0.75 }, TIP: Paint = { dye: [255, 248, 236], share: 0.25, milk: 0.95 };
/** A cushion of soft arms, each with a pale round tip, that go with the water. */
function anemone(): Form {
  const form = new Form(), COUNT = 19;
  form.skin(12, 20, (u, a) => { const r = 0.36 * capped(u, 0.55) * (1 + 0.10 * u); return [r * Math.cos(a), 0.36 - 0.50 * u ** 1.4, 0.7 * r * Math.sin(a)]; }, () => 0.2, () => FOOT);
  for (let i = 0; i < COUNT; i++) {
    const k = (i * 7) % COUNT, a = (2.5 * (k - 0.5 * (COUNT - 1))) / COUNT, z = 0.10 * Math.sin(2.4 * i), long = 0.62 - 0.10 * Math.abs(a) + 0.09 * Math.sin(5 * i);
    limb(form, (u) => [0.24 * Math.sin(a) + long * u * Math.sin(a * (0.7 + 0.5 * u)), 0.28 + long * u * Math.cos(a * (0.7 + 0.5 * u)), z * (1 + u)], (u) => 0.040 * (1 - 0.25 * u) * (1 + 0.55 * Math.exp(-(((u - 0.93) / 0.07) ** 2))) * capped(u, 1e-3, 0.09), { rows: 11, round: 7, paint: (u) => (u > 0.84 ? TIP : FOOT) });
  }
  return form;
}
export const kind: Kind = { make: anemone, tall: 1, shows: 0 };
