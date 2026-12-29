import { BODY_ROWS } from "../body/rows.ts";
import type { Colour, Creature, Scene } from "../contract.ts";
import { ease, mix, smooth } from "../core.ts";
import { groundAt, stonesIn, tablesIn } from "../seas/ground.ts";
import { SIGNS, type Drawn, type Shown, type Sign } from "./draw.ts";
import { createFlashes } from "./flash.ts";
import { createThick } from "./thick.ts";
import { lookOf } from "./shapes.ts";

/** Your own light, in every sea: a coral heart in a body as clear as water. */
const CLEAR: Colour = [0.90, 0.985, 0.99], HEART: Colour = [1.25, 0.27, 0.12];
/** So many seconds until one sign has become another one, and so many seconds the shadow of the giant takes across the picture. */
const TURNS = 0.16, GLIDES = 5.6;
/** So much of its size a meal has in the belly, which leaves room for the heart. */
const INSIDE = 0.68;

/** How a meal lies that points somewhere. As long as it has a face its back is up: to the left it is mirrored and not turned over, and then `heading` only says how far its nose is up. */
const lying = (turn: number, hasFace: boolean): { heading: number; roll: number } => (hasFace && Math.cos(turn) < 0 ? { heading: Math.PI - turn, roll: -1 } : { heading: turn, roll: 1 });

/** Whom one sees, and how: out of what is true, in the order in which they lie over each other. */
export function createCast() {
  /** What each one is just like: its sign, which goes over into another one, and its tail beats so far. */
  const known = new Map<number, { gold: number; cold: number; tail: number; beat: number; seen: number }>();
  let turn = 0;
  const thick = createThick(), flashes = createFlashes();

  /** Rock candy: small ones, large ones, and pairs of them. */
  function stones(truth: Scene["truth"], grown: number): Drawn[] {
    const { x, y, wide, tall } = truth.view, pixel = tall / 900;
    const tables = tablesIn(truth, x - 0.5 * wide - 9, x + 0.5 * wide + 9).map(({ x: at, room, thick }): Drawn => ({ kind: lookOf("table"), x: at - x, y: -y, width: (room + thick) * grown, heading: 0, roll: 1, bend: 0, beat: 0, dye: CLEAR, seed: -1, far: 0, ...SIGNS.none }));
    return tables.concat(stonesIn(truth, x - 0.5 * wide - 9, x + 0.5 * wide + 9).filter(({ width }) => width >= 12 * pixel).sort((a, b) => b.width - a.width).map(({ x: at, width: rests, lean, of }) => {
      const width = rests * grown;
      return { kind: lookOf(of), x: at - x, y: grown * groundAt(at) - 0.12 * width - y, width, heading: 0.12 * lean, roll: 1, bend: 0, beat: 0, dye: CLEAR, seed: -1, far: 0, ...SIGNS.none };
    }));
  }

  return (scene: Scene, grown: number, time: number): Shown => {
    const { dt, truth, water: { tumbles }, bodies: { solved, floating, torn, trembles, startled, rows } } = scene, { view, you, creatures, inside, giant, sea: { look: { juices }, giant: { kind: giantKind, width: large } } } = truth;
    turn++;
    const seen = (one: Creature): Drawn => {
      const isYou = one === you, want: Sign = isYou || (one.heldBy && one.heldBy !== you.id) ? SIGNS.none : one.isPast && one.fit === "sock" ? SIGNS.former : SIGNS[one.fit];
      let is = known.get(one.id);
      if (!is) known.set(one.id, (is = { ...want, beat: 6.28 * one.seed, seen: turn }));
      const part = ease(dt, TURNS);
      is.gold = mix(is.gold, want.gold, part), is.cold = mix(is.cold, want.cold, part), is.tail = mix(is.tail, want.tail, part), is.seen = turn;
      is.beat = (is.beat + dt * (2.4 + (3.0 * one.speed) / one.width)) % 6283.1853;
      // Over whom you are being pulled: that one pours from its own sign into the look that it has in your belly.
      const pours = one.id === you.sockOf ? smooth(0.05, 0.95, you.sock) : 0;
      const { row, shows } = solved.get(one.id) ?? {}, own = juices[one.colour]!;
      return { kind: lookOf(one.kind), x: one.x - view.x, y: one.y - view.y, width: one.width, heading: one.roll < 0 ? Math.PI - one.pitch : one.pitch, tumbled: tumbles.get(one.id) ?? 0, roll: one.roll, bend: one.bend, beat: is.beat, dye: isYou ? CLEAR : own, startled: startled.get(one.id) ?? 0, seed: one.seed, far: trembles.get(one.id) ?? 0, gold: mix(is.gold, 1, pours), cold: is.cold * (1 - pours), tail: is.tail, ...(isYou && { heart: HEART }), ...(row !== undefined && { row, own, shows, spine: [4, 15, 27].flatMap((i) => { const a = 4 * (32 * BODY_ROWS * row + i); return [rows[a]!, rows[a + 1]!]; }), isTurned: rows[4 * (32 * BODY_ROWS * row + 3) + 2]! > rows[4 * (32 * BODY_ROWS * row + 13) + 2]! }) };
    };
    const host = inside && creatures.find(({ id }) => id === inside.by), under: Drawn[] = [], larger: Drawn[] = [], loose: Drawn[] = [], smaller: Drawn[] = [];
    for (const one of creatures) {
      if (one === host || (one.heldBy === you.id && one.id !== you.sockOf)) continue;
      const it = seen(one);
      if (one.isBehind) { under.push(it); continue; }
      (it.row === undefined ? loose : one.width > you.width ? larger : smaller).push(it);
    }
    const bySize = (a: Drawn, b: Drawn): number => b.width - a.width, meals: Drawn[] = floating.map(({ kind, x, y, width, turn, melted, seed, colour, round, glow, pull }) => ({ kind: lookOf(kind), x: x - view.x, y: y - view.y, width: width * mix(1, INSIDE, round), ...lying(turn, round < 0.06), bend: round, beat: 0, dye: juices[colour]!, seed: 2 + seed, far: melted, heart: [...pull, 0], ...SIGNS.none, gold: mix(1, 0.55 + 0.45 * glow, round) }));
    const all = [...larger.sort(bySize), ...loose.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0)), ...smaller.sort(bySize)], me = seen(you), self = [me, ...meals.sort((a, b) => (a.kind < b.kind ? -1 : 1))];
    // What goes in goes through the ring of your lips, and nothing ever lies before your eyes.
    if (me.row !== undefined && [0, 6].some((at) => rows[4 * (32 * (BODY_ROWS * me.row! + 3) + at)]! > 0.03)) self.push({ ...me, part: 1 });
    if (me.row !== undefined && meals.length) self.push({ ...me, part: 2 });
    if (host) self.push(seen(host));
    for (const { row, kind, colour } of torn) all.push({ kind: lookOf(kind), x: 0, y: 0, width: 1, heading: 0, roll: 1, bend: 0, beat: 0, dye: juices[colour]!, far: 0, row, own: juices[colour]!, ...SIGNS.none });
    if (turn % 300 === 0) for (const [id, { seen }] of known) if (seen < turn - 2) known.delete(id);

    // Before the giant comes, its shadow glides over the sea, far behind the hills and the way that it is going to swim.
    const far: Drawn[] = [], gone = giant.state === "shadow" ? giant.since : giant.state === "current" ? 3 + giant.since : -1;
    if (gone >= 0) {
      const isGiant = giant.of === giantKind, up = (isGiant && truth.sea.giant.stands) || 0.04, width = isGiant ? Math.min(0.52 * view.tall, 0.75 * large) : 0.2 * view.tall, part = gone / GLIDES;
      far.push({ kind: lookOf(giant.of || giantKind), x: giant.side * mix(-0.5 * view.wide - 1.6 * width, 0.5 * view.wide + 1.6 * width, part), y: 0.20 * view.tall, width, heading: giant.side > 0 ? up : Math.PI - up, roll: giant.side, bend: 0, beat: 1.1 * time, dye: CLEAR, far: 1 - 0.42 * smooth(0, 0.15, part) * smooth(1, 0.85, part), ...SIGNS.large });
    }
    return { far, stones: stones(truth, grown), under, all, self, clouds: thick(scene), flashes: flashes(scene) };
  };
}
