// That a very first run brings some finds even to somebody who knows nothing of them, and not too many (tests/newcomer.ts).
import { expect, it } from "vitest";
import { fetchAll } from "./finds.ts";
import { newcomer } from "./newcomer.ts";

it("lets a newcomer who only plays find about 3 to 6 of them in the first run", async () => {
  await fetchAll();
  const all = [1, 2, 3, 4].map((seed) => newcomer(seed, false).found.length), mean = all.reduce((a, b) => a + b, 0) / all.length;
  expect(Math.min(...all), String(all)).toBeGreaterThanOrEqual(1), expect(mean, String(all)).toBeGreaterThanOrEqual(3), expect(mean, String(all)).toBeLessThanOrEqual(7);
});
