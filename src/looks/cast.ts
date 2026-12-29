import type { Colour, Creature, Scene } from "../contract.ts";
import { ease, mix, smooth } from "../core.ts";
import { SIGNS, type Drawn, type Shown, type Sign } from "./draw.ts";
import { lookOf, type LookId } from "./shapes.ts";

/** Your own light, in every sea: a coral heart in a body as clear as water. */
const CLEAR: Colour = [0.90, 0.985, 0.99], HEART: Colour = [1.25, 0.27, 0.12];
const PLANTS: Readonly<Record<string, Colour>> = { mint: [0.42, 0.86, 0.56], lime: [0.55, 0.92, 0.30], clear: CLEAR };
/** So many seconds until one sign has become another one, and so many seconds the shadow of the giant takes across the picture. */
const TURNS = 0.16, GLIDES = 5.6;

const some = (n: number): number => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };

/** Whom one sees, and how: out of what is true, in the order in which they lie over each other. */
export function createCast() {
  /** What each one is just like: its sign, which goes over into another one, and its tail beats so far. */
  const known = new Map<number, { gold: number; cold: number; tail: number; beat: number; seen: number }>();
  let turn = 0;

  /** Weed and rock candy. They come out of their place alone, so they are there again when one comes back. `drift` and `scale` as in `uDrift`. */
  function plants(wide: number, x: number, y: number, drift: number, scale: number, time: number): Drawn[] {
    const all: Drawn[] = [], half = 0.5 * wide / scale + 3, EACH = 1.45;
    const put = (kind: LookId, at: number, high: number, width: number, more: Partial<Drawn>): void => void all.push({ kind, x: (at - drift) * scale, y: high * scale - y, width: width * scale, heading: 0, roll: 1, bend: 0, beat: 1, dye: CLEAR, seed: -1, far: 0, ...SIGNS.none, ...more });
    for (let c = Math.floor((drift - half) / EACH); c <= (drift + half) / EACH; c++) {
      const a = some(c), b = some(c + 0.37), group = some(Math.floor(c / 5) + 0.71), at = (c + 0.7 * b) * EACH;
      // They stand in groups with free ground between them.
      if (group > 0.52 || a > 0.86) continue;
      const high = 2.6 + 4.8 * a * (0.5 + group);
      put("weed", at, 0.35 + high / 2, high, { heading: -Math.PI / 2 + 0.12 * (b - 0.5), beat: (0.55 + 0.25 * b) * time + 6.28 * a, bend: 1.4 * (a - 0.3), dye: b > 0.5 ? PLANTS["mint"]! : PLANTS["lime"]! });
    }
    for (let c = Math.floor((drift - half) / 9), end = (drift + half) / 9; c <= end; c++) if (some(c + 0.13) < 0.42) put("candy", (c + 0.2 + 0.6 * some(c + 0.29)) * 9, 0.42, 1.7 + 1.4 * some(c + 0.53), { heading: 0.10 * (some(c + 0.91) - 0.5) });
    // All of a kind in one go.
    return all.sort((a, b) => Number(a.kind > b.kind) - Number(a.kind < b.kind));
  }

  return (scene: Scene, drift: number, scale: number, time: number): Shown => {
    const { dt, truth, bodies: { solved, floating, torn } } = scene, { view, you, creatures, inside, giant, sea: { look: { juices }, giant: { kind: giantKind, width: large } } } = truth;
    turn++;
    const seen = (one: Creature): Drawn => {
      const isYou = one === you, want: Sign = isYou ? SIGNS.none : SIGNS[one.fit];
      let is = known.get(one.id);
      if (!is) known.set(one.id, (is = { ...want, beat: 6.28 * one.seed, seen: turn }));
      const part = ease(dt, TURNS);
      is.gold = mix(is.gold, want.gold, part), is.cold = mix(is.cold, want.cold, part), is.tail = mix(is.tail, want.tail, part), is.seen = turn;
      is.beat = (is.beat + dt * (2.4 + (3.0 * one.speed) / one.width)) % 6283.1853;
      const row = solved.get(one.id)?.row, own = juices[one.colour]!;
      return { kind: lookOf(one.kind), x: one.x - view.x, y: one.y - view.y, width: one.width, heading: one.heading, roll: one.roll, bend: one.bend, beat: is.beat, dye: isYou ? CLEAR : own, seed: one.seed, far: 0, gold: is.gold, cold: is.cold, tail: is.tail, ...(isYou && { heart: HEART }), ...(row !== undefined && { row, own }) };
    };
    const host = inside && creatures.find(({ id }) => id === inside.by), larger: Drawn[] = [], loose: Drawn[] = [], smaller: Drawn[] = [];
    for (const one of creatures) {
      if (one === host || (one.heldBy === you.id && one.id !== you.sockOf)) continue;
      const it = seen(one);
      (it.row === undefined ? loose : one.width > you.width ? larger : smaller).push(it);
    }
    const bySize = (a: Drawn, b: Drawn): number => b.width - a.width, meals: Drawn[] = floating.map(({ kind, x, y, width, turn, melted, seed, colour }) => ({ kind: kind === "bean" ? "sweet" : lookOf(kind), x: x - view.x, y: y - view.y, width, heading: turn, roll: 1, bend: 0, beat: 0, dye: juices[colour]!, seed: 2 + seed, far: melted, ...SIGNS.none, gold: 0.75 }));
    const all = [...larger.sort(bySize), ...loose.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0)), ...smaller.sort(bySize), seen(you), ...meals.sort((a, b) => (a.kind < b.kind ? -1 : 1))];
    if (host) all.push(seen(host));
    for (const { row, kind, colour } of torn) all.push({ kind: lookOf(kind), x: 0, y: 0, width: 1, heading: 0, roll: 1, bend: 0, beat: 0, dye: juices[colour]!, far: 0, row, own: juices[colour]!, ...SIGNS.none });
    if (turn % 300 === 0) for (const [id, { seen }] of known) if (seen < turn - 2) known.delete(id);

    // Before the giant comes, its shadow glides over the sea, far behind the hills and the way that it is going to swim.
    const far: Drawn[] = [], gone = giant.state === "shadow" ? giant.since : giant.state === "current" ? 3 + giant.since : -1;
    if (gone >= 0) {
      const width = Math.min(0.52 * view.tall, 0.75 * large), part = gone / GLIDES;
      far.push({ kind: lookOf(giantKind), x: giant.side * mix(-0.5 * view.wide - 1.6 * width, 0.5 * view.wide + 1.6 * width, part), y: 0.20 * view.tall, width, heading: giant.side > 0 ? 0.04 : Math.PI - 0.04, roll: giant.side, bend: 0, beat: 1.1 * time, dye: CLEAR, far: 1 - 0.42 * smooth(0, 0.15, part) * smooth(1, 0.85, part), ...SIGNS.large });
    }
    return { far, plants: plants(view.wide, view.x, view.y, drift, scale, time), all };
  };
}
