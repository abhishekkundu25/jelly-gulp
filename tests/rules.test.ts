import type { Lives } from "../src/contract.ts";
import { seaOf } from "../src/seas/index.ts";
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
it("goes back threefold after a giant, in small steps, and nobody sees the numbers change", () => {
  const rules = createRules({ seed: 3, aspect: 1.6, width: 6 }), by = HANDS["good"]!(3);
  for (let time = 0; time < 300 && rules.truth.phase !== "pulling"; time += 1 / 60) rules.step(1 / 60, by(rules, 1 / 60));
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
  expect(isThere).toBe(true), expect(last[0]! / first[0]!).toBeCloseTo((seaOf(0, 3).scale.grows * seaOf(0, 3).scale.start) / seaOf(1, 3).scale.start, 1);
  expect(rules.truth.you.width).toBeCloseTo(1, 5), expect(rules.truth.depth).toBe(1);
});
it("goes on with a run that was left", () => {
  const rules = createRules({ seed: 4, aspect: 1.6 }), by = HANDS["good"]!(4);
  for (let time = 0; time < 40; time += 1 / 60) rules.step(1 / 60, by(rules, 1 / 60));
  const kept = rules.keep()!, again = createRules({ seed: 9, aspect: 1.6, kept: JSON.parse(JSON.stringify(kept)) });
  expect(again.truth.phase).toBe("waiting"), expect(again.truth.you.width).toBeCloseTo(kept.width, 5), expect(again.truth.size).toBe(rules.truth.size), expect(again.truth.you.pearls).toBe(rules.truth.you.pearls);
  again.press(), again.step(1, null);
  expect(again.truth.phase).toBe("running");
  // While the picture goes back one is already in the next sea.
  for (let time = 0; time < 400 && rules.truth.phase !== "pulling"; time += 1 / 60) rules.step(1 / 60, by(rules, 1 / 60));
  if (rules.truth.phase === "pulling") expect(rules.keep()).toMatchObject({ depth: rules.truth.depth + 1, width: 1 });
});
it("makes toys of those that are about as large as you, and dazes whoever they hit", () => {
  let bumps = 0, knocks = 0;
  for (let seed = 1; seed <= 24; seed++) {
    // No level has any now. One is let in here.
    const { places } = seaOf(1, seed) as unknown as { places: { lives: Lives[] }[] };
    if (!places[0]!.lives.some(({ kind }) => kind === "bottle")) places[0]!.lives.push({ kind: "bottle", sizes: [1.02, 1.10], shoal: [1, 1], often: 2, flees: 0.2 });
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth: 1, unit: 0.03, time: 0, size: 0.03, width: 1, y: 9, pearls: 3, colour: 1, row: 0, hand: 0 } }), by = HANDS["middle"]!(seed);
    for (let time = 0; time < 120; time += 1 / 60) for (const event of rules.step(1 / 60, by(rules, 1 / 60))) {
      const one = event.kind === "bump" || event.kind === "knock" ? rules.truth.creatures.find(({ id }) => id === (event.kind === "bump" ? event.id : event.on)) : undefined;
      if (event.kind === "bump" && one?.fit === "even") bumps++, expect(one.speed).toBeGreaterThan(0);
      if (event.kind === "knock") knocks++, expect(["sleepy", "flies"]).toContain(one!.mood);
    }
  }
  expect(bumps).toBeGreaterThan(20), expect(knocks).toBeGreaterThan(3);
});
it("slows time down softly at a feast, a sock and a burst, never by more than half, and never at a usual gulp", () => {
  const rules = createRules({ seed: 2, aspect: 1.6 }), by = HANDS["good"]!(2);
  let real = 0, stood = 0, feasts = 0, was = 1, calm = 9;
  for (; real < 120; real += 1 / 120) { const events = rules.step(1 / 120, by(rules, 1 / 120)); stood += (1 - rules.truth.pace) / 120; if (events.some((event) => event.kind === "gulp" && event.isFeast)) feasts++; if (events.some((event) => (event.kind === "gulp" && event.isFeast) || event.kind === "sock" || event.kind === "burst" || event.kind === "pull")) calm = 0; const { pace } = rules.truth; calm += 1 / 120, expect(pace).toBeGreaterThanOrEqual(0.5), expect(Math.abs(pace - was)).toBeLessThan(0.06), (was = pace); if (calm > 0.6) expect(pace).toBe(1); }
  expect(feasts).toBeGreaterThan(3), expect(stood / real).toBeGreaterThan(0.004), expect(stood / real).toBeLessThan(0.05);
});
