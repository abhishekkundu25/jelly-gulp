// Who dashes how, and what they have of it: played by hands of code (tests/dash.ts).
import { expect, it } from "vitest";
import { dashes } from "./dash.ts";

it("costs whoever means it little, and those who always do it, mash it or pump it more and more", () => {
  const never = dashes("middle", "never", 10, 200), wisely = dashes("middle", "wisely", 10, 200), always = dashes("middle", "always", 10, 200);
  expect(wisely.width).toBeGreaterThan(0.85 * never.width), expect(wisely.width).toBeGreaterThan(always.width);
  // Whoever holds the button by habit still gets on, and whoever gives all that there is stays small.
  expect(always.width).toBeGreaterThan(1.3), expect(dashes("middle", "mashes", 10, 200).width).toBeLessThan(wisely.width), expect(dashes("middle", "pumps", 10, 200).width).toBeLessThan(1.2);
});
