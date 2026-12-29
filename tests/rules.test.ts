import { expect, it } from "vitest";
import type { Rules } from "../src/contract.ts";
import { TICK } from "../src/core.ts";
import { createRules } from "../src/rules/index.ts";
import { HANDS } from "./hands.ts";

/** What of the sea a picture shows, in numbers that do not depend on units. */
const seen = ({ truth: { view, you, unit } }: Rules) => [view.wide * unit, view.tall * unit, you.width * unit, (you.x - view.x) * unit, (you.y - view.y) * unit, view.y * unit];
const play = (seed: number, seconds: number, step = 1 / 60) => {
  const rules = createRules({ seed, aspect: 1.6 }), by = HANDS["middle"]!(1), gulps: number[] = [];
  for (let time = 0; time < seconds; time += step) for (const event of rules.step(step, by(rules, step))) if (event.kind === "gulp") gulps.push(rules.truth.time);
  return { gulps, width: rules.truth.you.width, x: rules.truth.you.x };
};
it("is the same for the same seed and the same hand", () => expect(play(5, 20)).toEqual(play(5, 20)));
it("gives something to swallow within the first three seconds", () => { for (let seed = 1; seed <= 12; seed++) expect(play(seed, 8).gulps[0], `seed ${seed}`).toBeLessThan(3); });
it("goes back by ten after a giant, in small steps, and nobody sees the numbers change", () => {
  const rules = createRules({ seed: 3, aspect: 1.6, width: 6 }), by = HANDS["good"]!(3);
  for (let time = 0; time < 90 && rules.truth.phase !== "pulling"; time += 1 / 60) rules.step(1 / 60, by(rules, 1 / 60));
  expect(rules.truth.phase).toBe("pulling");
  let last = (rules.step(TICK, null), seen(rules)), first = last, isThere = false;
  for (let time = 0; time < 8; time += TICK) {
    const events = rules.step(TICK, null), now = seen(rules);
    if (events.some(({ kind }) => kind === "arrived")) isThere = true;
    for (const i of [0, 1, 2]) expect(now[i]! / last[i]!).toBeCloseTo(1, 1);
    for (const i of [3, 4, 5]) expect(Math.abs(now[i]! - last[i]!) / now[1]!, `${i} at ${time}`).toBeLessThan(0.02);
    last = now;
    if (isThere) break;
  }
  expect(isThere).toBe(true), expect(last[0]! / first[0]!).toBeGreaterThan(9.5), expect(last[0]! / first[0]!).toBeLessThan(80);
  expect(rules.truth.you.width).toBeCloseTo(1, 5), expect(rules.truth.depth).toBe(1);
});
