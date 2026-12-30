// Who is made ready before the first picture, and that nobody else comes into the water before that.
import { expect, it, vi } from "vitest";
import { createRules } from "../src/rules/index.ts";
import { ALL, SEAS, seaOf } from "../src/seas/index.ts";
import { lasts, type Bodies, type GameEvent, type Picture, type Truth } from "../src/contract.ts";
import { feeds, FIGHTERS, livesFrom } from "../src/seas/stands.ts";
import { until } from "../src/late.ts";
import { HANDS } from "./hands.ts";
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
  const measured = new Set<string>(), ready = createReady({ prepare: ([kind]: readonly string[]) => (measured.add(kind!), true) } as unknown as Bodies, { meets: () => true } as unknown as Picture);
  for (let depth = 0; depth < SEAS.length; depth++) {
    const sea = seaOf(depth, 7);
    await ready.ahead({ sea, place: 0, depth } as Truth, 7);
    while (ready.goes(50));
    for (const kind of livesFrom(sea, 0)) expect(ready.known, `${kind} in ${sea.name}`).toContain(kind);
  }
  for (const thing of ["fan", "table", "tubes", "kelp", "anemone"]) expect(measured).not.toContain(thing);
}, 60000);

it("knows for each place somebody whom one can eat there at once", () => {
  for (let depth = 0; depth < 2 * SEAS.length; depth++) { const sea = seaOf(depth, 7); for (const place of sea.places.keys()) expect(feeds(sea, place), `${sea.name}, ${sea.places[place]!.id}`).not.toEqual([]); }
});

it("lets nobody grow into what is not there yet, and has enough to eat for them until then", () => {
  for (const [to, width] of [["place", 1.5], ["sea", 2.9]] as const) {
    let isThere = false;
    const rules = createRules({ seed: 7, aspect: 1.6, width, leads: (asked) => isThere || asked !== to }), { truth } = rules, from = truth.place, hand = HANDS.good!(7);
    let empty = 0, longest = 0, waited = 0;
    const plays = (seconds: number): void => { for (let i = 0; i < 60 * seconds; i++) { rules.step(1 / 60, hand(rules, 1 / 60)), empty = truth.inside || truth.creatures.some(({ fit, x, y }) => fit === "food" && Math.hypot(x - truth.you.x, y - truth.you.y) < 0.6 * truth.view.wide) ? 0 : empty + 1, longest = Math.max(longest, empty), waited = Math.max(waited, truth.waits); if (truth.phase === "over") rules.press(); } };
    rules.press(), plays(90);
    /* It counts anew for the next sea as soon as one is large enough for the great fish. */ expect(waited, to).toBeGreaterThan(5), expect(truth.depth).toBe(0), expect(longest / 60).toBeLessThan(5);
    if (to === "place") expect(truth.place).toBe(from);
    isThere = true, plays(60), expect(truth.waits).toBe(0), /* Who is quick is in the next sea by then, and at its first place. */ expect(to === "place" ? 9 * truth.depth + truth.place : truth.depth).toBeGreaterThan(to === "place" ? from : 0);
  }
}, 60000);

it("asks for the next sea also when one was large enough for the great fish before one came to its place", () => {
  let isNext = false;
  const rules = createRules({ seed: 7, aspect: 1.6, width: 1.5, leads: (to) => to === "place" && isNext }), { truth } = rules, hand = HANDS.good!(7);
  const plays = (seconds: number): void => { for (let i = 0; i < 60 * seconds; i++) { rules.step(1 / 60, hand(rules, 1 / 60)); if (truth.phase === "over") rules.press(); } };
  rules.press(), plays(2), Object.assign(truth.you, { full: 3 }), plays(20);
  expect(truth.place).toBe(0);
  isNext = true, plays(60);
  expect(truth.place).toBe(truth.sea.places.length - 1), expect(truth.depth).toBe(0), expect(truth.next).toBeNull(), expect(truth.waits).toBeGreaterThan(5);
}, 60000);

it("asks again for a file that has not come", async () => {
  vi.useFakeTimers();
  let asked = 0;
  const file = until(async () => { if (++asked < 4) throw new Error("no line"); return "here"; });
  await vi.advanceTimersByTimeAsync(8000);
  expect(asked).toBe(4), expect(await file).toBe("here");
  vi.useRealTimers();
});

it("makes somebody new of you with each great fish up to the last one, and only larger in the rounds after the end", () => {
  for (const [depth, isNew] of [[3, true], [ALL, false], [ALL + 2, false]] as const) {
    const rules = createRules({ seed: 7, aspect: 1.6, runs: 9, kept: { seed: 7, depth, unit: 1, time: 0, size: 3, width: 1.8, y: 7, pearls: 3, colour: 2, row: 0, hand: 0 } }), { truth } = rules, hand = HANDS.good!(7), told: GameEvent[] = [];
    rules.press();
    let from = 0;
    for (let i = 0; i < 60 * 150 && !told.some(({ kind }) => kind === "arrived"); i++) {
      if (truth.phase === "over" || truth.phase === "waiting" || truth.phase === "rests") rules.press();
      const you = truth.you as typeof truth.you & { readonly full: number };
      Object.assign(you, { pearls: 3 }, truth.phase === "running" && !truth.inside && { full: Math.max(you.full, Math.min(truth.sea.giant.width / 1.62, 1.001 * you.full)) });
      const events = rules.step(1 / 60, hand(rules, 1 / 60)).filter(({ kind }) => kind === "pull" || kind === "evolve" || kind === "arrived");
      if (events.length) from ||= i;
      told.push(...events.filter(({ kind }) => kind !== "arrived" || from));
      if (told.at(-1)?.kind === "arrived") expect((i - from) / 60, `level ${depth + 1}`).toBeCloseTo(lasts(depth + 1) * 2.6, 1);
    }
    expect(told.map(({ kind }) => kind), `level ${depth + 1}`).toEqual(isNew ? ["pull", "evolve", "arrived"] : ["pull", "arrived"]);
  }
}, 60000);
