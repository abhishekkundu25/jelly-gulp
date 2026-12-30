import { expect, it } from "vitest";
import type { GameEvent, Kept, Wish } from "../src/contract.ts";
import { DARK, lightAt, lureAt } from "../src/rules/dark.ts";
import { createRules } from "../src/rules/index.ts";
import type { Swimmer } from "../src/rules/world.ts";
import { HANDS } from "./hands.ts";

const DT = 1 / 60, keptAt = (depth: number, seed: number): Kept => ({ seed, depth, unit: 0.1 * 1.95 ** depth, time: 0, size: 0.1, width: 1, y: 14, pearls: 3, colour: 1, row: 0, hand: 0 });
const MIDNIGHT = 7, begin = (seed: number, depth = MIDNIGHT) => { const rules = createRules({ seed, aspect: 1.6, kept: keptAt(depth, seed), runs: 9 }); rules.press(); return rules; };
/** Swims until an angler waits near you, with nobody else who hunts, and puts you beside its lure. */
function waits(seed: number) {
  const rules = begin(seed), { truth } = rules, you = truth.you as unknown as Swimmer & { safe: number };
  for (let i = 0; i < 60 * 180; i++) {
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
it("lets go whoever takes fright and is off at once, and catches whoever stays", () => {
  /** What one does after a quarter of a second of fright: `x` and `y` point from the angler to you. */
  const ways: Readonly<Record<string, (x: number, y: number, one: Swimmer, seed: number) => Wish | null>> = {
    "stays": () => null, "swims off over it": (_x, _y, one) => ({ x: -one.roll * 0.3, y: 0.95 }), "swims straight off": (x, y) => ({ x, y }), "dashes straight off": (x, y) => ({ x, y, dash: true }),
    "swims aside": (x, y, _one, seed) => aside(x, y, seed, false), "dashes aside": (x, y, _one, seed) => aside(x, y, seed, true),
  }, aside = (x: number, y: number, seed: number, dash: boolean): Wish => { const side = Math.sign(x || 1) * (seed % 2 ? 1 : -1); return { x: 0.6 * x - 0.8 * side * y, y: 0.6 * y + 0.8 * side * x, dash }; }, SEEDS = 20, got: Record<string, number> = {};
  for (const [name, way] of Object.entries(ways)) for (let seed = 1; seed <= SEEDS; seed++) {
    const { rules, one, you } = waits(seed);
    let since = -1, isCaught = false;
    for (let i = 0; i < 60 * 25 && since < 60 * 2.5 && !isCaught; i++) {
      const [x, y] = lureAt(one), far = Math.hypot(x - you.x, y - you.y) || 1, offX = you.x - one.x, offY = you.y - one.y, off = Math.hypot(offX, offY) || 1;
      for (const other of rules.truth.creatures as Swimmer[]) if (other !== one && other.kind !== "lantern" && /* You would go along with it. */ other.id !== rules.truth.you.sockOf) other.x = you.x + 1e4;
      you.safe = 0, one.calm = since < 0 ? Math.min(one.calm, 0) : one.calm;
      const now = rules.step(DT, since < 0 ? { x: (x - you.x) / far, y: (y - you.y) / far } : since < 15 ? null : way(offX / off, offY / off, one, seed));
      if (now.some(({ kind }) => kind === "bait")) since = 0; else if (since >= 0) since++;
      isCaught = now.some(({ kind }) => kind === "swallowed");
    }
    expect(since, `seed ${seed} bites`).toBeGreaterThanOrEqual(0);
    if (!isCaught) got[name] = (got[name] ?? 0) + 1 / SEEDS;
  }
  for (const name of ["swims off over it", "swims straight off", "dashes straight off", "dashes aside"]) expect(got[name], name).toBeGreaterThanOrEqual(0.8);
  expect(got["swims aside"], "swims aside").toBeGreaterThanOrEqual(0.35), expect(got["swims aside"]).toBeLessThanOrEqual(0.75);
  expect(got["stays"] ?? 0, "stays").toBeLessThanOrEqual(0.3);
});
it("leaves after two tries: its light goes out, it bites no more, and only far off it tries again", () => {
  let left = 0;
  for (const seed of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const { rules, one, you } = waits(seed);
    let since = -1, tries = 0, nearest = 0, isCaught = false;
    // Twice one falls for it, and dashes straight off after a quarter of a second of fright.
    for (let i = 0; i < 60 * 60 && !(tries === 2 && since > 60 * 2) && !isCaught; i++) {
      const [x, y] = lureAt(one), far = Math.hypot(x - you.x, y - you.y) || 1, offX = you.x - one.x, offY = you.y - one.y, off = Math.hypot(offX, offY) || 1;
      for (const other of rules.truth.creatures as Swimmer[]) if (other !== one && other.kind !== "lantern") other.x = you.x + 1e4;
      you.safe = 0, one.calm = since < 0 ? Math.min(one.calm, 0) : one.calm;
      const now = rules.step(DT, since < 0 ? { x: (x - you.x) / far, y: (y - you.y) / far } : since < 15 ? null : { x: offX / off, y: offY / off, dash: true });
      if (now.some(({ kind }) => kind === "bait")) since = 0, tries++; else if (since >= 0 && since++ > 60 * 2.5 && tries < 2) since = -1;
      isCaught = now.some(({ kind }) => kind === "swallowed");
    }
    if (isCaught || tries < 2 || Math.abs(one.x - you.x) > DARK.lure.off) continue;
    // Whoever stays near it then sees it go, however ready it would be.
    nearest = Math.abs(one.x - you.x);
    for (let i = 0; i < 60 * 4 && Math.abs(one.x - you.x) < DARK.lure.off; i++) {
      for (const other of rules.truth.creatures as Swimmer[]) if (other !== one && other.kind !== "lantern") other.x = you.x + 1e4;
      you.safe = 0, one.calm = Math.min(one.calm, 0);
      expect(rules.step(DT, null).some(({ kind }) => kind === "bait"), `seed ${seed} bites a third time`).toBe(false);
    }
    expect(one.lit ?? 0, `seed ${seed} light`).toBeLessThan(0.2), expect(Math.abs(one.x - you.x), `seed ${seed} goes`).toBeGreaterThan(nearest + 1), left++;
  }
  expect(left, "seen leaving").toBeGreaterThanOrEqual(4);
});
