// A current carries one where one sees it, and nowhere else.
import { expect, it } from "vitest";
import { currentAt, middleOf } from "../src/seas/currents.ts";
import { LANDS } from "../src/seas/lands.ts";

it("carries one quickest in its middle, along its bends, and not at all beside it", () => {
  for (const [id, look] of Object.entries(LANDS)) for (const one of look.currents ?? []) for (let x = -90; x < 90; x += 7) {
    const tall = 22, y = middleOf(one, x, tall), out: [number, number] = [0, 0], e = 0.01;
    currentAt([one], x, y, tall, out);
    expect(out[0], id).toBeCloseTo(one.pace, 5);
    expect(out[1] / out[0], id).toBeCloseTo((middleOf(one, x + e, tall) - middleOf(one, x - e, tall)) / (2 * e), 3);
    expect(currentAt([one], x, y + 1.01 * one.half, tall, out), id).toEqual([0, 0]);
    expect(Math.abs(currentAt([one], x, y + 0.6 * one.half, tall, out)[0]), id).toBeLessThan(Math.abs(one.pace));
    // It stays in the water, off the ground and off the waves.
    expect(y - one.half, id).toBeGreaterThan(1.2), expect(y + one.half, id).toBeLessThan(tall - 1);
  }
  expect(currentAt(undefined, 0, 5, 20, [3, 3])).toEqual([0, 0]);
});
