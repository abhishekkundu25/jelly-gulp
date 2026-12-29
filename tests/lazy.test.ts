// Whoever does not play gets nothing.
import { expect, it } from "vitest";
import { play } from "./arena.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

it("gives nothing to whoever does not play", () => {
  for (const name of ["still", "right", "circles", "mashes"]) {
    const runs = SEEDS.map((seed) => play(name, seed, 700));
    // They may live long, but get nothing for it. One or two of them may be lucky.
    expect(runs.filter((run) => run.giant < 150).length, name).toBeLessThanOrEqual(2);
  }
});
