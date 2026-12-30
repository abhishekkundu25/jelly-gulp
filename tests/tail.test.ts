// The great fish that rests can only be had from behind. Nobody has to know that, and nobody is held who wants something else.
import { expect, it } from "vitest";
import type { Wish } from "../src/contract.ts";
import { noseX, noseY } from "../src/core.ts";
import { createRules } from "../src/rules/index.ts";
import type { Swimmer } from "../src/rules/world.ts";
import { HANDS } from "./hands.ts";
import { middle } from "./middle.ts";

it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])("lets whoever only aims at the middle of the great fish of level %i get hold of its tail", (level) => {
  // Before the last one there is a whole fight, so more of them are played: one in fifty takes long there, and it is the share that counts.
  const isLast = level === 12, all = Array.from({ length: isLast ? 24 : 6 }, (_, i) => i + 1).flatMap((seed) => [middle(level, seed, false), middle(level, seed, false, true)]).filter((one) => one !== null);
  expect(all.length, "met").toBeGreaterThan(2);
  for (const { takes, from } of all) expect(takes, `from ${from.toFixed(1)}: seconds from the first touch`).toBeLessThan(isLast ? 30 : 13);
  if (isLast) expect(all.filter(({ takes }) => takes < 13).length / all.length, "within 13 seconds").toBeGreaterThan(0.9);
}, 60000);

/** Beside the great fish of a level, that rests: so far along it, in parts of its length, and close to its skin. */
function beside(level: number, part: number, side: number): { rules: ReturnType<typeof createRules>; you: Swimmer; great: Swimmer; wishes: (along: number, into: number) => Wish; along: () => number; goes: (seconds: number, wish: () => Wish) => void } {
  for (let seed = 1; seed < 20; seed++) {
    const rules = createRules({ seed, runs: 9, aspect: 1.6, kept: { seed, depth: level - 1, unit: 0.1, time: 0, size: 0.1, width: 1.6, y: 7, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, you = truth.you as unknown as Swimmer & { full: number; safe: number }, hand = HANDS.good!(seed);
    rules.press();
    for (let i = 0; i < 60 * 120 && truth.depth === level - 1; i++) {
      const great = (truth.creatures as Swimmer[]).find(({ id }) => id === truth.giant.id);
      if (great && truth.phase === "running" && truth.giant.state === "rests" && !truth.you.sockOf && !truth.inside && Math.abs(great.x - truth.view.x) < 0.5 * truth.view.wide && Math.hypot(great.vx, great.vy) < 0.4) {
        const cos = noseX(great), sin = noseY(great), long = part * great.half * great.width, off = side * (great.thick * great.width + 0.42 * you.width);
        Object.assign(you, { x: great.x + long * cos - off * sin, y: great.y + long * sin + off * cos, vx: 0, vy: 0 });
        return { rules, you, great, wishes: (along, into) => ({ x: along * cos + into * side * sin, y: along * sin - into * side * cos }), along: () => (you.x - great.x) * cos + (you.y - great.y) * sin, goes: (seconds, wish) => { for (let n = 0; n < 60 * seconds; n++) you.safe = 9, rules.step(1 / 60, wish()); } };
      }
      you.full = Math.max(you.full, Math.min(truth.sea.giant.width / 1.62, 1.002 * you.full)), you.safe = 9;
      const x = great ? great.x - you.x : 0, y = great ? great.y - you.y : 0, far = Math.hypot(x, y), rests = truth.giant.state === "rests" && far > 0;
      rules.step(1 / 60, !rests ? hand(rules, 1 / 60) : far > 8 ? { x: x / far, y: y / far } : null);
    }
  }
  throw new Error(`no great fish rests in level ${level}`);
}
it("draws whoever holds against its back to its tail", () => {
  const { along, goes, wishes } = beside(9, 0, 1), from = along();
  goes(1.5, () => wishes(0, 1));
  expect(along()).toBeLessThan(from - 1.5);
});
it("holds nobody who swims by, close to its skin and a little towards it", () => {
  for (const way of [1, -1]) {
    const { along, goes, wishes } = beside(9, -0.3, 1), from = along();
    goes(0.8, () => wishes(way, 0.3));
    expect((along() - from) * way, `towards its ${way > 0 ? "head" : "tail"}`).toBeGreaterThan(2);
  }
});
it("lets go at once whoever turns away, and draws nobody at its face", () => {
  const { you, great, along, goes, wishes } = beside(9, 0, 1), off = (): number => Math.hypot(you.x - great.x, you.y - great.y);
  goes(0.8, () => wishes(0, 1));
  const far = off(), at = along();
  goes(0.6, () => wishes(0.5, -0.85));
  expect(off()).toBeGreaterThan(far + 1), expect(along()).toBeGreaterThan(at - 0.6);
  const face = beside(9, 0.42, 1), before = face.along();
  face.goes(1.5, () => face.wishes(0, 1));
  expect(face.along()).toBeGreaterThan(before - 0.6);
});
