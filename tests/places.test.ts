// The places of a sea, one after the other.
import { expect, it } from "vitest";
import { PULL } from "../src/contract.ts";
import { createRules } from "../src/rules/index.ts";
import { seaOf } from "../src/seas/index.ts";
import { HANDS } from "./hands.ts";
import { stays } from "./places.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

it("leads through its places one after the other, each with those who live there, and always with something to eat", () => {
  for (const name of ["good", "middle", "beginner"]) {
    const runs = SEEDS.map((seed) => stays(name, seed));
    expect(runs.filter(({ places }) => places.every(({ seconds }) => seconds > 8)).length, name).toBeGreaterThanOrEqual(7);
    for (const { places } of runs) for (const { early, gap } of places) expect(early, name).toBeLessThanOrEqual(1), expect(gap, name).toBeLessThan(5);
    // No beans in the Blue, and the great fish nowhere before.
    for (const { places: [meadow, reef, blue] } of runs) expect(blue!.kinds.get("bean") ?? 0, name).toBeLessThan(6), expect(meadow!.kinds.has("carp") || reef!.kinds.has("carp"), name).toBe(false);
  }
});
it("hands whoever hunted you on as food, as large as it was: in the next place, and in the next sea, where only you are larger", () => {
  const sea = seaOf(0, 7), next = seaOf(1, 7).places[0]!.lives;
  for (const [i, place] of sea.places.entries()) {
    const hunter = place.lives.find(({ kind }) => kind === place.fears)!, later = sea.places[i + 1]?.lives.filter(({ kind }) => kind === hunter.kind);
    if (later) expect(later).toHaveLength(1), expect(later[0]!.sizes).toEqual(hunter.sizes), expect(later[0]!.hunts).toBeFalsy();
  }
  for (const kind of ["shark", "corsair"]) expect(next.find((one) => one.kind === kind)!.sizes[1] * PULL, kind).toBeCloseTo(sea.places.at(-1)!.lives.find((one) => one.kind === kind)!.sizes[1], 5);
  expect(next.find(({ kind }) => kind === "carp")!.sizes[1]).toBeLessThan(1.6);
});
it("tells each crossing once, brings a treat within five seconds, and nobody whom you have outgrown hunts you again", () => {
  for (const seed of SEEDS) {
    const rules = createRules({ seed, aspect: 1.6 }), by = HANDS["middle"]!(seed), { truth } = rules, crossed: number[] = [];
    let since = Infinity, of = "", place = 0;
    for (let time = 0; time < 200 && truth.depth === 0 && truth.phase !== "pulling"; time += 1 / 60) {
      const seen = (kind: string): boolean => truth.creatures.some((one) => one.kind === kind && one.fit === "food" && Math.abs(one.x - truth.view.x) < 0.5 * truth.view.wide && Math.abs(one.y - truth.view.y) < 0.5 * truth.view.tall);
      for (const event of rules.step(1 / 60, by(rules, 1 / 60))) {
        if (event.kind === "cross") crossed.push(event.to), (since = truth.time), (of = event.of);
        if (event.kind === "swallowed") expect(truth.creatures.find(({ id }) => id === event.by)!.kind).toBe(truth.sea.places[truth.place]!.fears);
        if (event.kind === "gulp" && event.of === of) since = Infinity;
      }
      if (since < Infinity && (seen(of) || truth.inside)) since = Infinity;
      expect(truth.time - since, `${seed} ${of}`).toBeLessThan(5);
      expect(truth.place).toBeGreaterThanOrEqual(place), (place = truth.place);
      expect(truth.you.width).toBeGreaterThan(0.94 * truth.sea.places[truth.place]!.least);
    }
    expect(crossed).toEqual([1, 2].slice(0, crossed.length)), expect(crossed.length).toBeGreaterThan(0);
  }
});
it("lets one find the great fish soon after it fits", () => {
  for (const name of ["good", "middle", "beginner"]) {
    const finds = SEEDS.map((seed) => stays(name, seed)).filter(({ giant }) => giant < Infinity).map((one) => one.finds).toSorted((a, b) => a - b);
    expect(finds.length, name).toBeGreaterThanOrEqual(7), expect(finds[finds.length >> 1], name).toBeLessThan(30), expect(finds.at(-1), name).toBeLessThan(60);
  }
});
