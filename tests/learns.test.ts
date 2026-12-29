// Whether somebody who has never seen it gets on, and is only caught by whom they could see: hands of code (tests/hands.ts).
import { expect, it } from "vitest";
import { life } from "./arena.ts";
import { catches } from "./fair.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

it("teaches: most who have never seen it swallow the giant by their third run", () => {
  // Whoever has it in the first run need not play the other two.
  const has = (seed: number, runs: number): boolean => life(seed, runs).some(({ giant }) => giant < Infinity);
  expect(SEEDS.filter((seed) => has(seed, 1) || has(seed, 3)).length).toBeGreaterThanOrEqual(7);
});
it("catches nobody who had not seen it for a while, or who had no way out", () => {
  for (const name of ["beginner", "clumsy", "greedy"]) for (const seed of [1, 2, 3]) for (const one of catches(name, seed, 90).caught) expect(one.seen, name).toBeGreaterThan(0.8), expect(one.drew, name).toBeGreaterThan(0.7), expect(one.ways, name).toBeGreaterThan(0);
});
