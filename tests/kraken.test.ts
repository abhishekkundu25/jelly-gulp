import { describe, expect, it } from "vitest";
import { createRules } from "../src/rules/index.ts";
import { KRAKEN } from "../src/rules/kraken.ts";
import { DEPTH, fight, keptAt } from "./kraken.ts";
import { HANDS } from "./hands.ts";

const at = (values: readonly number[], part = 0.5): number => values.toSorted((a, b) => a - b)[Math.floor(part * (values.length - 1))]!;
/** Desk, phone and a wide window. */
const PAGES = [1.6, 0.462, 2.3];

describe("the fight with the kraken", () => {
  it.each(PAGES)("is fair on a page of %f: whoever is caught has seen the arm, and its tip rolled up for a second", (aspect) => {
    for (const hand of ["fresh", "middle"] as const) for (let seed = 90; seed < 93; seed++) {
      const one = fight(HANDS[hand]!(seed), seed, 200, undefined, aspect);
      for (const { rolled, shown } of one.grabs) expect(rolled).toBeGreaterThanOrEqual(1), expect(shown).toBeGreaterThanOrEqual(1);
      // Nobody ever sees where an arm ends.
      expect(one.root).toBeGreaterThan(1), expect(one.first).toBeLessThan(6);
      // Its curl is where one sees it, and an arm that has shown itself reaches, wherever one looks.
      for (const curl of one.curls) expect(curl).toBeGreaterThan(0.66);
      expect(one.gone).toBe(0), expect(Math.max(...one.comes)).toBeLessThan(8);
    }
  }, 60000);
  it("lasts about a minute for a middle hand, and a beginner wins it too", () => {
    const middle = Array.from({ length: 7 }, (_, i) => fight(HANDS.middle!(70 + i), 70 + i)), beginner = Array.from({ length: 5 }, (_, i) => fight(HANDS.beginner!(70 + i), 70 + i));
    expect(at(middle.map(({ won }) => won))).toBeGreaterThan(50), expect(at(middle.map(({ won }) => won))).toBeLessThan(105);
    for (const { bites, won } of [...middle, ...beginner]) won < Infinity && expect(bites).toBeGreaterThanOrEqual(KRAKEN.bites);
    expect(beginner.filter(({ won }) => won < Infinity).length).toBeGreaterThanOrEqual(4);
  }, 60000);
  it("grabs for a moment, takes one pearl for that, and lets go; and the fight goes on", () => {
    for (let seed = 40; seed < 46; seed++) {
      const rules = createRules({ seed, aspect: 1.6, runs: 9, kept: keptAt(seed) }), { truth } = rules;
      rules.press();
      let had = -1, out = -1, comes = false;
      for (let time = 0; time < 60 && !comes; time += 1 / 60) {
        // Until it has one, one stands still.
        for (const event of rules.step(1 / 60, null)) {
          expect(event.kind).not.toBe("swallowed");
          if (event.kind === "arm" && event.state === "holds" && had < 0) had = time;
          else if (event.kind === "spat" && out < 0) out = time, expect(event.pearls).toBe(2), expect(truth.you.pearls).toBe(2);
          else if (event.kind === "arm" && event.state === "comes" && out > 0) comes = true;
        }
      }
      expect(had).toBeGreaterThan(0), expect(out - had).toBeGreaterThan(0.6), expect(out - had).toBeLessThan(1.2), expect(comes).toBe(true);
    }
  }, 60000);
  it("begins again, and not the level, when one has lost it", () => {
    const rules = createRules({ seed: 5, aspect: 1.6, runs: 9, kept: { ...keptAt(5), pearls: 1 } }), { truth } = rules;
    rules.press();
    let hasLost = false;
    for (let time = 0; time < 90 && !hasLost; time += 1 / 60) hasLost = rules.step(1 / 60, null).some(({ kind }) => kind === "over");
    expect(hasLost).toBe(true);
    for (let time = 0; time < 4; time += 1 / 60) rules.step(1 / 60, null);
    for (let i = 0; i < 3 && truth.phase !== "running"; i++) { rules.press(); for (let time = 0; time < 2; time += 1 / 60) rules.step(1 / 60, null); }
    expect(truth.phase).toBe("running"), expect(truth.depth).toBe(DEPTH), expect(truth.place).toBe(truth.sea.places.length - 1);
    expect(truth.creatures.find(({ kind }) => kind === "kraken")?.arms).toBe(KRAKEN.arms);
  });
  it("tells once that it is won", () => {
    let won = 0;
    fight(HANDS.good!(51), 51, 300, (_, { kind }) => { kind === "won" && won++; });
    expect(won).toBe(1);
  });
});
