import { Form, type Dye, type Paint, type Point } from "../form.ts";
import { limb } from "../deep/limb.ts";
import type { Kind } from "../shapes.ts";

const SHELL: Paint = { dye: [74, 84, 140], milk: 0.75, sugar: 0.4 };
/** From its rim to its middle, as the rings of an agate. */
const RINGS: readonly Dye[] = [[240, 248, 255], [150, 128, 255], [206, 186, 255], [128, 196, 255], [226, 240, 255], [186, 150, 255], [236, 222, 255]];
/** Where the Great Squid rests: a stone that has opened like a shell, rough outside, inside smooth and full of rings of light, as an agate is, violet and blue and white. 1 high and well over four times as wide. */
function geode(): Form {
  const form = new Form(), wavy = (a: number, k: number): number => 1 + 0.022 * Math.sin(5 * a + 0.9 * k) + 0.014 * Math.sin(11 * a - 0.7 * k);
  form.skin(20, 60, (u, a) => { const r = Math.sin(Math.PI * u), c = Math.cos(a - Math.PI); return [2.38 * r * Math.sin(a - Math.PI) * wavy(a, 0), 0.08 + (c < 0 ? 0.12 : 1.02) * r * c * wavy(a, 0), -0.4 + 0.1 * Math.cos(Math.PI * u)]; }, () => 0.1, () => SHELL);
  for (const [k, dye] of RINGS.entries()) { const size = 0.90 - 0.125 * k; form.skin(12, 48, (u, a) => { const r = Math.sin(Math.PI * u) * size * wavy(a, k), c = Math.cos(a - Math.PI); return [2.38 * r * Math.sin(a - Math.PI), 0.08 + (c < 0 ? 0.10 : 1.0) * r * c, -0.3 + 0.02 * k + 0.03 * Math.cos(Math.PI * u)]; }, () => 0.06, () => ({ dye, milk: 0.72 })); }
  // A lip of the same stone before it, and on that a floor of fine crystal sugar.
  limb(form, (u): Point => { const x = 1 - 2 * u; return [2.36 * x, 0.02 + 0.16 * x ** 4, 0.1]; }, (u) => 0.12 * Math.max(0.05, 1 - (2 * u - 1) ** 6) ** 0.5, { rows: 40, round: 10, paint: () => SHELL });
  return form.skin(34, 14, (u, a) => { const x = 1 - 2 * u, ends = Math.sqrt(Math.max(0, 1 - x ** 6)), c = Math.cos(a); return [2.16 * x, 0.08 + 0.14 * x ** 4 + ends * (c > 0 ? 0.075 + 0.012 * Math.sin(19 * x) : 0.05) * c, 0.2 + 0.2 * ends * Math.sin(a)]; }, () => 0.15, () => ({ dye: [226, 220, 255], milk: 0.94, sugar: 1 }));
}
export const kind: Kind = { make: geode, tall: 1, shows: 0 };
