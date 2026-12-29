import { capped, Form, type Dye, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const BOOT: Dye = [150, 176, 255], STEEL: Dye = [214, 236, 250];
/** One skate that somebody has lost: a soft boot with laces of icing on a blade of clear sugar. */
function skate(): Form {
  const form = new Form();
  limb(form, (u): Point => [-0.52 + 1.12 * u, 0.06 + 0.10 * Math.max(0, u - 0.85) * 6 * (u - 0.85) * 6, 0], (u) => 0.040 * capped(u, 0.03, 0.05), { rows: 16, round: 8, paint: () => ({ dye: STEEL, milk: 0.6 }) });
  for (const x of [-0.30, 0.26]) limb(form, (u): Point => [x, 0.07 + 0.16 * u, 0], () => 0.045, { rows: 3, round: 7, paint: () => ({ dye: STEEL, milk: 0.6 }) });
  limb(form, (u): Point => { const w = 1.5 * u; return u < 0.5 ? [0.46 - 1.0 * u, 0.34 + 0.05 * Math.sin(3 * u), 0] : [-0.04 - 0.24 * Math.sin((u - 0.5) * 3.1), 0.38 + 0.62 * ((u - 0.5) * 2) ** 1.2 + 0 * w, 0]; }, (u) => (0.135 + 0.055 * u) * capped(u, 0.14, 0.05), { rows: 24, round: 14, paint: () => ({ dye: BOOT, milk: 0.85 }) });
  limb(form, (u): Point => [-0.28 + 0.20 * Math.cos(2 * Math.PI * u), 1.0 + 0.05 * Math.sin(2 * Math.PI * u), 0.05], () => 0.055, { rows: 18, round: 7, paint: () => ({ ...WHITE, sugar: 0.8 }) });
  for (let i = 0; i < 4; i++) form.string((t) => [-0.16 + 0.06 * i - 0.10 * t + 0.05, 0.84 - 0.125 * i + 0.05 * t, 0.22], 0.020, WHITE, 5);
  return form;
}
export const kind: Kind = { make: skate, tall: 1, shows: 0 };
