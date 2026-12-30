// What is solid and what one sees are the same outline: whoever fits under a roof must see that, and whoever does not, too.
import { expect, it } from "vitest";
import { bring, shapeOf } from "../src/looks/shapes.ts";
import { createRules } from "../src/rules/index.ts";
import { LEVELS } from "../src/seas/levels.ts";
import { solidsIn } from "../src/seas/stands.ts";
import { coralGarden } from "../src/seas/coral-garden.ts";
import { lookIn } from "../src/seas/ground.ts";
import { HANDS, learner, player } from "./hands.ts";
import { roomUnder, SOLIDS } from "../src/seas/solids.ts";

/** Behind this nothing is in anybody's way: feet and backs stand there. */
const BEHIND = -0.02, ROOFS = ["table", "hollow"];
it("has its roofs where they are drawn, open to both sides", async () => {
  await bring(Object.keys(SOLIDS));
  for (const [kind, bars] of Object.entries(SOLIDS).filter(([kind]) => ROOFS.includes(kind))) for (const { from, to, y, half } of bars.filter(({ shelters }) => shelters)) {
    const { position, finish } = shapeOf(kind), low = y - half, front: (readonly [number, number])[] = [];
    // The roof itself, its fringe or its cushions: all that is before the feet and is not the flat shade at the back.
    for (let i = 0; i < position.length / 3; i++) if (kind === "table" ? position[3 * i + 1]! > 0.74 : finish[4 * i + 2]! > 0.7 && position[3 * i + 1]! > 0.3 && position[3 * i + 2]! > BEHIND) front.push([position[3 * i]!, position[3 * i + 1]!]);
    for (let x = from + 0.04; x < to; x += 0.08) {
      const here = front.filter(([at]) => Math.abs(at - x) < 0.06).map(([, high]) => high);
      expect(here.length, `${kind} is drawn at ${x.toFixed(2)}`).toBeGreaterThan(0);
      expect(Math.min(...here), `the roof of the ${kind} at ${x.toFixed(2)}`).toBeGreaterThan(low - 0.045);
      // A bar is round at its ends, as what is drawn is.
      expect(Math.min(...here), `the roof of the ${kind} at ${x.toFixed(2)}`).toBeLessThan(low + (Math.min(x - from, to - x) < 0.14 ? half + 0.02 : 0.09));
    }
    const xs = front.map(([x]) => x);
    expect(Math.min(...xs), `${kind}, its left end`).toBeGreaterThan(from - 0.06), expect(Math.max(...xs), `${kind}, its right end`).toBeLessThan(to + 0.06);
    // Nothing that looks like a wall stands at its sides.
    for (let i = 0; i < position.length; i += 3) if (Math.abs(position[i]!) > (kind === "table" ? 1.1 : 0.86)) expect(position[i + 1]!, `${kind} is open at ${position[i]!.toFixed(2)}`).toBeGreaterThan(low - 0.06);
  }
});
it("draws ice, decks and walls just where they are solid, and nothing in windows and hatches", async () => {
  await bring(Object.keys(SOLIDS));
  for (const [kind, bars] of Object.entries(SOLIDS).filter(([kind]) => !ROOFS.includes(kind))) {
    const { position } = shapeOf(kind), all: (readonly [number, number])[] = [], off = 0.07;
    for (let i = 0; i < position.length; i += 3) if (kind !== "wall" || position[i + 2]! > BEHIND) all.push([position[i]!, position[i + 1]!]);
    for (const { from, to, y, half } of bars) {
      const own = all.filter(([x, at]) => x > from - off && x < to + off && Math.abs(at - y) < half + off), xs = own.map(([x]) => x), ys = own.map(([, at]) => at);
      expect(Math.abs(Math.min(...xs) - from), `${kind}: from ${from}`).toBeLessThan(off), expect(Math.abs(Math.max(...xs) - to), `${kind}: to ${to}`).toBeLessThan(off);
      expect(Math.abs(Math.min(...ys) - (y - half)), `${kind}: the lower side at ${y}`).toBeLessThan(off), expect(Math.abs(Math.max(...ys) - (y + half)), `${kind}: the upper side at ${y}`).toBeLessThan(off);
    }
    // Lamps that hang from a deck, and the snow and the sweets that lie on it, are all that one can swim through.
    const loose = all.filter(([x, at]) => !bars.some(({ from, to, y, half }) => x > from - off && x < to + off && Math.abs(at - y) < half + off));
    for (const [x, at] of loose) expect(bars.some(({ from, to, y, half }) => x > from - off && x < to + off && at < y + half + 0.14 && at > y - half - 0.14), `${kind}: something at ${x.toFixed(2)}, ${at.toFixed(2)}`).toBe(true);
  }
});
it("has two caves through each wall that you and the small fit into, and nobody who hunts there", () => {
  const sea = LEVELS.map((of) => of(7)).find(({ id }) => id === "dark-trench")!, bars = solidsIn({ sea, place: 0, borders: [], tall: 18 }, 40, 60).filter(({ kind, x }) => kind === "wall" && Math.abs(x - 51) < 5).sort((a, b) => a.under - b.under);
  expect(bars.length).toBe(3);
  for (const [i, { under }] of bars.slice(1).entries()) expect(under - bars[i]!.under - bars[i]!.thick).toBeGreaterThan(0.92 * sea.scale.grows);
  expect(bars[2]!.under + bars[2]!.thick, "nobody swims over it").toBeGreaterThan(18);
});
it("takes everybody through a wall who only holds against it, from whatever height", () => {
  const seconds: number[] = [];
  /* Also who steers a little up or down as they hold: that kept one at the edge of a block, half of the body before it. */ for (const [width, up] of [[1, 0], [1.9, 0], [1.9, -0.15], [1.9, 0.15]] as const) for (const y of [1.5, 3, 6, 7.9, 9, 13, 16]) {
    const rules = createRules({ seed: 7, aspect: 1.6, kept: { seed: 7, depth: 10, unit: 0.1, time: 0, size: 0.1 * width, width, y, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules;
    rules.press();
    let time = 0, held = 0;
    const next = (): number => { const wall = solidsIn(truth, truth.you.x, truth.you.x + 40).filter(({ kind, x }) => kind === "wall" && x > truth.you.x).sort((a, b) => a.x - b.x)[0]!; return wall.x; }, wall = next();
    // Alone in the water, and with nothing but one key held.
    for (; truth.you.x < wall && time < 40; time += 1 / 60) { rules.step(1 / 60, { x: 1, y: up }), Object.assign(truth.you, { safe: 9 }); if (wall - truth.you.x < 1.2 + truth.you.width) held += 1 / 60; }
    expect(truth.you.x, `${width} wide, from ${y}, ${up} up`).toBeGreaterThanOrEqual(wall), seconds.push(held);
  }
  expect(Math.max(...seconds)).toBeLessThan(5);
});
it("takes whoever leans down as they hold to the lower cave, and whoever leans up to the upper one", () => {
  for (const [y, up, low, high] of [[9.5, -0.3, 3.6, 6.8], [7.6, 0.3, 10.8, 14.2]] as const) {
    const rules = createRules({ seed: 7, aspect: 1.6, kept: { seed: 7, depth: 10, unit: 0.1, time: 0, size: 0.1, width: 1, y, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, { you } = truth as { you: { x: number; y: number; safe: number } };
    rules.press(), rules.step(1 / 60, null);
    const wall = solidsIn(truth, you.x, you.x + 40).filter(({ kind, x }) => kind === "wall" && x > you.x).sort((a, b) => a.x - b.x)[0]!;
    // Just before its middle block, nearer to the other cave.
    you.x = wall.x - wall.long - 0.6, you.y = y;
    for (let time = 0; you.x < wall.x && time < 12; time += 1 / 60) you.safe = 9, rules.step(1 / 60, { x: 1, y: up });
    expect(you.x, `from ${y}`).toBeGreaterThanOrEqual(wall.x), expect(you.y, `from ${y}`).toBeGreaterThan(low), expect(you.y, `from ${y}`).toBeLessThan(high);
  }
});
/** In the wreck, beside the end of a cabin, at a height where there are boards. `side` 1: outside to its left, -1: inside. */
function beside(side: number, seed = 7) {
  const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth: 5, unit: 0.1, time: 0, size: 0.1, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, you = truth.you as { x: number; y: number; vx: number; vy: number; safe: number };
  rules.press(), rules.step(1 / 60, null);
  const board = solidsIn(truth, you.x, you.x + 30).filter(({ kind, thick, long, under }) => kind === "cabin" && thick > 2 * long && under > 2 && under < 6).sort((a, b) => a.x - b.x)[0]!;
  you.x = board.x - side * (board.long + 0.45), you.y = board.under + 0.8;
  return { rules, truth, you, board };
}
const ALONE = (truth: { creatures: readonly { x: number }[] }, x: number): void => { for (const one of truth.creatures) (one as { x: number }).x = x + 60; };
it("draws whoever holds against a cabin to a window, and nobody who only swims by", () => {
  const { rules, truth, you, board } = beside(1);
  let time = 0;
  for (; you.x < board.x + 1 && time < 9; time += 1 / 60) ALONE(truth, you.x), you.safe = 9, rules.step(1 / 60, { x: 1, y: 0 });
  expect(time).toBeLessThan(5);
  // Along it, up and down, and a little towards it: as somebody who flees.
  for (const y of [1, -1]) {
    const { rules, truth, you, board } = beside(1), own = { x: you.x };
    you.y = board.under + (y > 0 ? 0 : board.thick);
    for (let i = 0; i < 40; i++) ALONE(truth, you.x), you.safe = 9, rules.step(1 / 60, { x: 0.35, y });
    expect(you.x, `up ${y}`).toBeLessThan(board.x), expect(Math.abs(you.x - own.x), `up ${y}`).toBeLessThan(0.5), expect((you.y - board.under) * y, `up ${y}`).toBeGreaterThan(y > 0 ? 1.5 : -1.5);
  }
});
it("has nothing solid of one place standing in what is still there of another one", () => {
  const sea = LEVELS[5]!(7);
  for (let x = -300; x < 300; x += 17) {
    const all = new Map<number, [number, number]>();
    for (const one of solidsIn({ sea, place: 1, borders: [[x - 22, x + 22]], tall: 12 }, x - 70, x + 70)) { const [from, to] = all.get(one.id) ?? [Infinity, -Infinity]; all.set(one.id, [Math.min(from, one.x - one.long), Math.max(to, one.x + one.long)]); }
    const spans = [...all.values()].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < spans.length; i++) expect(spans[i]![0], `border at ${x}`).toBeGreaterThan(spans[i - 1]![1] - 0.5);
  }
});
it("lets nobody sink into the ground under a wall", () => {
  const sunk = new Set<string>();
  for (const seed of [3, 5]) {
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth: 10, unit: 0.1, time: 0, size: 0.1, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, hand = HANDS.good!(seed), since = new Map<number, number>();
    rules.press();
    for (let i = 0; i < 60 * 90 && truth.depth === 10; i++) {
      rules.step(1 / 60, hand(rules, 1 / 60));
      if (i % 30) continue;
      const walls = solidsIn(truth, truth.you.x - 25, truth.you.x + 25).filter(({ kind, under }) => kind === "wall" && under < 3);
      for (const { id, kind, x, y } of truth.creatures) { const isIn = walls.some((one) => Math.abs(x - one.x) < one.long - 0.2 && y < one.under), long = isIn ? (since.get(id) ?? 0) + 0.5 : 0; since.set(id, long), long > 2 && sunk.add(kind); }
    }
  }
  expect([...sunk]).toEqual([]);
}, 60000);
it("leaves room below its roofs for you as you come to a place, and not for its hunter when that spreads out", () => {
  const sea = coralGarden(7);
  for (const [i, place] of sea.places.entries()) {
    const hunter = place.lives.find(({ kind }) => kind === place.fears)!, you = Math.max(1, place.from), rooms = (lookIn(sea, i).stands ?? []).filter(({ kind, far }) => !far && SOLIDS[kind]).flatMap(({ kind, high }) => high.map((one) => roomUnder(kind, one)));
    expect(rooms.length, place.id).toBeGreaterThan(0);
    for (const room of rooms) expect(room, place.id).toBeGreaterThan(0.92 * you), expect(room, place.id).toBeLessThan(hunter.sizes[0] * (hunter.blows ?? 1));
  }
});
it("lets nobody out of a hunter into a wall, the ground or the air, wherever its lips reach", () => {
  let out = 0;
  for (const depth of [5, 10]) for (let seed = 1; seed <= 8; seed++) {
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth, unit: 0.1, time: 0, size: 0.1, width: 1, y: 8, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, hand = player(learner(1), seed, false, false);
    rules.press();
    for (let i = 0; i < 60 * 200 && truth.depth === depth; i++) {
      if (!rules.step(1 / 60, hand(rules, 1 / 60)).some(({ kind }) => kind === "spat")) continue;
      const { x, y, width } = truth.you;
      out++, expect(y).toBeGreaterThan(0.45 * width), expect(y).toBeLessThan(truth.tall - 0.5 * width);
      for (const one of solidsIn(truth, x - 14, x + 14)) expect(Math.hypot(Math.max(0, Math.abs(x - one.x) - one.long), Math.max(0, one.under - y, y - one.under - one.thick)), `${one.kind} at ${one.x.toFixed(1)}, seed ${seed}`).toBeGreaterThan(0.28 * width);
    }
  }
  expect(out).toBeGreaterThan(10);
}, 60000);
