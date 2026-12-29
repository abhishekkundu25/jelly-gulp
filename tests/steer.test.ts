import { expect, it } from "vitest";
import type { Truth } from "../src/contract.ts";
import { dice, smooth, TICK } from "../src/core.ts";
import { createHand } from "../src/hand/index.ts";
import { createRules } from "../src/rules/index.ts";
import { swim } from "../src/rules/swim.ts";

/** Somebody points at a place, shoots past it, corrects that, and stays there with a hand that trembles. */
function points(seed: number, over: number, tremble: number) {
  const random = dice(seed), gauss = (): number => (random() + random() + random() + random() - 2) * 1.73, hand = createHand(), view = { x: 0, y: 0, wide: 14.9, tall: 9.3 };
  const you = { x: 0, y: 0, vx: 0, vy: 0, heading: 0, pitch: 0, roll: 1, side: 1, turning: 9, heavy: 1, tipping: 0, speed: 0, bend: 0, width: 1 }, truth = { you, view } as unknown as Truth, toSea = (x: number, y: number): readonly [number, number] => [(x / 1440 - 0.5) * view.wide, (0.5 - y / 900) * view.tall];
  const a = 6.2832 * random(), goalX = 720 + 300 * Math.cos(a), goalY = 450 + 300 * Math.sin(a), missX = goalX + 210 * over * gauss(), missY = goalY + 210 * over * gauss(), [seaX, seaY] = toSea(goalX, goalY);
  let shakeX = 0, shakeY = 0, there = Infinity, turns = 0, side = 1, moves = 0;
  for (let time = 0; time < 3; time += TICK) {
    const goes = smooth(0, 0.3, time), mends = smooth(0.5, 0.75, time);
    shakeX += (2.2 * tremble * gauss() - shakeX) * 9 * TICK, shakeY += (2.2 * tremble * gauss() - shakeY) * 9 * TICK;
    hand.mouse(720 + (missX - 720) * goes + (goalX - missX) * mends + shakeX, 450 + (missY - 450) * goes + (goalY - missY) * mends + shakeY);
    swim(you, hand.wish(TICK, truth, toSea), TICK);
    if (Math.hypot(seaX - you.x, seaY - you.y) < 0.7) there = Math.min(there, time);
    const now = Math.sign(Math.cos(you.heading));
    if (time > 1.4) turns += now === side ? 0 : 1, moves = Math.max(moves, Math.hypot(you.vx, you.vy));
    side = now;
  }
  return { there, turns, moves };
}
it("gets where a clumsy hand points, and rests there however much that trembles", () => {
  let turns = 0;
  for (let seed = 1; seed <= 60; seed++) { const one = points(seed, 0.4, 22); expect(one.there, `seed ${seed}`).toBeLessThan(1.6), (turns += one.turns); }
  expect(turns).toBeLessThanOrEqual(4);
  for (let seed = 1; seed <= 20; seed++) { const one = points(seed, 0, 5); expect(one.turns).toBe(0), expect(one.there).toBeLessThan(1.35), expect(one.moves).toBeLessThan(0.15); }
});
it("turns round on the spot, slow or fast, and never flies a circle", () => {
  for (const speed of [0, 2, 7.2]) for (const up of [0, 0.15]) {
    const you = { x: 0, y: 0, vx: speed, vy: 0, heading: 0, pitch: 0, roll: 1, side: 1, turning: 9, heavy: 1, tipping: 0, speed: 0, bend: 0, width: 1 };
    let time = 0, far = 0, high = 0;
    for (; time < 2 && Math.cos(you.heading) > -0.95; time += TICK) swim(you, { x: -1, y: up }, TICK), (far = Math.max(far, you.x)), (high = Math.max(high, Math.abs(you.y)));
    expect(time, `from ${speed}`).toBeLessThan(0.5), expect(far, `from ${speed}`).toBeLessThan(0.9), expect(high, `from ${speed}`).toBeLessThan(0.5);
  }
});
it("swims evenly however unevenly the pictures come", () => {
  const rules = createRules({ seed: 1, aspect: 1.6 }), random = dice(4), speeds: number[] = [];
  rules.press();
  for (let i = 0; i < 240; i++) {
    // As on a real screen: a picture comes a hair early or late, and now and then one is left out.
    const dt = (i % 50 === 49 ? 2 : 1) / 60 + 0.0006 * (random() - 0.5), { x, y } = rules.truth.you;
    rules.step(dt, { x: 0, y: 1 });
    if (i > 60 && i < 150) speeds.push(Math.hypot(rules.truth.you.x - x, rules.truth.you.y - y) / dt);
  }
  expect(Math.max(...speeds) / Math.min(...speeds)).toBeLessThan(1.02);
});
