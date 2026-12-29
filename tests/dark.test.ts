import { expect, it } from "vitest";
import type { GameEvent, Kept, Wish } from "../src/contract.ts";
import { darkOf, DARK, lightAt, lureAt } from "../src/rules/dark.ts";
import { createRules } from "../src/rules/index.ts";
import type { Swimmer } from "../src/rules/world.ts";
import { HANDS } from "./hands.ts";

const DT = 1 / 60, keptAt = (depth: number, seed: number): Kept => ({ seed, depth, unit: 0.1 * 1.95 ** depth, time: 0, size: 0.1, width: 1, y: 14, pearls: 3, colour: 1, row: 0, hand: 0 });
const MIDNIGHT = 7, begin = (seed: number, depth = MIDNIGHT) => { const rules = createRules({ seed, aspect: 1.6, kept: keptAt(depth, seed), runs: 9 }); rules.press(); return rules; };
/** Swims until an angler waits near you, with nobody else who hunts, and puts you beside its lure. */
function waits(seed: number) {
  const rules = begin(seed), { truth } = rules, you = truth.you as unknown as Swimmer & { safe: number };
  for (let i = 0; i < 60 * 90; i++) {
    you.safe = 9, rules.step(DT, { x: Math.sin(i / 700) > 0 ? 0.6 : -0.6, y: 0.2 * Math.sin(i / 90) });
    const one = truth.creatures.find(({ kind, heldBy }) => kind === "angler" && !heldBy) as Swimmer | undefined;
    if (one && one.shown > 1) return { rules, one, you };
  }
  throw new Error(`nobody lures with seed ${seed}`);
}

it("is dark at Midnight and nowhere else before it, and there is always light around you", () => {
  for (const depth of [0, 3, 6]) expect(begin(3, depth).truth.dark, `sea ${depth + 1}`).toBeUndefined();
  const rules = begin(3), by = HANDS["good"]!(3);
  for (let i = 0; i < 60 * 40; i++) {
    rules.step(DT, by(rules, DT));
    const { dark, you } = rules.truth;
    expect(dark!.much).toBeGreaterThan(0.5), expect(lightAt(dark!, you.x, you.y)).toBeGreaterThan(0.9);
    for (const { reach, much, x, y } of dark!.glows) expect(reach > 0 && much > 0 && Number.isFinite(x + y)).toBe(true);
  }
});
it("shows whoever hunts before it comes: its eyes are lamps as soon as it wants something", () => {
  const rules = begin(5), { truth } = rules, by = HANDS["good"]!(5);
  let hunts = 0;
  for (let i = 0; i < 60 * 120 && truth.depth === MIDNIGHT; i++) {
    rules.step(DT, by(rules, DT));
    for (const one of truth.creatures) if ((one.mood === "hunts" || one.mood === "winds") && !one.heldBy) hunts++, expect(truth.dark!.glows.some(({ of, much, x }) => of === "eyes" && much > 0.8 && Math.abs(x - one.x) < 1.1 * one.width), one.kind).toBe(true);
  }
  expect(hunts).toBeGreaterThan(60);
});
it("lights its lure when you come near, and after the bite there is half a second before it comes", () => {
  for (const seed of [2, 4, 7]) {
    const { rules, one, you } = waits(seed), told: GameEvent[] = [];
    let bait = -1, rushes = -1;
    for (let i = 0; i < 60 * 25 && rushes < 0; i++) {
      const [x, y] = lureAt(one), far = Math.hypot(x - you.x, y - you.y), wish: Wish = { x: (x - you.x) / far, y: (y - you.y) / far };
      // All others are away, and you are neither tired nor safe.
      for (const other of rules.truth.creatures as Swimmer[]) if (other !== one && other.kind !== "lantern") other.x = you.x + 1e4;
      you.safe = 0, one.calm = Math.min(one.calm, 0);
      const now = rules.step(DT, bait < 0 ? wish : null);
      told.push(...now);
      if (bait < 0 && now.some(({ kind }) => kind === "bait")) bait = i, expect(now.some(({ kind }) => kind === "swallowed"), "caught at once").toBe(false);
      // Whoever is right beside it then is swallowed in the very same step.
      if (bait >= 0 && (one.mood === "rushes" || now.some(({ kind }) => kind === "swallowed"))) rushes = i;
    }
    expect(told.some((event) => event.kind === "light" && event.of === "angler"), `seed ${seed} light`).toBe(true);
    expect(bait, `seed ${seed} bait`).toBeGreaterThan(0), expect((rushes - bait) * DT, `seed ${seed}`).toBeGreaterThan(0.45), expect((rushes - bait) * DT).toBeLessThan(0.75);
  }
});
it("can be left alone, and got away from by whoever goes at once", () => {
  let caught = 0, baits = 0;
  for (const seed of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const { rules, one, you } = waits(seed);
    let since = -1;
    for (let i = 0; i < 60 * 25 && since < 60 * 2.5; i++) {
      const [x, y] = lureAt(one), far = Math.hypot(x - you.x, y - you.y) || 1;
      for (const other of rules.truth.creatures as Swimmer[]) if (other !== one && other.kind !== "lantern") other.x = you.x + 1e4;
      you.safe = 0, one.calm = since < 0 ? Math.min(one.calm, 0) : one.calm;
      // After a quarter of a second of fright one swims off, back and aside, over it.
      const now = rules.step(DT, since < 0 ? { x: (x - you.x) / far, y: (y - you.y) / far } : since < 15 ? null : { x: -one.roll * 0.3, y: 0.95 });
      if (now.some(({ kind }) => kind === "bait")) since = 0, baits++; else if (since >= 0) since++;
      if (now.some(({ kind }) => kind === "swallowed")) { caught++; break; }
    }
  }
  expect(baits).toBe(8), expect(caught).toBeLessThanOrEqual(2);
  void DARK, void darkOf;
});
