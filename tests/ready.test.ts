// Who is made ready before the first picture, and that nobody else comes into the water before that.
import { expect, it } from "vitest";
import { createRules } from "../src/rules/index.ts";
import { SEAS, seaOf } from "../src/seas/index.ts";
import type { Bodies, Picture, Truth } from "../src/contract.ts";
import { FIGHTERS, livesFrom } from "../src/seas/stands.ts";
import { createReady, startsWith } from "../src/ready.ts";

it("measures only yourself and who lives where one begins before the start", () => {
  expect(startsWith({ sea: seaOf(0, 7), place: 0, depth: 0 })).toEqual(["you", "bean", "shrimp", "puffer"]);
  for (let depth = 0; depth < SEAS.length; depth++) {
    const sea = seaOf(depth, 7), last = sea.places.length - 1;
    for (const [place, { lives }] of sea.places.entries()) {
      const start = startsWith({ sea, place, depth }), expected = [...new Set(lives.map(({ kind }) => kind))];
      expect(start[0]).toBe(depth ? `you ${depth}` : "you"), expect(new Set(start.slice(1))).toEqual(new Set(place === last ? [...expected, sea.giant.kind] : expected));
      expect(start).not.toContain("candy");
      // All others follow, nearest first, and nobody is forgotten.
      const later = livesFrom(sea, place);
      expect(later.slice(0, start.length - 1)).toEqual(start.slice(1));
      expect(new Set(later)).toEqual(new Set([sea.giant.kind, ...(sea.isFight ? FIGHTERS : []), ...sea.places.flatMap(({ lives, shadow }) => [shadow, ...lives.map(({ kind }) => kind)])]));
    }
  }
});

it("lets nobody into the water who is not ready, and sends somebody else", () => {
  for (const [width, waits] of [[1.7, "gummy"], [1.7, "shark"], [1.7, "eel"], [2.5, "silver"], [2.98, "carp"]] as const) for (const seed of [3, 7]) {
    let isReady = false;
    const rules = createRules({ seed, aspect: 1.6, width, knows: (kind) => isReady || kind !== waits }), { truth } = rules, came = new Set<string>();
    const swims = (seconds: number): void => { for (let i = 0; i < 60 * seconds; i++) rules.step(1 / 60, { x: Math.cos(i / 90), y: 0.4 * Math.sin(i / 70) }), truth.creatures.forEach(({ kind }) => came.add(kind)); };
    rules.press(), swims(20);
    expect(came).not.toContain(waits), expect(came.size).toBeGreaterThan(0);
    isReady = true, swims(50), expect(came, `${waits} at ${width}`).toContain(waits);
  }
}, 60000);

it("makes everybody of each sea ready, also who stands there as well, and never measures what only stands", async () => {
  const measured = new Set<string>(), ready = createReady({ prepare: ([kind]: readonly string[]) => (measured.add(kind!), true) } as unknown as Bodies, { meets: () => {} } as unknown as Picture);
  for (let depth = 0; depth < SEAS.length; depth++) {
    const sea = seaOf(depth, 7);
    await ready.ahead({ sea, place: 0, depth } as Truth, 7);
    while (ready.goes(50));
    for (const kind of livesFrom(sea, 0)) expect(ready.known, `${kind} in ${sea.name}`).toContain(kind);
  }
  for (const thing of ["fan", "table", "tubes", "kelp", "anemone"]) expect(measured).not.toContain(thing);
}, 60000);
