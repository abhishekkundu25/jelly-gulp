import { Form, mixed, smooth, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const BELL = 0.40, WHERE = 0.46;
/** Her bell: a high dome with a soft rim. */
const skin: Surface = (u, a) => {
  const out = u < 0.80, t = out ? u / 0.80 : (u - 0.80) / 0.20, way = 1.72 * (out ? t : 1), r = BELL * Math.sin(way) ** 0.94 * (out ? 1 : Math.sqrt(1 - t * t)), x = WHERE + 0.54 * Math.cos(way) - (out ? 0 : 0.10 * t);
  return [x, r * (1 + 0.035 * Math.cos(12 * a) * smooth(0.5, 0.8, u)) * Math.cos(a), r * Math.sin(a)];
};
const ROSE: Dye = [250, 50, 160], GOLD: Dye = [255, 206, 104], PEARL: Dye = [255, 236, 246], BLUSH: Dye = [255, 150, 220], VIOLET: Dye = [150, 84, 240];
/** Her gown is violet at her waist and rose at its hem, with a row of pearls of light just above that. */
const silk = (along: number, out: number): Paint => { const k = along * 9, pearl = smooth(1.2, 0.5, Math.hypot((k - Math.round(k)) * 0.28, out - 0.84) / 0.062); return { dye: mixed(mixed(VIOLET, ROSE, smooth(0.15, 0.85, out)), PEARL, Math.max(pearl, 0.8 * smooth(0.965, 1, out))), share: 0.10 }; };
/** One half of the gown: from the rim of her bell it falls backwards and opens, and its hem runs in soft bows. `side`: 1 what lies before, -1 behind. */
const gown = (side: number, wide: number) => (along: number, out: number): Point => {
  const k = 2 * along - 1, turn = 0.5 * Math.PI * k, r = 0.33 + wide * out ** 1.6, hem = 1 + 0.055 * Math.abs(Math.cos(4.5 * Math.PI * along)) * out, x = 0.40 - 0.80 * out * (1 - 0.16 * k * k) * hem;
  return [x, r * Math.sin(turn) * hem, side * r * 0.55 * Math.cos(turn) + 0.03 * out * Math.sin(9 * k)];
};
/** The long train behind her. */
const train = (form: Form, y: number, z: number, long: number, seed: number): Form => limb(form, (t): Point => [0.36 - long * t, y * (1 - 0.3 * t) + 0.070 * Math.sin(6 * t + seed) * t, z], (u) => (0.016 + 0.018 * Math.sin(Math.PI * u) * (1 + 0.6 * Math.cos(26 * u))) * (1 - 0.5 * u), { rows: 44, round: 7, hangs: 0, paint: (u) => ({ dye: mixed(ROSE, GOLD, u), share: 0.08, milk: 0.25 }) });
/** The first hunter of the Whale Road: a queen in her gown. She wears it close about her until she winds up, and then she opens it. It is modelled with an open one. */
const queen = (): Form => {
  const form = new Form().veil(gown(-1, 0.62), { rays: 18, full: 9, rows: 72, steps: 18, hangs: 2, paint: silk });
  train(form, 0.16, -0.08, 1.30, 0), train(form, -0.20, -0.05, 1.24, 2), train(form, 0.00, 0.02, 1.36, 4);
  form.veil(gown(1, 0.62), { rays: 18, full: 9, rows: 84, steps: 20, hangs: 2, paint: silk });
  // Her crown: five plumes of honey, the middle one the tallest.
  for (let i = 4; i >= 0; i--) { const u = 0.27 + 0.085 * i, [x, y] = skin(u, 0), tallest = 1 - 0.18 * Math.abs(i - 2); form.leaf([x, y - 0.03, 0], { way: 0.92 + 0.27 * i, long: 0.32 * tallest, wide: 0.040, thick: 0.5, hangs: 1, paint: { dye: GOLD, share: 0.04, milk: 0.60 } }); }
  form.skin(48, 56, skin, (u) => 0.36 * smooth(1.05, 0.4, u) + 0.03, (u) => ({ dye: mixed(BLUSH, ROSE, smooth(0.05, 0.60, u)), share: 0.10, milk: 0.05 + 0.30 * smooth(0.60, 0.80, u) }));
  return form.mouth(skin, { fits: true, cap: 0.36, wide: 0.42, low: 0.26, up: 0.02, along: 0.118, thin: 0.018, thick: 0.022, rises: 0.12, dye: [255, 180, 205] })
    .eye([0.800, 0.080, -0.270], 0.062, { lid: 0.40 }).eye([0.800, 0.080, 0.270], 0.062, { lid: 0.40 });
};
export const kind: Kind = { make: queen, tall: 0.92, shows: 0.34, fans: 0.62, keeps: 0.45, light: [0.34, 0.05, 0.24], heart: [0.55, 0, 0.22] };
