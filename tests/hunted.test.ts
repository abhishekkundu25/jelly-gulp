import { expect, test } from "vitest";
import { createBodies } from "../src/body/index.ts";
import { BODY_ROWS } from "../src/body/rows.ts";
import { bring, coming } from "../src/looks/shapes.ts";
import { loadForms } from "../src/looks/forms.ts";
import { createRules } from "../src/rules/index.ts";
import { HANDS } from "./hands.ts";
await Promise.all([bring(await coming()), loadForms()]);
const DT = 1 / 60;

test("a hunter that misses you is drawn beside you, and one that gets you takes you in through its lips, whatever happens on the way", () => {
  let caught = 0, rushes = 0, touches = 0, widest = 0;
  for (const [depth, seed] of [[1, 7], [2, 4], [6, 5], [7, 6], [8, 3]] as const) {
    const rules = createRules({ seed, aspect: 1.6, kept: { seed, depth, unit: 0.1 * 1.95 ** depth, time: 0, size: 0.1, width: 1.1, y: 9, pearls: 3, colour: 1, row: 0, hand: 0 }, runs: 9 }), { truth } = rules, bodies = createBodies(), by = HANDS["middle"]!(seed);
    rules.press();
    let since = -1, rushed = 0;
    for (let i = 0; i < 60 * 32 && truth.depth === depth && truth.phase === "running"; i++) {
      // Now and then one hangs still, so that somebody gets one.
      const events = rules.step(DT, truth.creatures.some(({ mood }) => mood === "rushes") && i % 900 > 300 ? null : by(rules, DT));
      bodies.step(DT, truth, events);
      const { aside: { gate }, solved, rows } = bodies, { you, view, inside } = truth, hunter = truth.creatures.find(({ mood }) => mood === "rushes");
      expect(rows.every(Number.isFinite), `sea ${depth + 1}, picture ${i}`).toBe(true);
      if (events.some(({ kind }) => kind === "swallowed")) since = 0, caught++; else if (since >= 0) since += DT;
      expect(!!gate, "the lips are told as long as somebody has you").toBe(!!inside);
      if (inside && since > 0.45) expect(gate!.isOpen, "you are in").toBe(false);
      if (!inside) since = -1;
      // Where the picture has the spine of that one's head and yours, once it has had a moment.
      rushed = hunter && solved.has(hunter.id) ? rushed + 1 : 0;
      if (rushed > 6 && !inside) {
        const at = (id: number, k: number): readonly [number, number] => { const first = 4 * (32 * (BODY_ROWS) * solved.get(id)!.row + k); return [rows[first]! + view.x, rows[first + 1]! + view.y]; };
        rushes++;
        const near = Math.min(...[2, 5].flatMap((k) => { const [x, y] = at(hunter!.id, k); return [3, 9, 15, 22].map((m) => { const [atX, atY] = at(you.id, m); return Math.hypot(x - atX, y - atY); }); }));
        if (near < 0.32 * hunter!.width + 0.25 * you.width) touches++;
        widest = Math.max(widest, near);
      }
    }
  }
  console.log("caught", caught, "rush pictures", rushes, "touch", touches, "widest", widest);
  expect(caught).toBeGreaterThan(2), expect(rushes).toBeGreaterThan(100), expect(widest).toBeGreaterThan(1);
  expect(touches / rushes, "of a rush that is drawn on you").toBeLessThan(0.03);
});
