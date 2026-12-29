// What a dash is to those who have never seen the game: a way out.
import { expect, it } from "vitest";
import { dashes } from "./dash.ts";

it("gets newcomers out of many a mouth", () => {
  const never = dashes("fresh", "never", 48, 200), wisely = dashes("fresh", "wisely", 48, 200);
  expect(wisely.caught).toBeLessThan(0.9 * never.caught);
}, 600000);
