// The places of a sea, one after the other.
import { expect, it } from "vitest";
import { fitTo } from "../src/rules/places.ts";
import { createRules } from "../src/rules/index.ts";
import { grovesIn } from "../src/seas/ground.ts";
import { seaOf } from "../src/seas/index.ts";
import { solidsIn } from "../src/seas/stands.ts";
import { HANDS } from "./hands.ts";
import { stays as plays } from "./places.ts";
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
/** The same run is the same each time, so nobody plays it twice. */
const played = new Map<string, ReturnType<typeof plays>>();
const stays = (name: string, seed: number, seconds = 400, depth = 0): ReturnType<typeof plays> => { const key = `${name} ${seed} ${seconds} ${depth}`, run = played.get(key) ?? plays(name, seed, seconds, depth); played.set(key, run); return run; };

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
  for (const kind of ["shark", "corsair"]) expect(next.find((one) => one.kind === kind)!.sizes[1] * sea.scale.grows, kind).toBeCloseTo(sea.places.at(-1)!.lives.find((one) => one.kind === kind)!.sizes[1], 5);
  expect(next.find(({ kind }) => kind === "carp")!.sizes[1]).toBeLessThan(1.6);
});
it("tells each crossing once, brings a treat within five seconds, and nobody whom you have outgrown hunts you again", () => {
  // Whoever crosses with a sock and swims off quickly may be ahead of it once: 2 of 125 crossings took longer.
  const late = new Set<string>();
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
      if (truth.time - since > 5) late.add(`${seed} ${of}`);
      expect(truth.time - since, `${seed} ${of}`).toBeLessThan(10);
      expect(truth.place).toBeGreaterThanOrEqual(place), (place = truth.place);
      expect(truth.you.width).toBeGreaterThan(0.94 * truth.sea.places[truth.place]!.least);
    }
    expect(crossed).toEqual([1, 2].slice(0, crossed.length)), expect(crossed.length).toBeGreaterThan(0);
  }
  expect([...late].length, [...late].join()).toBeLessThanOrEqual(1);
});
it("lets one find the great fish soon after it fits", () => {
  for (const name of ["good", "middle", "beginner"]) {
    const finds = SEEDS.map((seed) => stays(name, seed)).filter(({ giant }) => giant < Infinity).map((one) => one.finds).toSorted((a, b) => a - b);
    expect(finds.length, name).toBeGreaterThanOrEqual(7), expect(finds[finds.length >> 1], name).toBeLessThan(30), expect(finds.at(-1), name).toBeLessThan(60);
  }
});
it("lets a table shelter whoever is small enough, and nobody else gets in", () => {
  const depth = 1, kept = { seed: 7, depth, unit: 0.1, time: 0, size: 0.1, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 };
  let rushes = 0, near = 0;
  for (const [width, isIn] of [[1, true], [1.98, false]] as const) {
    const rules = createRules({ seed: 7, aspect: 1.6, kept: { ...kept, width } }), { truth } = rules, you = truth.you as { x: number; y: number };
    rules.press(), rules.step(1 / 60, null);
    const { x, under, long } = solidsIn(truth, truth.view.x - 90, truth.view.x + 90)[0]!;
    you.x = x - long - 1.5 * width, you.y = 0.5 * width;
    for (let i = 0; i < 300; i++) (truth.creatures as unknown[]).length = 0, rules.step(1 / 60, { x: Math.max(-1, Math.min(1, x - you.x)), y: -0.4 });
    expect(Math.abs(you.x - x) < 0.8 && you.y < under, `${width} wide`).toBe(isIn);
    if (!isIn) continue;
    // There nobody gets you, for a whole minute.
    for (let i = 0; i < 3600; i++) {
      for (const event of rules.step(1 / 60, { x: Math.max(-1, Math.min(1, x - you.x)), y: -0.3 })) if (event.kind === "seen") rushes++; else expect(event.kind).not.toBe("swallowed");
      for (const one of truth.creatures) if (truth.sea.places[truth.place]!.fears === one.kind) near++, expect(Math.abs(one.x - x) < long && one.y < under, "a hunter below the table").toBe(false);
    }
  }
  expect(near).toBeGreaterThan(300), expect(rushes).toBe(0);
});
it("leads through the Coral Garden too, with the carp ordinary from the beginning, and up to a seahorse that is swallowed from below", () => {
  for (const name of ["good", "middle", "beginner"]) {
    const runs = SEEDS.map((seed) => stays(name, seed, 400, 1)), finds = runs.map((one) => one.finds).toSorted((a, b) => a - b);
    expect(runs.filter(({ giant }) => giant < Infinity).length, name).toBeGreaterThanOrEqual(7), expect(finds[4]!, name).toBeLessThan(30);
    for (const { places: [lagoon] } of runs) expect(lagoon!.kinds.get("carp") ?? 0, name).toBeGreaterThan(1), expect(lagoon!.gap, name).toBeLessThan(5);
  }
});
it("hides whoever is calm in a grove, and not whoever darts about in it", () => {
  const kept = { seed: 7, depth: 2, unit: 0.2, time: 0, size: 0.2, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 };
  const seen = (isCalm: boolean): { rushes: number; shade: number } => {
    let rushes = 0, shade = 0;
    for (const seed of SEEDS) {
      const rules = createRules({ seed, aspect: 1.6, kept: { ...kept, seed } }), { truth } = rules, you = truth.you as { x: number; y: number };
      rules.press(), rules.step(1 / 60, null);
      const { x, half } = grovesIn(truth, truth.view.x - 60, truth.view.x + 60)[0]!;
      you.x = x, you.y = 7;
      for (let i = 0; i < 3600 && truth.phase === "running"; i++) {
        for (let k = truth.creatures.length - 1; k >= 0; k--) if (truth.creatures[k]!.kind !== truth.sea.places[truth.place]!.fears) (truth.creatures as unknown[]).splice(k, 1);
        const side = isCalm ? x - you.x : Math.floor(i / 34) % 2 ? 1 : -1;
        for (const event of rules.step(1 / 60, truth.inside ? null : { x: Math.max(-0.5, Math.min(0.5, side)) * (isCalm ? 1 : 2), y: Math.max(-0.4, Math.min(0.4, 7 - you.y)) })) if (event.kind === "seen" && i > 120) rushes++;
        if (Math.abs(you.x - x) > half) you.x = x;
        shade += truth.shade / (3600 * SEEDS.length);
      }
    }
    return { rushes, shade };
  };
  const calm = seen(true), wild = seen(false);
  expect(calm.shade).toBeGreaterThan(0.85), expect(calm.rushes).toBe(0), expect(wild.shade).toBeLessThan(0.4), expect(wild.rushes).toBeGreaterThan(5);
});
it("never makes anybody less edible by growing, from the beginning of the run to the third sea", () => {
  const ranks = { large: 0, even: 0, sock: 1, food: 2 } as const;
  let steps = 0;
  for (const depth of [0, 1, 2]) for (const kind of new Set(seaOf(depth, 7).places.flatMap(({ lives }) => lives.map(({ kind }) => kind)))) {
    const sea = seaOf(depth, 7), size = Math.max(...sea.places.flatMap(({ lives }) => lives.filter((one) => one.kind === kind).map(({ sizes }) => sizes[1])));
    let was: "food" | "even" | "large" | "sock" = "large", before = 0;
    for (let width = 1; width < sea.giant.width / 1.7; width += 0.002) {
      const place = sea.places.findLastIndex(({ from }) => from <= width);
      if (!sea.places[place]!.lives.some((one) => one.kind === kind)) { (was = "large"), (before = 0); continue; }
      const world = { truth: { sea, place }, you: { width, like: width } } as unknown as Parameters<typeof fitTo>[0], fit = fitTo(world, kind, size, was);
      // For somebody who comes just now as well as for one that is there already.
      for (const now of [fit, fitTo(world, kind, size, "large")]) expect(ranks[now], `${kind} of ${size.toFixed(2)} in sea ${depth + 1} at ${width.toFixed(2)}: ${was}, then ${now}`).toBeGreaterThanOrEqual(now === fit ? before : Math.min(before, 1));
      (was = fit), (before = ranks[fit]), steps++;
    }
  }
  expect(steps).toBeGreaterThan(5000);
});
it("lets the water fall as softly as it rises when one goes on near the top, so that neither you nor the picture jump", () => {
  for (const depth of [3, 5, 6, 7]) {
    const rules = createRules({ seed: 7, aspect: 1.6, kept: { seed: 7, depth, unit: 0.1, time: 0, size: 0.1, width: 1.3, y: 30, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, you = truth.you as unknown as { x: number; y: number; full: number };
    rules.press();
    let isOver = false, quickest = 0;
    for (let i = 0; i < 60 * 10; i++) {
      if (i === 120) you.full = 1.4;
      const { y } = truth.view, own = you.y;
      for (const one of truth.creatures as unknown as { x: number }[]) one.x = you.x + 1e4;
      rules.step(1 / 60, { x: 0.5, y: 0.8 });
      isOver ||= truth.place > 0, quickest = Math.max(quickest, (60 * Math.max(Math.abs(truth.view.y - y), i > 60 && depth !== 3 ? Math.abs(you.y - own) : 0)) / truth.view.tall);
    }
    expect(isOver, `sea ${depth + 1}`).toBe(true), expect(quickest, `sea ${depth + 1}`).toBeLessThan(depth === 3 ? 3 : 1.2);
  }
});
