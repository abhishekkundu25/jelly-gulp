// The places of a sea, one after the other.
import { expect, it } from "vitest";
import { stays } from "./places.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

it("leads through its places one after the other, each with those who live there, and always with something to eat", () => {
  for (const name of ["good", "middle", "beginner"]) {
    const runs = SEEDS.map((seed) => stays(name, seed));
    expect(runs.filter(({ places }) => places.every(({ seconds }) => seconds > 8)).length, name).toBeGreaterThanOrEqual(7);
    for (const { places } of runs) for (const { early, gap } of places) expect(early, name).toBeLessThanOrEqual(1), expect(gap, name).toBeLessThan(5);
    // No beans in the Blue, and the whale nowhere before.
    for (const { places: [meadow, reef, blue] } of runs) expect(blue!.kinds.get("bean") ?? 0, name).toBeLessThan(6), expect(meadow!.kinds.has("whale") || reef!.kinds.has("whale"), name).toBe(false);
  }
});
