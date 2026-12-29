// What is solid and what one sees are the same outline: whoever fits under a roof must see that, and whoever does not, too.
import { expect, it } from "vitest";
import { bring, shapeOf } from "../src/looks/shapes.ts";
import { coralGarden } from "../src/seas/coral-garden.ts";
import { lookIn } from "../src/seas/ground.ts";
import { roomUnder, SOLIDS } from "../src/seas/solids.ts";

/** Behind this nothing is in anybody's way: feet and backs stand there. */
const BEHIND = -0.02;
it("has its roofs where they are drawn, open to both sides", async () => {
  await bring(Object.keys(SOLIDS));
  for (const [kind, bars] of Object.entries(SOLIDS)) for (const { from, to, y, half } of bars) {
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
it("leaves room below its roofs for you as you come to a place, and not for its hunter when that spreads out", () => {
  const sea = coralGarden(7);
  for (const [i, place] of sea.places.entries()) {
    const hunter = place.lives.find(({ kind }) => kind === place.fears)!, you = Math.max(1, place.from), rooms = (lookIn(sea, i).stands ?? []).filter(({ kind, far }) => !far && SOLIDS[kind]).flatMap(({ kind, high }) => high.map((one) => roomUnder(kind, one)));
    expect(rooms.length, place.id).toBeGreaterThan(0);
    for (const room of rooms) expect(room, place.id).toBeGreaterThan(0.92 * you), expect(room, place.id).toBeLessThan(hunter.sizes[0] * (hunter.blows ?? 1));
  }
});
