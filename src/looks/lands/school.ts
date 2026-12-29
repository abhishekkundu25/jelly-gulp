import { Form } from "../form.ts";
import type { Kind } from "../shapes.ts";

const some = (n: number): number => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };
/** A great shoal far away: very many small fish that go one way, close together in the shape of a long drop that bends, with stragglers behind. It is 1 high and well over three times as long, and swims at half of its height. */
function school(): Form {
  const form = new Form(), MANY = 260;
  for (let i = 0; i < MANY; i++) {
    const u = ((i + some(i)) / MANY) ** 1.25, k = 2 * some(i + 0.3) - 1, wide = 0.27 * Math.sin(Math.PI * Math.min(1, u + 0.03) ** 0.62) ** 0.9, bends = 3.4 * u + 0.3, x = 1.7 - 3.4 * u + 0.05 * (some(i + 0.6) - 0.5), y = 0.5 + 0.15 * Math.sin(bends) + wide * k * (0.55 + 0.45 * Math.abs(k)), size = 0.0145 + 0.007 * some(i + 0.8), way = -0.15 * Math.cos(bends);
    const c = Math.cos(way), s = Math.sin(way), first = form.position.length / 3;
    // A slip with a tail, flat: that is all one sees of them.
    for (const [a, b] of [[1.4, 0], [1.05, 0.22], [0.35, 0.36], [-0.35, 0.22], [-0.8, 0.05], [-1.35, 0.34], [-1.15, 0], [-1.35, -0.34], [-0.8, -0.05], [-0.35, -0.22], [0.35, -0.36], [1.05, -0.22]] as const) form.position.push(x + size * (c * a - s * b), y + size * (s * a + c * b), 0), form.normal.push(0, 0, 1), form.colour.push(255, 255, 255, 255), form.place.push(0.1, 0, 0, 0), form.loose.push(0, 0);
    for (const [p, q, r] of [[0, 1, 11], [1, 2, 11], [2, 10, 11], [2, 3, 10], [3, 9, 10], [3, 4, 9], [4, 8, 9], [4, 5, 6], [4, 6, 8], [6, 7, 8]] as const) form.index.push(first + p, first + q, first + r);
  }
  return form;
}
export const kind: Kind = { make: school, tall: 1, shows: 0 };
