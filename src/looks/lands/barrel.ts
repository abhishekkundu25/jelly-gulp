import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { turned } from "./lathe.ts";

const HOOP: Dye = [120, 62, 38], STAVE: Dye = [222, 128, 58];
/** A barrel of gingerbread with hoops of licorice, askew in the ground. */
const barrel = (): Form => turned(new Form(), (u) => { const y = 1 - 1.06 * u; return [0.30 + 0.13 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.02))), y - 0.02]; }, { lies: 0.30, rows: 26, round: 26, paint: (u, a) => ({ dye: [0.10, 0.34, 0.68, 0.92].some((at) => Math.abs(u - at) < 0.028) ? HOOP : STAVE, milk: 0.85, sugar: Math.cos(13 * a) > 0.9 ? 0.4 : 0.15 }) });
export const kind: Kind = { make: barrel, tall: 1, shows: 0 };
