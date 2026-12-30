// Who dashes how, and what they have of it: played by hands of code (tests/dash.ts).
import { expect, it } from "vitest";
import { dashes } from "./dash.ts";

// How often one is caught differs by chance: with 24 rounds one way of play looks like another. Told with 240 rounds and more: whoever dashes wisely is caught 0.65 times as often as who never does.
const RUNS = 72;
it("costs whoever means it little, and those who always do it more", () => {
  const never = dashes("middle", "never", RUNS, 200), wisely = dashes("middle", "wisely", RUNS, 200), always = dashes("middle", "always", RUNS, 200);
  expect(wisely.width).toBeGreaterThan(0.85 * never.width), expect(wisely.width).toBeGreaterThan(always.width), expect(wisely.caught).toBeLessThan(0.85 * never.caught);
  // Whoever holds the button by habit still gets on.
  expect(always.width).toBeGreaterThan(1.3);
}, 600000);
