import { Form, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";

/** An empty snail shell, a roll of cream and caramel, and nobody in it. */
function snail(): Form {
  const form = new Form(), TURNS = 2.35, line = (u: number): readonly [Point, number] => { const k = 1 - u, w = 2 * Math.PI * TURNS * u, r = 0.42 * k ** 1.25 + 0.01; return [[0.10 + r * Math.cos(w - 0.9), 0.42 + r * Math.sin(w - 0.9), 0.16 * u], 0.19 * k ** 1.15 + 0.012]; };
  return form.skin(74, 14, (u, a) => { const [[x, y, z], thick] = line(u), w = 2 * Math.PI * TURNS * u - 0.9; return [x + thick * Math.cos(a) * Math.cos(w), y + thick * Math.cos(a) * Math.sin(w), z + thick * Math.sin(a)]; }, () => 0.1, (u, a) => ({ dye: Math.sin(52 * u) > 0.2 ? [226, 150, 96] : [255, 240, 214], milk: 0.85, sugar: 0.2 * Math.max(0, Math.cos(a)) }));
}
export const kind: Kind = { make: snail, tall: 1, shows: 0 };
