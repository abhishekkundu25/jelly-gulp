// What a dash is, does and costs (src/rules/boost.ts).
import { expect, it } from "vitest";
import type { GameEvent, Rules, Wish } from "../src/contract.ts";
import { createRules } from "../src/rules/index.ts";
import type { Swimmer } from "../src/rules/world.ts";
import { PAGE } from "./hands.ts";

const DT = 1 / 60, RIGHT: Wish = { x: 1, y: 0 }, HELD: Wish = { x: 1, y: 0, dash: true };
/** A calm sea, with you in the middle of it, as wide as this. */
function calm(width: number, seed = 5): { rules: Rules; go: (wish: Wish | null, seconds: number, each?: () => void) => GameEvent[]; alone: (keep?: Swimmer) => void; meets: () => Swimmer } {
  const rules = createRules({ seed, aspect: PAGE.width / PAGE.height, width }), { truth } = rules, you = truth.you as { x: number; y: number; width: number };
  let kept: Swimmer | undefined;
  const alone = (keep?: Swimmer): void => { kept = keep ?? kept; for (const one of truth.creatures as Swimmer[]) if (one !== kept) one.x = you.x + 1e4; };
  const go = (wish: Wish | null, seconds: number, each?: () => void): GameEvent[] => { const told: GameEvent[] = []; for (let time = 0; time < seconds - 1e-6; time += DT) alone(), told.push(...rules.step(DT, wish)), each?.(); return told; };
  /** Somebody of those that come, alone with you. */
  const meets = (): Swimmer => { for (;;) { rules.step(DT, null); const one = (truth.creatures as Swimmer[]).find((other) => !other.heldBy && other.id !== truth.giant.id); if (one) return (one.x = you.x + 13), alone(one), one; } };
  rules.press(), (you.y = 30), go(RIGHT, 1), go(null, 1);
  return { rules, go, alone, meets };
}
const states = (told: readonly GameEvent[]): string[] => told.flatMap((event) => (event.kind === "dash" ? [event.state] : []));

it("shoots off at once but softly, 1.6 to 1.8 times as fast, and never more than a height of the picture a second", () => {
  for (const width of [1.3, 2, 2.86]) {
    const { rules: { truth }, go } = calm(width), speeds: number[] = [];
    go(RIGHT, 0.8);
    const usual = truth.you.speed, short = truth.view.tall;
    go(HELD, 1, () => speeds.push(truth.you.speed));
    const top = Math.max(...speeds), there = speeds.findIndex((speed) => speed > usual + 0.8 * (top - usual)) * DT;
    expect(top / usual, `${width}`).toBeGreaterThan(1.6), expect(top / usual).toBeLessThan(1.8), expect(top / short).toBeLessThan(1);
    expect(there).toBeGreaterThan(0.05), expect(there).toBeLessThan(0.2);
    const after: number[] = [];
    go(RIGHT, 1, () => after.push(truth.you.speed));
    // No jolt as it ends.
    for (let i = 1; i < after.length; i++) expect(Math.abs(after[i]! - after[i - 1]!)).toBeLessThan(0.08 * usual);
    expect(after[Math.round(0.6 / DT)]! / usual).toBeLessThan(1.1);
  }
});
it("bends its way more widely while it lasts", () => {
  const bends = (wish: Wish): number => { const { rules: { truth }, go } = calm(2); go(wish, 0.5); let least = Infinity, was = truth.you.heading; go({ ...wish, x: 0, y: 1 }, 0.4, () => { least = Math.min(least, (truth.you.speed * DT) / (Math.abs(truth.you.heading - was) + 1e-6)), (was = truth.you.heading); }); return least; };
  // The radius of the tightest bend.
  expect(bends(HELD)).toBeGreaterThan(1.8 * bends(RIGHT));
});
it("costs little when it is short, more and more when it is long, and never makes you smaller than the place has as its least", () => {
  const costs = (seconds: number): number => { const { rules: { truth }, go } = calm(2); go(HELD, seconds), go(null, 3); return 1 - truth.you.width / 2; };
  expect(costs(0.4)).toBeGreaterThan(0.005), expect(costs(0.4)).toBeLessThan(0.025);
  expect(costs(1.7)).toBeGreaterThan(0.06), expect(costs(1.7)).toBeLessThan(0.14), expect(costs(1.7)).toBeGreaterThan(4 * costs(0.4));
  // Whoever holds on by habit gets on all the same.
  expect(costs(20) - costs(4)).toBeLessThan(0.12);
  const { rules: { truth }, go } = calm(0.95);
  for (let i = 0; i < 12; i++) go(HELD, 1.5), go(null, 1.5, () => expect(truth.you.width).toBeGreaterThan(0.895));
});
it("only sputters when you are as small as one can be", () => {
  const { rules: { truth }, go } = calm(0.9), told = go(HELD, 1);
  expect(states(told)).toEqual(["empty"]), expect(truth.you.breath).toBe(0), expect(truth.you.dash).toBe(0), expect(truth.trail).toHaveLength(0);
});
it("tells when it begins and ends, once each", () => {
  const { go } = calm(2);
  expect(states([...go(HELD, 0.05), ...go(null, 1)])).toEqual(["begins", "ends"]);
});
it("leaves half of what it cost in the water for six seconds, and one can have that back", () => {
  const { rules: { truth }, go } = calm(2);
  go(HELD, 1.2), go(null, 0.8);
  const you = truth.you as unknown as { full: number }, small = you.full, gave = 4 - small ** 2, drops = truth.trail.length;
  expect(drops).toBeGreaterThan(14), expect(drops).toBeLessThan(30);
  go({ x: -1, y: 0 }, 2.5);
  const back = (you.full ** 2 - small ** 2) / gave;
  expect(back).toBeGreaterThan(0.25), expect(back).toBeLessThan(0.55);
  const other = calm(2);
  other.go(HELD, 1), other.go(RIGHT, 6.6), expect(other.rules.truth.trail).toHaveLength(0);
});
it("does not turn gold into something else", () => {
  const { rules: { truth }, go, meets } = calm(2), one = meets(), fits = new Set<string>();
  go(null, 0.1), Object.assign(one, { width: 0.79 * 2, rests: 0.79 * 2, blows: 1, fit: "food", flees: 0, hunts: false });
  go(HELD, 1.6, () => { (one.x = truth.you.x - 6), (one.y = truth.you.y + 4), fits.add(one.fit); });
  expect(truth.creatures).toContain(one), expect([...fits]).toEqual(["food"]);
});

/** A hunter begins to rush at you from behind. How often it gets you, of so many times. */
function rushes(holds: (time: number) => Wish): number {
  let caught = 0;
  for (let n = 0; n < 12; n++) {
    const { rules: { truth }, go, meets } = calm(2, 20 + n), one = meets(), { you } = truth;
    go(RIGHT, 0.4);
    Object.assign(one, { kind: "shark", half: 1.45, hunts: true, flees: 0, width: 2.9, rests: 2.9, blows: 1, fit: "sock", x: you.x - 5.2 - 0.12 * n, y: you.y + 0.1 * (n - 6), vx: 5, vy: 0, heading: 0, pitch: 0, side: 1, roll: 1, turning: 9, calm: -1, rushes: 0, mood: "rushes", left: 0.85, long: 0.8, shown: 9, aims: 0 });
    let time = 0;
    for (; time < 3.5; time += DT) if (go(holds(time), DT).some(({ kind }) => kind === "swallowed")) { caught++; break; }
  }
  return caught;
}
it("does not save whoever only flees straight on for long, but whoever gets out of the way", () => {
  expect(rushes(() => HELD), "straight on").toBeGreaterThanOrEqual(6);
  expect(rushes((time) => (time < 0.4 ? { x: 0.1, y: 1, dash: true } : { x: 0.1, y: 1 })), "aside").toBe(0);
});
