import { capped, Form, mixed, smooth, type Dye, type Paint, type Point, type Surface } from "../form.ts";
import { limb } from "./limb.ts";

const CAKE: Paint = { dye: [206, 124, 58], milk: 0.85, sugar: 0.10 }, ICING: Paint = { dye: [255, 250, 244], milk: 1 }, STICK: Paint = { dye: [226, 160, 92], milk: 0.8 }, WAFER: Dye = [255, 214, 140], LINES: Dye = [214, 142, 66], GLOW: Dye = [255, 196, 84];
/** How high its rail is: a high stern, a bow that goes up, and low between them. */
const rail = (x: number): number => 0.02 + 0.20 * smooth(-0.30, -0.42, x) + 0.05 * smooth(-0.55, -0.85, x) + 0.16 * smooth(0.30, 0.86, x), keel = (x: number): number => -0.36 + 0.10 * smooth(-0.55, -0.86, x) + 0.20 * smooth(0.35, 0.84, x);
const hull: Surface = (u, a) => {
  const x = 0.80 - 1.60 * u, cos = Math.cos(a), sin = Math.sin(a), top = rail(x), low = keel(x), ends = capped(u, 0.13, 0.05), square = (v: number, by: number): number => Math.sign(v) * Math.abs(v) ** by;
  return [x + 0.10 * cos * smooth(0.25, 0, u) - 0.04 * cos * smooth(0.85, 1, u), 0.5 * (top + low) + 0.5 * (top - low) * square(cos, 0.55) * (0.55 + 0.45 * ends), 0.20 * ends * square(sin, 0.7) * (0.72 + 0.28 * cos)];
};
/** A wafer full of wind, with its lines baked in. */
function sail(form: Form, x: number, low: number, high: number, wide: number, z: number): Form {
  return form.skin(26, 40, (u, a) => {
    const k = Math.cos(a), side = Math.sin(a) >= 0 ? 1 : -1, v = 1 - u, w = wide * (0.80 + 0.20 * u), full = Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * u) ) * 0.10;
    return [x + w * k * capped(u, 0.02, 0.02) + full * (1 - 0.6 * k * k) + 0.03, low + (high - low) * v - 0.035 * (1 - k * k) * smooth(0.6, 1, u), z + side * 0.012 * Math.sqrt(1 - k * k) + 0.10 * k];
  }, () => 0.05, (u, a) => { const line = Math.max(Math.cos(2 * Math.PI * 5 * u) ** 8, Math.cos(Math.PI * 4 * Math.cos(a)) ** 8); return { dye: mixed(WAFER, LINES, line), milk: 0.9 }; }, 1);
}
/** A ship of gingerbread, with sails of wafer, icing along its rail and light in its windows. There is nobody on it. */
export function ship(): Form {
  const form = new Form(), mast = (x: number, from: number, to: number, z = 0): Form => limb(form, (u): Point => [x - 0.02 * u, from + (to - from) * u, z], (u) => 0.020 * capped(u, 0.02, 0.04) * (1 - 0.3 * u), { rows: 10, round: 10, paint: () => STICK, hangs: 1 });
  mast(0.34, 0, 0.98), mast(-0.18, 0, 1.16), mast(-0.62, 0.1, 0.80);
  limb(form, (u): Point => [0.76 + 0.24 * u, 0.13 + 0.12 * u, 0], (u) => 0.020 * capped(u, 0.02, 0.08), { rows: 10, round: 10, paint: () => STICK, hangs: 1 });
  sail(form, -0.62, 0.32, 0.70, 0.15, 0.01), sail(form, -0.18, 0.16, 0.66, 0.24, 0.02), sail(form, -0.19, 0.70, 1.04, 0.17, 0.02), sail(form, 0.34, 0.18, 0.62, 0.20, 0.03), sail(form, 0.33, 0.66, 0.90, 0.13, 0.03);
  form.petal([-0.20, 1.13, 0], { way: Math.PI - 0.1, long: 0.17, spread: 0.25, foot: 0.035, wave: 0.03, rays: 2, rows: 8, steps: 6 });
  form.skin(70, 40, hull, () => 0.18, () => CAKE);
  // Icing that has run down from the rail in drops, and one line of it round its belly.
  const side = (x: number, v: number): Point => { const u = (0.80 - x) / 1.60, a = Math.acos(Math.max(-1, Math.min(1, Math.sign(v) * Math.abs(v) ** (1 / 0.55)))), [px, py, pz] = hull(u, a); return [px, py, pz + 0.012]; };
  form.string((t) => side(0.74 - 1.48 * t, 0.985 - 0.10 * Math.abs(Math.sin(19 * t)) ** 1.5), 0.024, ICING, 90).string((t) => side(0.70 - 1.42 * t, -0.18), 0.012, ICING, 40);
  for (let i = 0; i < 7; i++) form.lamp(side(0.50 - 0.155 * i, 0.32), 0.026, GLOW);
  return form.lamp([-0.86, 0.36, 0.02], 0.035, GLOW);
}
