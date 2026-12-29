import { capped, Form, hill, smooth, through, type Dye, type Point, type Surface } from "../form.ts";
import { limb } from "./limb.ts";

const HIGH = through(0.330, 0.400, 0.450, 0.480, 0.485, 0.465, 0.425, 0.375, 0.330, 0.310, 0.300), DEEP = through(0.36, 0.43, 0.47, 0.49, 0.485, 0.46, 0.42, 0.37, 0.32, 0.30, 0.29), LAMPS: Dye = [120, 214, 255];
/** Old and heavy: its head leans forward like a rock, over two brows. */
const skin: Surface = (u, a) => {
  const cos = Math.cos(a), sin = Math.sin(a), front = capped(u, 0.26, 0.20), brow = 0.075 * hill(u - 0.30, 0.075) * hill(Math.abs(sin) - 0.80, 0.28) * smooth(-0.15, 0.35, cos), waves = 0.012 * Math.cos(9 * a) * smooth(0.5, 0.9, u);
  return [1 - 1.24 * u, HIGH(u) * front * cos * (cos > 0 ? 1.10 : 0.86) + 0.7 * brow + 0.06 * smooth(0.55, 0.10, u), (DEEP(u) * front + brow + waves) * sin];
};
/** An arm: as thick as a tower where it begins, and rolled up at its end like licorice. `rolls` is how large, and to which side. */
interface Arm { readonly y: number; readonly z: number; readonly long: number; readonly out: number; readonly rolls: number; readonly thick: number }
const line = ({ y, z, long, out, rolls }: Arm) => (t: number): Point => {
  const until = 0.60, k = Math.min(1, t / until), side = Math.sign(rolls), r0 = Math.abs(rolls), x = 0.02 - long * k, high = y + out * Math.sin(1.45 * k) + 0.035 * Math.sin(5 * k + 9 * y);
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
export function kraken(): Form {
  const form = new Form();
  for (const one of ARMS) limb(form, line(one), (u) => one.thick * (1 - 0.82 * u ** 0.75) * capped(u, 0.02, 0.03), { rows: 50, round: 14, hangs: 0 });
  form.skin(64, 48, skin, DEEP);
  for (let i = 0; i < 9; i++) { const [x, y, z] = skin(0.20 + 0.068 * i, 0.72 + 0.02 * i); form.lamp([x, y, z], 0.017 - 0.0010 * i, LAMPS); }
  return form.mouth(skin, { along: 0.105, wide: 0.95, up: -0.030, thin: 0.010, thick: 0.030, rises: 0.4, dye: [196, 176, 255] })
    .eye([0.680, 0.055, -0.395], 0.044, { lid: 0.55 }).eye([0.620, 0.050, 0.440], 0.052, { lid: 0.55 });
}
