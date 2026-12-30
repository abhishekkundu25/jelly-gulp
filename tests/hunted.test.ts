import { expect, test } from "vitest";
import { createBodies } from "../src/body/index.ts";
import { BODY_ROWS } from "../src/body/rows.ts";
import { bring, coming } from "../src/looks/shapes.ts";
import { loadForms } from "../src/looks/forms.ts";
import type { Truth } from "../src/contract.ts";
import { tidePool } from "../src/seas/tide-pool.ts";
import { createRules } from "../src/rules/index.ts";
import { HANDS } from "./hands.ts";
await Promise.all([bring(await coming()), loadForms()]);
const DT = 1 / 60;

test("a hunter that gets you takes you in through its lips, whatever happens on the way", () => {
  let caught = 0;
  for (const [depth, seed] of [[1, 7], [1, 12], [2, 4], [6, 5], [7, 6], [8, 3]] as const) {
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth, unit: 0.1 * 1.95 ** depth, time: 0, size: 0.1, width: 1.1, y: 9, pearls: 3, colour: 1, row: 0, hand: 0 }, runs: 9 }), { truth } = rules, bodies = createBodies(), by = HANDS["middle"]!(seed);
    rules.press();
    let since = -1, wasCut = false;
    for (let i = 0; i < 60 * 32 && truth.depth === depth && truth.phase === "running"; i++) {
      // Whoever hangs still before a hunter is caught.
      const events = rules.step(DT, truth.creatures.some(({ mood }) => mood === "winds" || mood === "rushes") && !truth.inside ? null : by(rules, DT));
      bodies.step(DT, truth, events);
      const { aside: { gate }, rows } = bodies, { inside } = truth;
      expect(rows.every(Number.isFinite), `sea ${depth + 1}, picture ${i}`).toBe(true);
      if (events.some(({ kind }) => kind === "swallowed")) since = 0, caught++; else if (since >= 0) since += DT;
      expect(!!gate, "the lips are told as long as somebody has you").toBe(!!inside);
      if (inside && since > 0.45) expect(gate!.isOpen, "you are in").toBe(false);
      if (gate) {
        const { much, floor, ceil, wide, tilt, isCut, isOpen } = gate;
        // Whatever lies before its cheek is folded to the lips before they hide anything, and when they shut nothing is left outside.
        if (isCut && !wasCut) expect(much, "folded").toBeGreaterThan(0.99), expect(floor, "not beyond them yet").toBeLessThan(0.1 * wide);
        if (!isOpen) expect(ceil, "the last of you is behind the near lip").toBeLessThan(-tilt * wide);
      }
      if (gate) {
        // What hides you is the rim that one sees, in this picture and not in the one before: rows tell where its lips are drawn.
        const first = 4 * (32 * (BODY_ROWS * bodies.solved.get(inside!.by)!.row + 3) + 9), lipX = rows[first]! + truth.view.x, lipY = rows[first + 1]! + truth.view.y;
        expect(Math.hypot(gate.x - lipX, gate.y - lipY) / gate.wide, "the gate is at the lips").toBeLessThan(0.55);
        // They look ahead: the gate is never behind them.
        expect(((gate.x - lipX) * gate.outX + (gate.y - lipY) * gate.outY) / gate.wide).toBeGreaterThan(-0.05);
      }
      wasCut = !!gate?.isCut;
      if (!inside) since = -1;
    }
  }
  expect(caught).toBeGreaterThan(2);
});

test("one that rushes across your tail by the rules is drawn past it, with water between, and is where it belongs again after", () => {
  const usual = { heading: 0, pitch: 0, roll: 1, speed: 0, bend: 0, colour: 1, fit: "large", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: 0.3, vx: 0, vy: 0 }, you = { ...usual, id: 1, kind: "you", x: 0, y: 30, width: 1, pearls: 3, row: 0, rush: 0, safe: 0, sockOf: 0, sock: 0, dash: 0, breath: 0 };
  for (const kind of ["shark", "leopard", "orca"]) {
    const bodies = createBodies(), one = { ...usual, id: 2, kind, x: -1, y: 37, width: 1.3, pitch: -Math.PI / 2, heading: -Math.PI / 2, mood: "rushes", mouth: 1 }, truth = { phase: "running", sea: tidePool(1), place: 0, borders: [], tall: 115, you, creatures: [one], inside: null, trail: [], giant: { id: 0, state: "far", since: 0, side: 1 }, view: { x: 0, y: 30, wide: 30, tall: 20 } } as unknown as Truth;
    for (let i = 0; i < 40; i++) bodies.step(DT, truth, []);
    const at = (id: number, k: number): readonly [number, number] => { const first = 4 * (32 * BODY_ROWS * bodies.solved.get(id)!.row + k); return [bodies.rows[first]!, bodies.rows[first + 1]!]; };
    let least = 9;
    for (let i = 0; i < 80; i++) {
      one.y -= 9 * DT, bodies.step(DT, truth, []);
      for (const k of [2, 5]) for (const m of [8, 14, 20, 26, 30]) { const [x, y] = at(2, k), [atX, atY] = at(1, m); least = Math.min(least, Math.hypot(x - atX, y - atY)); }
    }
    expect(least, `${kind}: from the middle of its head to that of your tail`).toBeGreaterThan(0.5);
    one.mood = "swims";
    for (let i = 0; i < 90; i++) bodies.step(DT, truth, []);
    expect(Math.hypot(bodies.aside.pastX, bodies.aside.pastY), kind).toBeLessThan(0.01);
  }
});
