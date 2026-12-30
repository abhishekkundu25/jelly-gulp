import { capped, Form, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { along, between, round, smooth, spot } from "./blend.ts";

const HIGH = through(0.056, 0.082, 0.098, 0.118, 0.150, 0.168, 0.164, 0.150, 0.136, 0.124, 0.112, 0.098, 0.082, 0.064, 0.046, 0.030), DEEP = through(0.052, 0.070, 0.078, 0.086, 0.098, 0.102, 0.098, 0.092, 0.084, 0.076, 0.068, 0.058, 0.046, 0.034, 0.024, 0.016);
/** A small head before a high neck, and then it only gets thinner, for a long time. */
const skin: Surface = (u, a) => { const front = capped(u, 0.05, 0.02); return [1 - 1.94 * u, 0.66 * HIGH(u) * front * Math.cos(a) + 0.034 * smooth(0.10, 0.28, u) * smooth(0.60, 0.30, u), 0.80 * DEEP(u) * front * Math.sin(a)]; };
const PLUM: Dye = [84, 44, 128], HONEY: Dye = [255, 186, 84], SILK = { dye: [168, 110, 226] as Dye, share: 0.15 } as const;
/** The great hunter of the Wreck: it looks out of the windows of the ship, and one never sees where it ends. One fin runs from its neck round its tail. */
const moray = (): Form => {
  const form = new Form()
  .veil(along((s) => { const [x, y] = skin(0.17 + 0.82 * s, 0); return [x, 0.93 * y]; }, (s) => 1.95 + 0.95 * s, (s) => (0.070 + 0.025 * Math.sin(Math.PI * s)) * round(s, 5) * (0.90 + 0.10 * Math.cos(44 * s))), { rays: 22, full: 5, hangs: 1, paint: SILK, rows: 90, steps: 7 })
  .veil(along((s) => { const [x, y] = skin(0.52 + 0.47 * s, Math.PI); return [x, 0.93 * y]; }, (s) => -2.05 - 0.85 * s, (s) => 0.060 * round(s, 4) * (0.90 + 0.10 * Math.cos(26 * s))), { rays: 13, full: 4, hangs: 1, paint: SILK, rows: 54, steps: 6 })
  .skin(140, 36, skin, (u) => 0.8 * DEEP(u), (u, a) => {
    const cos = Math.cos(a), up = Math.acos(cos), belly = smooth(-0.45, -0.95, cos);
    let lit = 0;
    for (const [row, off] of [[0.45, 0], [1.10, 0.5], [1.75, 0]] as const) { const k = (u - 0.14) / 0.052 + off; lit = Math.max(lit, spot(Math.hypot((k - Math.round(k)) * 0.101, (up - row) * 0.115), 0.026 * (1.1 - 0.6 * u))); }
    lit *= smooth(0.10, 0.17, u);
    return { dye: between(PLUM, HONEY, Math.max(lit, 0.6 * belly)), share: 0.10, milk: 0.06 + 0.50 * lit + 0.22 * belly };
  })
  ;
  // Lit windows along its side, as those of the ship that it lives in.
  for (let i = 0; i < 10; i++) { const u = 0.225 + 0.070 * i; form.lamp(skin(u, 1.36), 0.022 * (1.08 - 0.62 * u), HONEY); }
  return form.mouth(skin, { fits: true, cap: 0.050, wide: 0.80, low: 0.42, up: 0.10, along: 0.034, thin: 0.010, thick: 0.008, rises: 0.1, dye: [156, 104, 74] })
  .eye([0.892, 0.035, -0.070], 0.018, { lid: 0.40 }).eye([0.876, 0.035, 0.070], 0.0195, { lid: 0.40 });
};
export const kind: Kind = { make: moray, tall: 0.42, shows: 0.28, night: [2.5, 4.2, 4.4], light: [1.0, 0.45, 0.08], isWavy: true, heart: [0.52, 0.02, 0.13] };
