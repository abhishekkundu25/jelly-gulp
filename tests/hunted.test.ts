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
      expect(!!gate, "the lips are told as long as you are not through them again").toBe(bodies.aside.by > 0), inside && expect(bodies.aside.by).toBe(inside.by);
      if (inside && since > 0.45) expect(gate!.isOpen, "you are in").toBe(false);
      if (gate) {
        const { much, floor, ceil, wide, tilt, isCut, isOpen } = gate;
        // Whatever lies before its cheek is folded to the lips before they hide anything, and when they shut nothing is left outside.
        if (isCut && !wasCut) expect(much, "folded").toBeGreaterThan(0.99), expect(floor, "not beyond them yet").toBeLessThan(0.1 * wide);
        if (!isOpen) expect(ceil, "the last of you is behind the near lip").toBeLessThan(-tilt * wide);
      }
      if (gate) {
        // What hides you is the rim that one sees, in this picture and not in the one before: rows tell where its lips are drawn.
        const first = 4 * (32 * (BODY_ROWS * bodies.solved.get(bodies.aside.by)!.row + 3) + 9), lipX = rows[first]! + truth.view.x, lipY = rows[first + 1]! + truth.view.y;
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

/** All that hunt, and as wide and long as they are where they live. */
const HUNTERS: readonly (readonly [kind: string, width: number, half: number])[] = [["shark", 1.9, 1], ["corsair", 2.5, 1], ["puffer", 1.5, 1], ["lionfish", 1.1, 0.85], ["barracuda", 2.45, 1], ["cloak", 1.1, 1.2], ["leopard", 2.45, 1.6], ["newt", 1.1, 1.3], ["pike", 2.45, 1.7], ["seal", 1.1, 1.35], ["frostback", 2.45, 1.4], ["octopus", 1.1, 0.5], ["moray", 2.45, 2.2], ["sailfish", 1.1, 1.2], ["hammerhead", 2.45, 1.7], ["angler", 1.5, 0.6], ["ribbon", 2.45, 2.5], ["queen", 1.5, 1.1], ["orca", 2.45, 1.15], ["squid", 1.5, 2], ["ancient", 2.45, 1.1], ["nautilus", 1.5, 0.7], ["dragon", 2.45, 1.8]];
test("each of them spits you out through its lips, head first and whole, and nothing jumps, wherever the hand steers", () => {
  for (const [kind, width, half] of HUNTERS) for (const steers of [0, 1, 2.6, -1.6]) {
    const usual = { heading: 0, pitch: 0, roll: 1, speed: 2, bend: 0, colour: 1, fit: "large", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: 0.3, vx: 0, vy: 0 }, you = { ...usual, id: 1, kind: "you", x: 1.5 * width, y: 30, width: 1, pearls: 3, row: 0, rush: 0, safe: 0, sockOf: 0, sock: 0, dash: 0, breath: 0 }, one = { ...usual, id: 2, kind, x: 0, y: 30, width, half };
    const bodies = createBodies(), truth = { phase: "running", depth: 0, since: 0, sea: tidePool(1), place: 0, borders: [], tall: 115, you, creatures: [one], inside: null as { by: number; left: number } | null, trail: [], giant: { id: 0, state: "far", since: 0, side: 1 }, view: { x: 0, y: 30, wide: 30, tall: 20 } }, seen = truth as unknown as Truth, name = `${kind}, to ${steers}`;
    for (let i = 0; i < 40; i++) bodies.step(DT, seen, []);
    truth.inside = { by: 2, left: 1.1 }, you.heldBy = 2;
    const middle = (): readonly [number, number, number] => { const first = 4 * (32 * BODY_ROWS * bodies.solved.get(1)!.row + 12); return [bodies.rows[first]!, bodies.rows[first + 1]!, bodies.rows[first + 3]!]; };
    /** Three more places of your spine beside its middle: that shows whether you turn over. */
    const shape = (): number[] => { const first = 4 * 32 * BODY_ROWS * bodies.solved.get(1)!.row, [x, y] = middle(); return [2, 7, 24].flatMap((k) => [bodies.rows[first + 4 * k]! - x, bodies.rows[first + 4 * k + 1]! - y]); };
    let was = middle(), lay = shape(), turns = 0, out = -1, wasOpen = 0, through = -1, most = 0, opens = 0, wide = 0;
    for (let i = 0; i < 60 * 2.6; i++) {
      one.x += 2 * DT;
      const events: { kind: string; id?: number; by?: number; pearls?: number }[] = i ? [] : [{ kind: "swallowed", by: 2 }];
      if (truth.inside && (truth.inside.left -= DT) < 0) truth.inside = null, you.heldBy = 0, out = 0, you.x = one.x + width, you.vx = 13, you.vy = 0, one.mood = "sleepy", events.push({ kind: "spat", id: 2, pearls: 2 });
      else if (truth.inside) you.x += (one.x - you.x) * 0.24;
      else out += DT, you.vx += (5.4 * Math.cos(steers) - you.vx) * 0.12, you.vy += (5.4 * Math.sin(steers) - you.vy) * 0.12, you.x += you.vx * DT, you.y += you.vy * DT, you.pitch += (Math.atan2(you.vy, Math.abs(you.vx)) - you.pitch) * 0.1, you.roll += ((you.vx < 0 ? -1 : 1) - you.roll) * 0.1;
      bodies.step(DT, seen, events as never);
      const now = middle(), { aside } = bodies, open = bodies.rows[4 * (32 * (BODY_ROWS * bodies.solved.get(2)!.row + 3) + 6)]!;
      expect(bodies.rows.every(Number.isFinite), name).toBe(true);
      if (i > 60 * 0.6) most = Math.max(most, Math.hypot(now[0] - was[0], now[1] - was[1])), wide = Math.max(wide, Math.abs(now[2] - was[2])), opens = Math.max(opens, Math.abs(open - wasOpen));
      if (out >= 0 && !aside.by && through < 0) {
        through = out;
        // Your last fin is before the lips that hid you: what is drawn whole now was seen whole already.
        const tail = 4 * (32 * BODY_ROWS * bodies.solved.get(1)!.row + 31), lips = 4 * (32 * (BODY_ROWS * bodies.solved.get(2)!.row + 3) + 9);
        expect(bodies.rows[tail]! - bodies.rows[lips]!, `${name}: its lips are behind your tail`).toBeGreaterThan(-0.15);
      }
      const now_ = shape();
      if (i > 60 * 0.6) turns = Math.max(turns, ...now_.map((v, k) => Math.abs(v - lay[k]!)));
      lay = now_, was = now, wasOpen = open;
    }
    expect(through, `${name}: through`).toBeGreaterThan(0.1), expect(through, name).toBeLessThan(0.26);
    if (process.env["TELL"]) console.log(`${name.padEnd(20)} moves ${most.toFixed(2)} width ${wide.toFixed(3)} mouth ${opens.toFixed(2)} turns ${turns.toFixed(2)} rest ${Math.hypot(bodies.aside.x, bodies.aside.y).toFixed(3)}`);
    expect(turns, `${name}: you turn over in one picture`).toBeLessThan(0.4);
    expect(most, `${name}: you move so far in one picture`).toBeLessThan(0.6), expect(wide, `${name}: you grow in one picture`).toBeLessThan(0.05), expect(opens, `${name}: its mouth`).toBeLessThan(0.4);
    expect(Math.hypot(bodies.aside.x, bodies.aside.y), `${name}: where the rules have you`).toBeLessThan(0.05);
  }
});
