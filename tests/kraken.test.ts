import { describe, expect, it } from "vitest";
import { createRules } from "../src/rules/index.ts";
import { KRAKEN } from "../src/rules/kraken.ts";
import type { Rules, Wish } from "../src/contract.ts";
import { parts } from "../src/rules/parts.ts";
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
      // About one in a thousand is cut a little by the edge, where one swims close to the ground on a wide page.
      for (const curl of one.curls) expect(curl).toBeGreaterThan(0.55);
      expect(one.curls.filter((curl) => curl < 0.66).length).toBeLessThanOrEqual(1);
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
  /** Lets an arm get hold of you, and swims nowhere from then on. `steers`: up to the surface, down to the ground, or where one is. */
  function flung(seed: number, aspect: number, steers: number, side = 1): { readonly rules: Rules; readonly from: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number }; readonly kraken: { readonly x: number; readonly y: number }; readonly way: number } {
    const rules = createRules({ seed, aspect, runs: 9, kept: keptAt(seed) }), { truth } = rules;
    let way = 0;
    // It comes in on the side to which you do not swim.
    rules.press(), ((truth.you as { vx: number }).vx = 3 * side);
    for (let time = 0; time < 60; time += 1 / 60) {
      const wish: Wish | null = steers ? { x: 0, y: steers } as Wish : null, was = rules.step(1 / 60, wish), arm = truth.creatures.find(({ kind }) => kind === "arm");
      if (arm) way = arm.heading;
      if (was.some((event) => event.kind === "spat" && event.id === arm?.id)) { const { x, y, vx = 0, vy = 0 } = truth.you as { x: number; y: number; vx?: number; vy?: number }, { x: krakenX, y: krakenY } = truth.creatures.find(({ kind }) => kind === "kraken")!; return { rules, from: { x, y, vx, vy }, kraken: { x: krakenX, y: krakenY }, way }; }
    }
    throw new Error("no arm has got hold of it");
  }
  it.each(PAGES)("flings one off upwards and away from its face, into open water, on a page of %f", (aspect) => {
    const sides = new Set<number>();
    for (const seed of [40, 41]) for (const steers of [0, 1, -1]) for (const of of [1, -1]) {
      const { rules, from, kraken } = flung(seed, aspect, steers, of), { truth } = rules, side = Math.sign(kraken.x - from.x), { you } = truth, fast = Math.hypot(from.vx, from.vy), high = truth.tall - 0.6 * you.width;
      sides.add(side);
      expect(fast).toBeGreaterThan(8), expect(-side * from.vx).toBeGreaterThan(0.3 * fast), expect(from.vy).toBeGreaterThanOrEqual(-0.01);
      // Steeply, but for just below the surface.
      if (steers < 1) expect(from.vy).toBeGreaterThan(0.8 * fast), expect(-side * from.vx).toBeLessThan(0.6 * fast);
      const last = Math.hypot(kraken.x - from.x, kraken.y - from.y);
      for (let time = 0; time < 0.6; time += 1 / 60) {
        rules.step(1 / 60, null), expect(you.y).toBeLessThanOrEqual(high + 0.01), expect(you.y).toBeGreaterThan(0.45 * you.width);
        if (steers === 1) expect(you.y).toBeGreaterThan(high - 1.5);
        expect(Math.hypot(kraken.x - you.x, kraken.y - you.y)).toBeGreaterThan(last - 0.3);
      }
      expect(Math.hypot(kraken.x - you.x, kraken.y - you.y)).toBeGreaterThan(last + 1), expect(-side * (you.x - from.x)).toBeGreaterThan(1);
    }
    expect(sides.size).toBe(2);
  }, 60000);
  it("never flings one into a wall", () => {
    const later = parts.later!, { createTables } = later;
    let isWall = (_x: number, _y: number): boolean => false, asked = 0;
    (parts as { later: unknown }).later = { ...later, createTables: (world: Parameters<typeof createTables>[0]) => ({ ...createTables(world), isFree: (x: number, y: number) => (asked++, !isWall(x, y)) }) };
    try {
      const { from, kraken } = flung(40, 1.6, 0), side = Math.sign(kraken.x - from.x);
      // A roof over one's head, and a wall behind one's back: each time it goes where there is water.
      for (const wall of [(_x: number, y: number) => y > from.y + 3, (x: number, _y: number) => side * (x - from.x) < -1.6]) {
        isWall = wall;
        const { from: now } = flung(40, 1.6, 0), fast = Math.hypot(now.vx, now.vy);
        for (let on = 0.75; on <= 6; on += 0.75) expect(wall(now.x + (on * now.vx) / fast, now.y + (on * now.vy) / fast)).toBe(false);
        expect(now.vy).toBeGreaterThan(0);
      }
      expect(asked).toBeGreaterThan(0);
    } finally { (parts as { later: unknown }).later = later; }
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
