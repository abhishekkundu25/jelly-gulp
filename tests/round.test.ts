// What a round has to be like, whatever is tuned: played by hands of code (tests/hands.ts).
import { expect, it } from "vitest";
import { life, play } from "./arena.ts";
import { catches } from "./fair.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8], middle = (list: number[]): number => list.toSorted((a, b) => a - b)[list.length >> 1]!;

it("gives something at once, a great moment soon, and never a sea with nothing to eat", () => {
  for (const name of ["fresh", "beginner", "middle"]) {
    const runs = SEEDS.map((seed) => play(name, seed, 90, name === "fresh" ? 0 : 9));
    for (const run of runs) expect(run.gulp, name).toBeLessThan(3), expect(run.seen, name).toBeLessThan(20), expect(run.gap, name).toBeLessThan(6);
    expect(middle(runs.map((run) => Math.min(run.rush, run.sock))), name).toBeLessThan(30);
  }
});
it("lets a middle hand swallow the giant after about two minutes, and a good one sooner than a beginner", () => {
  const [beginner, person, good] = ["beginner", "middle", "good"].map((name) => middle(SEEDS.map((seed) => play(name, seed, 300).giant)));
  expect(person).toBeGreaterThan(80), expect(person).toBeLessThan(190), expect(good).toBeLessThan(beginner!);
});
it("catches whoever never gets out of the way more often than whoever does, and only after having drawn back where one sees it", () => {
  const rate = (name: string): number => { const runs = SEEDS.map((seed) => play(name, seed, 240)); expect(runs.reduce((sum, run) => sum + run.unfair, 0), name).toBeLessThanOrEqual(3); return runs.reduce((sum, run) => sum + run.caught / run.long, 0); };
  expect(rate("good")).toBeLessThan(0.7 * rate("points"));
});
it("gives nothing to whoever does not play", () => {
  for (const name of ["still", "right", "circles", "mashes"]) {
    const runs = SEEDS.map((seed) => play(name, seed, 700));
    // Whoever only holds right outswims most of them, but gets nothing for it.
    if (name !== "right") expect(runs.filter((run) => run.ended).length, name).toBeGreaterThanOrEqual(6);
    // One or two of them may be lucky.
    expect(runs.filter((run) => run.giant < 150).length, name).toBeLessThanOrEqual(2);
  }
});
it("teaches: most who have never seen it swallow the giant by their third run, few in the first", () => {
  const lives = SEEDS.map((seed) => life(seed, 3)), by = (runs: number): number => lives.filter((one) => one.slice(0, runs).some(({ giant }) => giant < Infinity)).length;
  expect(by(1)).toBeLessThanOrEqual(5), expect(by(3)).toBeGreaterThanOrEqual(5);
});
it("catches nobody who had not seen it for a while, or who had no way out", () => {
  for (const name of ["beginner", "clumsy", "greedy"]) for (const seed of [1, 2, 3]) for (const one of catches(name, seed, 90).caught) expect(one.seen, name).toBeGreaterThan(0.8), expect(one.drew, name).toBeGreaterThan(0.7), expect(one.ways, name).toBeGreaterThan(0);
});
it("swallows whatever touches you, wherever that is, and nobody has to press to begin", () => {
  for (const name of ["points", "finger", "clumsy", "circles", "still"]) for (const seed of SEEDS) {
    const run = play(name, seed, 60, 0);
    expect(run.orbit, `${name} ${seed}`).toBeLessThan(0.35);
    if (name === "points" || name === "finger") expect(run.gulps, `${name} ${seed}`).toBeGreaterThan(20);
  }
});
