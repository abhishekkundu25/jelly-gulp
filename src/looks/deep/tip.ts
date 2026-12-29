import type { Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { armOn, BITE, thick } from "./arm.ts";

/** The last piece of an arm, rolled up like a snail of licorice: `t` from 1 - BITE to 1, as on the arm. */
const LINE = (t: number): Point => { const u = (t - 1 + BITE) / BITE, w = 5.2 * u, r = 0.52 * Math.exp(-0.20 * w); return [0.36 + r * Math.sin(w) - 2.9 * Math.max(0, 0.25 - u), 0.10 - r * Math.cos(w), 0]; };
/** What one has bitten off an arm of the kraken: that is the meal. */
export const kind: Kind = { make: () => armOn(LINE, (t) => 4.6 * thick(t), { from: 1 - BITE, rows: 60, buttons: 0 }), tall: 1.24, shows: 0.2, keeps: 0.62, light: [0.52, 0.06, 0.16] };
