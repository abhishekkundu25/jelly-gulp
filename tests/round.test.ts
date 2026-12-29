// What a round has to be like, whatever is tuned: played by hands of code (tests/hands.ts).
import { expect, it } from "vitest";
import { play } from "./arena.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8], middle = (list: number[]): number => list.toSorted((a, b) => a - b)[list.length >> 1]!;

it("gives something at once, a great moment soon, and never a sea with nothing to eat", () => {
  for (const name of ["fresh", "beginner", "middle"]) {
    const runs = SEEDS.map((seed) => play(name, seed, 90));
    for (const run of runs) expect(run.gulp, name).toBeLessThan(3), expect(run.seen, name).toBeLessThan(20), expect(run.gap, name).toBeLessThan(5);
    expect(middle(runs.map((run) => Math.min(run.rush, run.sock))), name).toBeLessThan(30);
  }
});
it("lets a middle hand swallow the giant after about two minutes, and a good one sooner than a beginner", () => {
  const [beginner, person, good] = ["beginner", "middle", "good"].map((name) => middle(SEEDS.map((seed) => play(name, seed, 300).giant)));
  expect(person).toBeGreaterThan(80), expect(person).toBeLessThan(190), expect(good).toBeLessThan(beginner!);
});
it("catches the clumsy more often than the quick, and only after having drawn back where one sees it", () => {
  const rate = (name: string): number => { const runs = SEEDS.map((seed) => play(name, seed, 240)); expect(runs.reduce((sum, run) => sum + run.unfair, 0), name).toBeLessThanOrEqual(3); return runs.reduce((sum, run) => sum + run.caught / run.long, 0); };
  expect(rate("good")).toBeLessThan(0.6 * rate("beginner"));
});
it("gives nothing to whoever does not play", () => {
  for (const name of ["still", "right", "circles", "mashes"]) {
    const runs = SEEDS.map((seed) => play(name, seed, 400));
    expect(runs.filter((run) => run.ended).length, name).toBeGreaterThanOrEqual(6);
    // One of them may be lucky.
    expect(runs.filter((run) => run.giant < 150).length, name).toBeLessThanOrEqual(1);
  }
});
