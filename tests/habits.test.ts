// Who dashes how, and what they have of it: played by hands of code (tests/dash.ts).
import { expect, it } from "vitest";
import { dash } from "./dash.ts";

it("is worth it for whoever means it, and not for whoever always does it, mashes it, or never lets go", () => {
  const seeds = Array.from({ length: 12 }, (_, i) => 300 + i), middle = (list: number[]): number => list.toSorted((a, b) => a - b)[list.length >> 1]!, all = (skill: string, habit: string) => { const runs = seeds.map((seed) => dash(skill, habit, seed, 150).run), minutes = runs.reduce((sum, { long }) => sum + long, 0) / 60; return { ready: middle(runs.map(({ ready }) => ready)), caught: runs.reduce((sum, run) => sum + run.caught, 0) / minutes, ended: runs.filter(({ ended }) => ended).length }; };
  const never = all("middle", "never"), wisely = all("middle", "wisely"), always = all("middle", "always");
  expect(wisely.caught).toBeLessThan(0.9 * never.caught), expect(wisely.ready).toBeLessThan(1.15 * never.ready), expect(wisely.ready).toBeLessThan(always.ready);
  expect(always.ready).toBeLessThan(150), expect(all("middle", "mashes").ready).toBeGreaterThan(always.ready), expect(all("middle", "pumps").ready).toBe(Infinity);
  // Those who have never seen it live longer by it.
  expect(all("fresh", "wisely").ended).toBeLessThan(all("fresh", "never").ended);
});
