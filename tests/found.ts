import { beforeAll, expect, it } from "vitest";
import { LIST } from "../src/finds/list.ts";
import { fetchAll, finds, visit } from "./finds.ts";

const middle = (all: readonly number[]): number => all.toSorted((a, b) => a - b)[all.length >> 1]!, /** Ten, because the middle of six is still much of a chance. */ SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], HALF = SEEDS.length / 2;
/** That each find of these levels (from 0 on) can be found by whoever goes for it, and hardly by chance. In files of their own (found-*.test.ts), so that they run side by side. */
export function canBeFound(levels: readonly number[]): void {
  beforeAll(fetchAll);
  it.each(LIST.filter(({ load, level }) => load && levels.includes(level)).map(({ id }) => id))("%s can be found by whoever goes for it, and hardly by chance", (id) => {
    const all = SEEDS.map((seed) => visit(id, "middle", seed)), met = all.filter((one) => one.met), found = met.filter((one) => one.found), blind = SEEDS.map((seed) => visit(id, "middle", seed, 0));
    expect(finds.has(id)).toBe(true), expect(met.length, "met").toBeGreaterThanOrEqual(HALF), expect(found.length, "found of those met").toBeGreaterThanOrEqual(Math.floor(0.83 * met.length));
    // Six rounds tell the time only roughly: when it is near the limit it is told from more.
    const times = found.map(({ takes }) => takes);
    if (middle(times) > 11) times.push(...[7, 8, 9, 10, 11, 12, 13, 14, 15].map((seed) => visit(id, "middle", seed)).filter((one) => one.found).map(({ takes }) => takes));
    expect(middle(times), "seconds that it takes").toBeLessThan(15), expect(blind.filter((one) => one.found).length, "by chance").toBeLessThanOrEqual(HALF);
  });
}
