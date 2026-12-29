// What a stranger must never meet: a loss that takes everything, a belly without a way out, somebody who looks like food and is not, a size that lies.
import { expect, it } from "vitest";
import type { Kept, Truth } from "../src/contract.ts";
import { fitTo } from "../src/rules/places.ts";
import { createRules } from "../src/rules/index.ts";
import { seaOf, SEAS } from "../src/seas/index.ts";
import { dice } from "../src/core.ts";
import { HANDS } from "./hands.ts";

const DT = 1 / 60, SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const keptAt = (depth: number, seed: number, width = 1): Kept => ({ seed, depth, unit: 0.1 * 1.95 ** depth, time: 0, size: 0.1, width, y: 7, pearls: 3, colour: 1, row: 0, hand: 0 });
/** Puts a hunter's mouth around you: it rushes from close by. */
function feeds(rules: ReturnType<typeof createRules>, kind: string): boolean {
  const { truth } = rules, lives = truth.sea.places[truth.place]!.lives.find((one) => one.kind === kind)!;
  for (let i = 0; i < 60 * 90; i++) {
    const you = truth.you as { x: number; y: number; vx?: number; vy?: number }, one = truth.creatures.find((one) => one.kind === kind && !one.heldBy) as unknown as { x: number; y: number; roll: number; half: number; width: number; mood: string; shown: number; turning: number; hunts: boolean; pitch: number } | undefined;
    if (one?.hunts && one.shown > 1.2 && truth.sea.places.length > 0) one.mood = "rushes", Object.assign(one, { left: 0.5, turning: 9 }), (you.x = one.x + (one.half - 0.45) * one.width * one.roll * Math.cos(one.pitch)), (you.y = one.y + (one.half - 0.45) * one.width * Math.sin(one.pitch));
    if (rules.step(DT, null).some((event) => event.kind === "swallowed")) return true;
  }
  void lives;
  return false;
}
it("lets whoever has lost go on at the beginning of the same sea, in the form they have, with all pearls", () => {
  for (const depth of [0, 1, 2]) {
    const rules = createRules({ seed: 5, aspect: 1.6, kept: depth ? keptAt(depth, 5) : null }), { truth } = rules, { unit } = truth, fears = truth.sea.places[0]!.fears!;
    rules.press();
    while (truth.phase !== "over") expect(feeds(rules, fears), `sea ${depth + 1}`).toBe(true), [...Array(60 * 1100)].some(() => (rules.step(DT, null), !truth.inside || truth.phase === "over"));
    const left = rules.keep()!;
    expect(left, "whoever closes the page").toMatchObject({ depth, width: 1, pearls: 3 });
    for (let i = 0; i < 40; i++) rules.step(DT, null);
    rules.press();
    expect(truth.phase).toBe("running"), expect(truth.depth).toBe(depth), expect(truth.form).toBe(Math.min(6, depth)), expect(truth.you.pearls).toBe(3), expect(truth.you.width).toBeCloseTo(1, 1), expect(truth.unit).toBeCloseTo(unit, 6);
    rules.restart(9), expect(truth.depth).toBe(0), expect(truth.size).toBeCloseTo(0.03, 5);
  }
}, 120000);
it("lets whoever presses four to five times a second out of every hunter, in every sea", () => {
  for (const [depth] of SEAS.entries()) for (const [n, { fears, from }] of seaOf(depth, 7).places.entries()) {
    // Where nobody hunts there is only the great one at the end, and that has tests of its own (kraken.test.ts).
    if (!fears) continue;
    let out = 0;
    const needs: number[] = [];
    for (const seed of SEEDS) {
      const rules = createRules({ seed, aspect: 1.6, runs: 9, kept: keptAt(depth, seed, Math.max(1, 1.02 * from)) }), { truth } = rules, random = dice(seed);
      rules.press(), expect(truth.place).toBe(n), expect(feeds(rules, fears), `${fears}`).toBe(true), needs.push(truth.inside!.needs);
      // Half a second to a second of surprise, then four to five a second, unevenly.
      let next = 0.5 + 0.5 * random(), time = 0, isOut = false;
      while (truth.inside) { if ((time += DT) > next) rules.press(), (next = time + (0.75 + 0.5 * random()) / (4 + random())); isOut = rules.step(DT, null).some(({ kind }) => kind === "burst"); }
      if (isOut) out++;
    }
    expect(out, `${fears} in sea ${depth + 1}, ${needs}`).toBeGreaterThanOrEqual(7);
  }
}, 120000);
it("has nobody about who looks like food and is not", () => {
  for (const depth of SEAS.keys()) {
    const sea = seaOf(depth, 7);
    for (const [place, { least, lives, fears }] of sea.places.entries()) for (const { kind, sizes, wasFeared } of lives) for (let width = least; width < (sea.places[place + 1]?.from ?? sea.giant.width / 1.7); width += 0.01) {
      const fit = fitTo({ truth: { sea, place } as Truth, you: { width, like: width } } as unknown as Parameters<typeof fitTo>[0], kind, sizes[1], "food"), name = `${kind} of ${sizes[1].toFixed(2)} at ${width.toFixed(2)} in ${sea.places[place]!.id}`;
      // Whoever is no food is dark, or has a golden tail.
      expect(fit, name).not.toBe("even"), kind === fears || wasFeared || expect(fit, name).toBe("food");
    }
  }
});
it("never shows a size that is not yours: it falls only when you lose something", () => {
  let socks = 0;
  for (const [name, seed] of [["good", 3], ["middle", 5], ["beginner", 8]] as const) {
    const rules = createRules({ seed, aspect: 1.6 }), by = HANDS[name]!(seed), { truth } = rules;
    let was = 0;
    for (let time = 0; time < 200; time += DT) {
      const { depth } = truth, events = rules.step(DT, by(rules, DT)), loses = truth.phase === "over" || truth.you.dash > 0 || !!truth.inside || events.some(({ kind }) => kind === "spat" || kind === "dash");
      if (events.some((event) => event.kind === "sock" && event.state === "done")) socks++;
      if (!loses && truth.you.safe <= 0) expect(truth.now, `${name} at ${time.toFixed(2)}, sea ${depth + 1}`).toBeGreaterThanOrEqual(0.9999 * was);
      expect(truth.now).toBeLessThanOrEqual(1.0001 * truth.size), (was = truth.now);
    }
  }
  expect(socks).toBeGreaterThan(8);
});
