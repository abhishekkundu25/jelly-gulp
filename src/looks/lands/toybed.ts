import { Form, type Dye } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { bus } from "./bus.ts";
import { wheel } from "./wheel.ts";
import { yacht } from "./yacht.ts";
import { tower } from "./lighthouse.ts";

const PLUM: readonly Dye[] = [[150, 104, 196], [116, 128, 206], [176, 112, 178]];
/** Puts another thing among these, so large and leaning so far. */
const put = (form: Form, of: Form, x: number, y: number, size: number, lies = 0, z = 0): Form => form.later(puts(form, of, x, y, size, lies, z));
function* puts(form: Form, of: Form, x: number, y: number, size: number, lies: number, z: number): Generator<void> {
  while (!of.goes()) yield;
  const first = form.position.length / 3, c = Math.cos(lies), s = Math.sin(lies);
  for (let i = 0; i < of.position.length; i += 3) { const [a, b, d, na, nb, nd] = [of.position[i]!, of.position[i + 1]!, of.position[i + 2]!, of.normal[i]!, of.normal[i + 1]!, of.normal[i + 2]!]; form.position.push(x + size * (c * a - s * b), y + size * (s * a + c * b), z + size * d), form.normal.push(c * na - s * nb, s * na + c * nb, nd); }
  yield;
  for (const own of ["colour", "place", "loose"] as const) for (const v of of[own]) form[own].push(v);
  for (const i of of.index) form.index.push(first + i);
}
/** Where the KRAKEN rests: pillows of plum velvet, and all around the toys that it has collected: small boats, a lighthouse, a great wheel, a bus. Nobody had known that it plays. 1 high at its toys and over four times as wide. */
function toybed(): Form {
  const form = new Form();
  put(form, wheel(), -1.78, 0.02, 1.02, 0.05, -0.3), put(form, tower(new Form()), 1.74, 0.05, 0.92, -0.08, -0.3), put(form, yacht(), -1.02, 0.34, 0.24, 0.16, -0.25), put(form, yacht(), 1.22, 0.36, 0.20, -0.22, -0.25);
  for (const [i, [x, y, wide, high]] of ([[-1.62, 0.10, 0.52, 0.20], [1.60, 0.10, 0.54, 0.21], [-0.90, 0.06, 0.56, 0.18], [0.92, 0.06, 0.56, 0.18], [0.0, 0.04, 0.62, 0.17]] as const).entries()) form.skin(18, 20, (u, a) => {
    // A pillow: full in its middle, drawn in at its corners.
    const c = Math.cos(Math.PI * u), r = Math.sin(Math.PI * u) ** 0.55; return [x + wide * Math.sign(c) * Math.abs(c) ** 0.8, y + high * r * Math.cos(a) * (0.9 + 0.1 * Math.cos(5 * c)), 0.3 * r * Math.sin(a)];
  }, () => 0.2, () => ({ dye: PLUM[i % 3]!, milk: 0.80, sugar: 0.12 }));
  return put(put(form, bus(), 2.10, -0.02, 0.27, 0.10, 0.2), yacht(), -2.16, 0.18, 0.21, 0.5, 0.2);
}
export const kind: Kind = { make: toybed, tall: 1, shows: 0 };
