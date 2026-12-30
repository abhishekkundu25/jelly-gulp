// Who dashes how, and what they have of it: played by hands of code (tests/dash.ts).
import { expect, it } from "vitest";
import { dashes } from "./dash.ts";

// Over 160 runs: never 1.97 wide, wisely 1.87, always 1.84. The last two are nearer to each other than 48 runs can tell for certain, so that is asked with a little room.
const RUNS = 48;
it("costs whoever means it little, and those who always do it more", () => {
  const never = dashes("middle", "never", RUNS, 200), wisely = dashes("middle", "wisely", RUNS, 200), always = dashes("middle", "always", RUNS, 200);
  expect(wisely.width).toBeGreaterThan(0.85 * never.width), expect(always.width).toBeLessThan(never.width), expect(wisely.width).toBeGreaterThan(0.96 * always.width), expect(wisely.caught).toBeLessThan(0.85 * never.caught);
  // Whoever holds the button by habit still gets on.
  expect(always.width).toBeGreaterThan(1.3);
}, 180000);
