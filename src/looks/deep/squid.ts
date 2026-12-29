import { capped, Form, smooth, through, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { limb } from "./limb.ts";

const HIGH = through(0.050, 0.085, 0.112, 0.130, 0.140, 0.143, 0.138, 0.122, 0.104, 0.112, 0.122, 0.105, 0.070), LAMPS: Dye = [150, 236, 255], ROSE: Paint = { dye: [255, 138, 186], share: 0.10, milk: 0.10 }, ARM: Paint = { dye: [246, 104, 178], share: 0.10, milk: 0.22 }, VEIL: Paint = { dye: [246, 150, 220], share: 0.10 };
const skin: Surface = (u, a) => { const wide = HIGH(u) * capped(u, 0.06, 0.08); return [1 - 1.04 * u, wide * Math.cos(a), 0.95 * wide * Math.sin(a)]; };
/** Where an arm lies: they come out of its head in a ring, open like the leaves of a flower, and come together again behind. */
const arm = (turn: number, long: number, wide: number, seed: number) => (t: number): Point => { const r = 0.050 + wide * Math.sin(Math.PI * Math.min(1, 1.02 * t) ** 0.70), wave = 0.040 * Math.sin(6.5 * t + seed) * t; return [-0.01 - long * t, r * Math.cos(turn) + wave, r * Math.sin(turn) + 0.5 * wave]; };
const ARMS = [0.35, 1.15, 1.95, 2.75, 3.6, 4.4, 5.2, 6.0].map((turn, i) => ({ turn, seed: 1.7 * i, long: 0.52 + 0.06 * (i % 3) }));
/** One of the two fins that make an arrow of it: widest behind its middle, and swept back. */
const fin = (form: Form, side: number, out: number): Form => form.veil((s, t) => {
  const x = 0.93 - 0.52 * s, high = 0.80 * HIGH((1 - x) / 1.04), reach = 0.25 * Math.sin(Math.PI * s ** 1.35) ** 0.8 * (1 + 0.03 * Math.cos(26 * s) * t);
  return [x - 0.42 * reach * t, side * (high + reach * t), out * t + 0.025 * t * Math.sin(7 * s + 2 * t)];
}, { rays: 10, rows: 32, steps: 8, hangs: 2, paint: VEIL });
/** The great squid: an arrow of pale, clear jelly, slim and quick, whose arms trail behind it like ribbons and whose lights run along it. */
function squid(): Form {
  const form = new Form(), draw = (isNear: boolean): void => { for (const { turn, seed, long } of ARMS) if (Math.sin(turn) > 0 === isNear) limb(form, arm(turn, long, 0.085, seed), (u) => 0.034 * (1 - 0.86 * u) * capped(u, 1e-3, 0.04), { rows: 26, round: 8, hangs: 0, paint: () => ARM }); };
  /** The two long ones end in a leaf. */
  const feeler = (y: number, z: number, seed: number): Form => limb(form, (t): Point => [-0.01 - 0.98 * t, y * Math.sin(2.6 * t ** 0.9) + 0.045 * Math.sin(5 * t + seed) * t, z], (u) => (0.015 + 0.038 * Math.exp(-(((u - 0.88) / 0.070) ** 2))) * capped(u, 1e-3, 0.05), { rows: 44, round: 8, hangs: 0, paint: () => ARM });
  feeler(0.13, -0.05, 0), draw(false);
  fin(form, 1, -0.03);
  form.skin(60, 34, skin, (u) => 0.95 * HIGH(u), (_, a) => ({ ...ROSE, milk: 0.10 + 0.45 * smooth(0.2, -0.7, Math.cos(a)) }));
  fin(form, -1, 0.10);
  for (let i = 0; i < 12; i++) { const [x, y, z] = skin(0.16 + 0.046 * i, 1.25 + 0.012 * i); form.lamp([x, y, z], 0.0135, LAMPS, (i + 1) / 12); }
  draw(true), feeler(-0.14, 0.07, 2);
  form.mouth(skin, { fits: true, cap: 0.075, wide: 0.80, low: 0.42, up: 0.16, along: 0.072, thin: 0.009, thick: 0.013, rises: 0.15, dye: [255, 176, 214] });
  return form.eye([0.110, 0.012, -0.100], 0.036, { lid: 0.30 }).eye([0.095, 0.010, 0.105], 0.046, { lid: 0.30 });
}
export const kind: Kind = { make: squid, tall: 0.50, shows: 0.30, keeps: 0.85, light: [0.22, 0.08, 0.60], heart: [0.50, 0, 0.16], arms: [-0.02, 0.45, 0.02], spreads: 1.7 };
