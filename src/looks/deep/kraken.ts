import { capped, Form, hill, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const HIGH = through(0.330, 0.400, 0.450, 0.480, 0.485, 0.465, 0.425, 0.375, 0.330, 0.310, 0.300), DEEP = through(0.36, 0.43, 0.47, 0.49, 0.485, 0.46, 0.42, 0.37, 0.32, 0.30, 0.29), LAMPS: Dye = [255, 146, 70], WINE: Paint = { dye: [54, 8, 36], share: 0.06, milk: 0.10 }, SKIN: Paint = { dye: [48, 8, 36], share: 0.06, milk: 0.06 };
/** Old and heavy: its head leans forward like a rock, over two brows. */
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.26, 0.20), brow = 0.075 * hill(u - 0.30, 0.075) * hill(Math.abs(sin) - 0.80, 0.28) * smooth(-0.15, 0.35, cos), waves = 0.012 * Math.cos(9 * a) * smooth(0.5, 0.9, u);
  return [1 - 1.24 * u, HIGH(u) * front * cos * (cos > 0 ? 1.10 : 0.86) + 0.7 * brow + 0.06 * smooth(0.55, 0.10, u), (DEEP(u) * front + brow + waves) * sin];
};
/** An arm: as thick as a tower where it begins, and rolled up at its end like licorice. `rolls` is how large, and to which side. */
interface Arm { readonly y: number; readonly z: number; readonly long: number; readonly out: number; readonly rolls: number; readonly thick: number }
const line = ({ y, z, long, out, rolls }: Arm) => (t: number): Point => {
  const until = 0.60, k = Math.min(1, t / until), side = Math.sign(rolls), r0 = Math.abs(rolls), x = -0.12 - (long - 0.14) * k, high = y + out * Math.sin(1.45 * k) + 0.035 * Math.sin(5 * k + 9 * y);
  if (t <= until) return [x, high, z * (1 - 0.4 * k)];
  // It rolls round a middle beside its end, closer and closer.
  const w = 5.4 * ((t - until) / (1 - until)), r = r0 * Math.exp(-0.17 * w);
  return [x - r * Math.sin(w), high + side * (r0 - r * Math.cos(w)), 0.6 * z];
};
const ARMS: readonly Arm[] = [
  { y: 0.20, z: -0.26, long: 0.62, out: 0.46, rolls: 0.115, thick: 0.115 }, { y: -0.16, z: -0.26, long: 0.66, out: -0.40, rolls: -0.110, thick: 0.115 }, { y: 0.05, z: -0.24, long: 0.98, out: 0.16, rolls: 0.090, thick: 0.105 },
  { y: 0.19, z: 0.04, long: 0.90, out: 0.34, rolls: 0.135, thick: 0.135 }, { y: -0.15, z: 0.06, long: 0.92, out: -0.32, rolls: -0.135, thick: 0.140 }, { y: -0.05, z: 0.20, long: 0.74, out: -0.18, rolls: -0.100, thick: 0.130 }, { y: 0.05, z: 0.24, long: 0.98, out: 0.02, rolls: 0.110, thick: 0.135 },
];
/** The giant of all giants: the kraken. Broad and dark and old, a mountain of blackcurrant jelly with arms. */
/** Which arm goes when, in a fight: now one here, now one there, so that what is left of it never looks lopsided. The last two are the thick ones ahead. */
const GOES = [2, 5, 0, 6, 1, 3, 4] as const;
function kraken(arms = ARMS.length): Form {
  const form = new Form();
  for (const [i, one] of ARMS.entries()) if (GOES.indexOf(i as (typeof GOES)[number]) >= ARMS.length - arms) limb(form, line(one), (u) => one.thick * (1 - 0.82 * u ** 0.75) * capped(u, 0.14, 0.03), { rows: 50, round: 14, hangs: 0, paint: () => WINE });
  form.skin(60, 44, skin, DEEP, () => SKIN);
  for (let i = 0; i < 9; i++) { const [x, y, z] = skin(0.20 + 0.068 * i, 0.72 + 0.02 * i); form.lamp([x, y, z], 0.017 - 0.0010 * i, LAMPS, 0.6 * (i + 1) / 9); }
  return form.mouth(skin, { fits: true, axis: 0.05, cap: 0.12, wide: 0.62, low: 0.42, up: -0.12, along: 0.105, thin: 0.014, thick: 0.030, rises: 0.4, dye: [255, 170, 150] })
    .eye([0.680, 0.055, -0.395], 0.044, { lid: 0.55 }).eye([0.620, 0.050, 0.440], 0.052, { lid: 0.55 });
}
export const kind: Kind = { make: () => kraken(), limbs: [ARMS.length, kraken], tall: 1.12, shows: 0.30, keeps: 0.55, light: [0.30, 0.045, 0.02], heart: [0.38, -0.04, 0.24], arms: [-0.10, 0.16, 0.07] };
