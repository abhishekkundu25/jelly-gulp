import { expect, test } from "vitest";
import { breaches, fly, isOut } from "../src/rules/leap.ts";
import { ride, springsOf } from "../src/rules/springs.ts";
import { swim } from "../src/rules/swim.ts";
import { sodaSprings } from "../src/seas/soda-springs.ts";

const sea = sodaSprings(7), dt = 1 / 120, fish = (x: number, y: number, width = 1) => ({ x, y, vx: 0, vy: 0, heading: 0, pitch: 0, roll: 1, side: 1, turning: 9, heavy: 1, tipping: 0, speed: 0, bend: 0, width });
/** Lets one swim, ride and fly, and tells how high above the water it came, for how long, and what it was told. */
function goes(one: ReturnType<typeof fish>, wish: { x: number; y: number } | null, seconds: number, still = false) {
  let high = 0, air = 0, leaps = 0, splashes = 0;
  for (let t = 0; t < seconds; t += dt) {
    if (isOut(one, sea.places[0]!.tall)) { air += dt, high = Math.max(high, one.y - sea.places[0]!.tall); if (fly(one, wish, sea.places[0]!.tall, dt)) splashes++; }
    else { if (!still) ride(one, springsOf(sea, one.x - 9, one.x + 9, t, one.width), sea.places[0]!.tall, dt); swim(one, wish, dt); if (breaches(one, sea.places[0]!.tall)) leaps++; }
  }
  return { high: high / one.width, air, leaps, splashes };
}

for (const width of [1, 5]) test(`a jet throws one ${width} wide high out of the water, and it falls back in`, () => {
  const jet = springsOf(sea, 0, 200, 0, width).find(({ isJet }) => isJet)!, all = goes(fish(jet.x, sea.places[0]!.tall - 5 * width, width), null, 12);
  expect(all.leaps).toBeGreaterThan(0), expect(all.splashes).toBeGreaterThanOrEqual(all.leaps - 1);
  expect(all.high).toBeGreaterThan(3), expect(all.high).toBeLessThan(6.5);
});
test("a column lifts whoever rests in it, but does not throw it out as a jet does", () => {
  const column = springsOf(sea, 0, 200, 0, 1).find(({ isJet }) => !isJet)!, one = fish(column.x, 50);
  const { high } = goes(one, null, 3);
  expect(one.y).toBeGreaterThan(58), expect(high).toBe(0);
});
test("by itself one leaps a little, and whoever is slow stays in the water", () => {
  const leaps = goes(fish(1000.5, sea.places[0]!.tall - 6), { x: 0.6, y: 1 }, 1.6, true), slow = goes(fish(0, sea.places[0]!.tall - 1), { x: 0.2, y: 0.3 }, 2, true);
  expect(leaps.high).toBeGreaterThan(0.8), expect(leaps.high).toBeLessThan(3.6), expect(slow.leaps).toBe(0);
});
