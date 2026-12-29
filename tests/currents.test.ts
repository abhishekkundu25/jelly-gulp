import { expect, it } from "vitest";
import type { Kept, Song } from "../src/contract.ts";
import { carry, CURRENTS, currentsOf, driftAt, homeOf, lineAt, runsAt, SONG, songsAt } from "../src/rules/currents.ts";
import { createRules } from "../src/rules/index.ts";
import { quick } from "../src/rules/numbers.ts";
import { SWIM } from "../src/rules/swim.ts";
import { seaOf } from "../src/seas/index.ts";
import { HANDS } from "./hands.ts";

const DT = 1 / 60, ROAD = 8, TALL = 40, SEEDS = [1, 2, 3, 4, 5, 6, 7, 8], all = (seed: number, from = -300, to = 300) => { const sea = seaOf(ROAD, seed); return currentsOf(sea, from, to, TALL, homeOf(sea, 0)); };
const keptAt = (depth: number, seed: number): Kept => ({ seed, depth, unit: 0.1 * 1.95 ** depth, time: 0, size: 0.1, width: 1, y: 14, pearls: 3, colour: 1, row: 0, hand: 0 });

it("are the same for the same seed, wherever one looks from, and no other sea has any", () => {
  for (const seed of SEEDS) {
    expect(all(seed)).toEqual(all(seed));
    const near = all(seed, -40, 40), wide = all(seed).filter(({ id }) => near.some((one) => one.id === id));
    expect(near).toEqual(wide);
  }
  expect(all(1)).not.toEqual(all(2));
  const rules = createRules({ seed: 3, aspect: 1.6, kept: keptAt(3, 3), runs: 9 });
  rules.press(), rules.step(DT, null), expect(rules.truth.currents).toBeUndefined();
});
it("run strongest in their middle, stay in the water, and end softly", () => {
  for (const seed of SEEDS) for (const one of all(seed)) for (let k = 1; k < 20; k++) {
    const x = one.from + ((one.to - one.from) * k) / 20, [y] = lineAt(one, x);
    expect(y, `${seed} ${one.id}`).toBeGreaterThan(1.2), expect(y).toBeLessThan(TALL - 1);
    expect(runsAt(one, x, y)).toBeGreaterThanOrEqual(runsAt(one, x, y + 0.3 * one.wide)), expect(runsAt(one, x, y + 0.51 * one.wide)).toBe(0);
    expect(runsAt(one, one.from + 0.01, y)).toBeLessThan(0.02);
  }
});
it("carry somebody, and let go of whoever wants out, to every side and even against them", () => {
  const fast = SWIM.fast * quick(1);
  for (const seed of SEEDS) for (const one of all(seed).slice(0, 6)) {
    const x = 0.5 * (one.from + one.to), [y] = lineAt(one, x), alone = [one], you = { x, y, width: 1 };
    for (let t = 0; t < 1; t += DT) carry(you, alone, DT);
    expect((you.x - x) * one.way, "carried").toBeGreaterThan(0.5 * CURRENTS.fast * fast);
    for (const side of [1, -1]) {
      const out = { x, y, width: 1 };
      let time = 0;
      for (; time < 3 && runsAt(one, out.x, out.y, 0.2) > 0; time += DT) carry(out, alone, DT), (out.y += side * fast * DT);
      expect(time, `out ${side}`).toBeLessThan(1);
    }
    const against = { x, y, width: 1 };
    for (let t = 0; t < 2; t += DT) carry(against, alone, DT), (against.x -= one.way * fast * DT);
    expect((against.x - x) * -one.way, "against it").toBeGreaterThan(0);
  }
});
it("lead to the whale from both sides", () => {
  for (const seed of SEEDS) {
    const sea = seaOf(ROAD, seed), home = homeOf(sea, 0);
    for (const side of [1, -1]) {
      const start = home[0] - side * 120, here = currentsOf(sea, start - 400, start + 400, TALL, home), to = here.find(({ leads, way }) => leads === "giant" && way === side)!, one = { x: start, y: lineAt(to, start)[0], width: 1 };
      for (let t = 0; t < 40; t += DT) carry(one, [to], DT);
      expect(Math.hypot(one.x - home[0], one.y - home[1]), `${seed} ${side}`).toBeLessThan(CURRENTS.before + CURRENTS.ends);
    }
  }
});
it("sings now and then, as a ring from where the whale is, and tells it once", () => {
  for (const seed of [1, 2, 3]) {
    const rules = createRules({ seed, aspect: 1.6, kept: keptAt(ROAD, seed), runs: 9 }), { truth } = rules, times: number[] = [];
    let before: readonly Song[] = [];
    rules.press();
    const by = HANDS["good"]!(seed);
    let carried = 0, rides = 0;
    for (let i = 0; i < 60 * 80; i++) {
      for (const event of rules.step(DT, by(rules, DT))) { if (event.kind === "song") times.push(truth.time), expect(truth.songs!.some(({ x, since }) => x === event.x && since < 0.1)).toBe(true); if (event.kind === "ride") rides++; }
      // A ring that is on its way never jumps, also when the whale itself comes.
      for (const { x, y, since } of truth.songs ?? []) { const old = before.find((one) => since >= one.since && since - one.since < 0.2); if (old) expect([x, y]).toEqual([old.x, old.y]); }
      before = truth.songs ?? [];
      carried = Math.max(carried, truth.carried ?? 0);
      if (truth.phase !== "running") break;
    }
    expect(times.length, `seed ${seed}`).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThan(SONG.each - SONG.late - 1), expect(times[i]! - times[i - 1]!).toBeLessThan(SONG.each + SONG.late + 1);
    void rides;
  }
  const sea = seaOf(ROAD, 4);
  expect(songsAt(sea, 33, [0, 0])).toEqual(songsAt(sea, 33, [0, 0])), expect(driftAt([], 0, 0, 1)).toBe(0);
});
