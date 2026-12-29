// The 24 finds: how many a run brings, and that each of them can be found by whoever goes for it, and by nobody without that (docs/finds.md).
import { beforeAll, expect, it } from "vitest";
import { dice } from "../src/core.ts";
import { chanceOf, meets, read, visitOf } from "../src/finds/keep.ts";
import { LEVELS, LIST } from "../src/finds/list.ts";
import { layOut } from "../src/finds/shelf.ts";
import { fetchAll, finds, visit } from "./finds.ts";

beforeAll(fetchAll);
const middle = (all: readonly number[]): number => all.toSorted((a, b) => a - b)[all.length >> 1]!;

it("has 24 of them, two for each level, each with a name and a hint of its own", () => {
  expect(LIST.length).toBe(24), expect(new Set(LIST.map(({ id }) => id)).size).toBe(24), expect(new Set(LIST.map(({ hint }) => hint)).size).toBe(24);
  for (let level = 0; level < LEVELS; level++) expect(LIST.filter((one) => one.level === level).length).toBe(2);
  expect(LIST.map(({ level }) => level)).toEqual(LIST.map((_, i) => i >> 1));
});

it("brings 7 to 9 in a run, of which an attentive player finds 3 to 6, and all of them after some 8 to 12 runs", () => {
  const FINDS = 0.62, met: number[] = [], found: number[] = [], whole: number[] = [];
  for (let who = 0; who < 200; who++) {
    const kept = read(null), random = dice(1000 + who);
    let runs = 0;
    while (kept.found.length < 24 && runs < 60) {
      let came = 0, got = 0;
      for (let level = 0; level < LEVELS; level++) for (const id of meets(kept, visitOf(1e6 * who + 1e4 * runs, level), LIST.filter((one) => one.level === level), random)) {
        came++;
        if (random() < FINDS) { got++; if (!kept.found.includes(id)) kept.found.push(id); }
      }
      runs++, met.push(came), found.push(got);
    }
    whole.push(runs);
  }
  const mean = (all: number[]): number => all.reduce((a, b) => a + b, 0) / all.length;
  console.log(`met ${mean(met).toFixed(1)}, found ${mean(found).toFixed(1)}, all after ${middle(whole)} runs, at most ${Math.max(...whole)}`);
  expect(mean(met)).toBeGreaterThan(7), expect(mean(met)).toBeLessThan(9.3), expect(mean(found)).toBeGreaterThan(3), expect(mean(found)).toBeLessThan(6);
  expect(middle(whole)).toBeGreaterThanOrEqual(8), expect(middle(whole)).toBeLessThanOrEqual(12), expect(Math.max(...whole)).toBeLessThan(30);
});

it("comes rather the longer it has not come, and is the same however often a level is begun again", () => {
  const kept = read(JSON.stringify({ found: ["twin"], waits: { duck: 3 } }));
  expect(chanceOf(kept, "duck")).toBeGreaterThan(chanceOf(kept, "balloon")), expect(chanceOf(kept, "balloon")).toBeGreaterThan(chanceOf(kept, "twin"));
  const here = LIST.slice(0, 2), once = meets(kept, 5, here, dice(1)), waits = { ...kept.waits };
  expect(meets(kept, 5, here, dice(2))).toEqual(once), expect(kept.waits).toEqual(waits);
});

it("reads whatever the browser has kept, also when that is broken", () => {
  for (const text of [null, "", "{", "null", "[]", '{"found":3,"visit":null}', '{"found":["twin","twin",4]}']) { const kept = read(text); expect(Array.isArray(kept.found)).toBe(true), expect(kept.deep).toBe(-1), expect(kept.found.length).toBeLessThan(2); }
});

it.concurrent.each(LIST.filter(({ load }) => load).map(({ id }) => id))("%s can be found by whoever goes for it, and hardly by chance", (id) => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], all = seeds.map((seed) => visit(id, "middle", seed)), met = all.filter((one) => one.met), blind = seeds.map((seed) => visit(id, "middle", seed, 0));
  expect(finds.has(id)).toBe(true), expect(met.length).toBeGreaterThanOrEqual(6);
  expect(met.filter(({ found }) => found).length).toBeGreaterThanOrEqual(met.length - 1);
  expect(middle(met.filter(({ found }) => found).map(({ takes }) => takes))).toBeLessThan(15);
  expect(blind.filter(({ found }) => found).length).toBeLessThanOrEqual(3);
});

it("lays the shelf out on every page: all in it, nothing over another, large enough for a finger", () => {
  for (const [width, height] of [[1440, 900], [390, 844], [360, 640], [844, 390], [820, 1180], [2560, 1300]] as const) {
    const { cells, wide, high, bottom } = layOut(width, height), name = `${width} x ${height}`;
    for (const { x, y, size } of cells) expect(x - 0.5 * wide, name).toBeGreaterThanOrEqual(0), expect(x + 0.5 * wide, name).toBeLessThanOrEqual(width), expect(y - 0.5 * high, name).toBeGreaterThan(50), expect(size, name).toBeGreaterThan(38);
    expect(bottom, name).toBeLessThanOrEqual(height - 60), expect(Math.min(wide, high), name).toBeGreaterThanOrEqual(44);
  }
});
