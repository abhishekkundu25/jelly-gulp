// What a round has to be like, whatever is tuned: played by hands of code (tests/hands.ts).
import { expect, it } from "vitest";
import { play } from "./arena.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8], middle = (list: number[]): number => list.toSorted((a, b) => a - b)[list.length >> 1]!;

it("gives something at once, a great moment soon, and never a sea with nothing to eat", () => {
  for (const name of ["fresh", "beginner", "middle"]) {
    const runs = SEEDS.map((seed) => play(name, seed, 90, name === "fresh" ? 0 : 9));
    for (const run of runs) expect(run.gulp, name).toBeLessThan(3), expect(run.shadow, name).toBeLessThan(20), expect(run.gap, name).toBeLessThan(5);
    expect(middle(runs.map((run) => Math.min(run.rush, run.sock))), name).toBeLessThan(30);
  }
});
it("lets a middle hand swallow the giant after about two minutes, and a good one sooner than a beginner", () => {
  const [beginner, person, good] = ["beginner", "middle", "good"].map((name) => middle(SEEDS.map((seed) => play(name, seed, 300, 9, 1 / 60, true).giant)));
  expect(person).toBeGreaterThan(80), expect(person).toBeLessThan(190), expect(good).toBeLessThan(beginner!);
});
it("catches whoever only circles more often than whoever looks out, and only after having drawn back where one sees it", () => {
  const rate = (name: string): number => { const runs = SEEDS.map((seed) => play(name, seed, 240)); expect(runs.reduce((sum, run) => sum + run.unfair, 0), name).toBeLessThanOrEqual(3); return runs.reduce((sum, run) => sum + run.caught / run.long, 0); };
  expect(rate("good")).toBeLessThan(0.8 * rate("circles"));
});
it("swallows whatever touches you, wherever that is, and nobody has to press to begin", () => {
  for (const name of ["points", "finger", "clumsy", "circles", "still"]) for (const seed of SEEDS) {
    const run = play(name, seed, 60, 0);
    expect(run.orbit, `${name} ${seed}`).toBeLessThan(0.35);
    if (name === "points" || name === "finger") expect(run.gulps, `${name} ${seed}`).toBeGreaterThan(20);
  }
});
