import { expect, it } from "vitest";
import { blind } from "./blind.ts";

/** That whoever does not know a level gets through it in the end, however often it begins anew, and never swims against a wall for long. In files of their own (blind-*.test.ts), so that they run side by side. */
export function getsThrough(levels: readonly number[]): void {
  it.each(levels)("lets everybody through level %i who only makes for what they want", (level) => {
    for (const name of ["first", "clumsy"] as const) for (const isTall of [false, true]) for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { over, against, at } = blind(level, name, isTall, seed), who = `${name}, ${isTall ? "phone" : "desk"}, seed ${seed}`;
      expect(over, `${who}: seconds until the great fish`).toBeLessThan(Infinity), expect(against, `${who}: seconds against a ${at}`).toBeLessThan(5);
    }
  });
}
