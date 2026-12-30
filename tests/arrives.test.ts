// The way to the next sea, as one sees it. A merge has once lost a line of that, and all other tests stayed green.
import { expect, it } from "vitest";
import { createRules } from "../src/rules/index.ts";
import type { Swimmer } from "../src/rules/world.ts";
import { HANDS } from "./hands.ts";

it("has nobody large over you or beside you when you come to a new sea: they drift aside while the picture goes back", () => {
  for (const [depth, seed] of [[3, 2], [6, 3], [9, 4]] as const) {
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth, unit: 0.1, time: 0, size: 0.1, width: 2, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, hand = HANDS.good!(seed), { you } = truth;
    rules.press();
    let large: Swimmer[] = [], isThere = false;
    for (let i = 0; i < 60 * 300 && !isThere; i++) {
      const events = rules.step(1 / 60, hand(rules, 1 / 60));
      isThere = events.some(({ kind }) => kind === "arrived");
      if (!events.some(({ kind }) => kind === "pull")) continue;
      // The great fish is in: now the two nearest of those who stay too large for your mouth lie right beside you.
      large = (truth.creatures as Swimmer[]).filter((one) => !one.heldBy && !one.isLed && one.id !== truth.giant.id && one.shoal && one.width > 0.75 * truth.sea.scale.grows).sort((a, b) => Math.hypot(a.x - you.x, a.y - you.y) - Math.hypot(b.x - you.x, b.y - you.y)).slice(0, 2);
      expect(large.length, `level ${depth + 1}`).toBeGreaterThan(0);
      large.forEach((one, n) => { const x = you.x + (n ? 1.5 : -1.5); Object.assign(one, { x, y: you.y, offX: 0, offY: 0 }), one.shoal && Object.assign(one.shoal, { x, y: you.y }); });
    }
    expect(isThere, `level ${depth + 1}`).toBe(true);
    const still = large.filter(({ id }) => truth.creatures.some((one) => one.id === id));
    expect(still.length, `level ${depth + 1}: who lay beside you is still there`).toBeGreaterThan(0);
    for (const one of still) expect(Math.hypot(one.x - you.x, one.y - you.y), `level ${depth + 1}, a ${one.kind}`).toBeGreaterThan(3);
  }
}, 60000);
it("has nobody left who looks out of your face when you have stretched over a great fish: whoever hangs about there is pressed aside", () => {
  for (const [depth, seed] of [[3, 2], [6, 3], [9, 4]] as const) {
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth, unit: 0.1, time: 0, size: 0.1, width: 2, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, hand = HANDS.good!(seed), { you } = truth;
    rules.press();
    let near: Swimmer | undefined, isIn = false;
    for (let i = 0; i < 60 * 300 && !isIn; i++) {
      const events = rules.step(1 / 60, hand(rules, 1 / 60)), great = truth.creatures.find(({ id }) => id === truth.giant.id);
      if (events.some(({ kind }) => kind === "pull")) { isIn = true; break; }
      if (near || !great || you.sockOf !== great.id) continue;
      near = (truth.creatures as Swimmer[]).find((one) => one !== great && !one.heldBy && !one.isLed && !one.home && one.shoal && one.width < 0.8 * great.width);
      if (near) Object.assign(near, { x: great.x + 0.1, y: great.y + 0.1, offX: 0, offY: 0 }), Object.assign(near.shoal!, { x: great.x, y: great.y });
    }
    expect(isIn, `level ${depth + 1}`).toBe(true), expect(near, `level ${depth + 1}: somebody hangs about there`).toBeDefined();
    const great = truth.creatures.find(({ id }) => id === truth.giant.id) ?? you;
    expect(Math.hypot(near!.x - great.x, near!.y - great.y) / great.width, `level ${depth + 1}, a ${near!.kind}`).toBeGreaterThan(0.6);
  }
}, 60000);
