import { BODY_ROWS } from "../body/rows.ts";
import type { Colour, Creature, Scene, Stand, Truth } from "../contract.ts";
import { clamp, ease, mix, smooth } from "../core.ts";
import { guarded } from "../guard.ts";
import { lookIn, placeAt, seenAt, stonesIn } from "../seas/ground.ts";
import { standsAt } from "../seas/stands.ts";
import { SIGNS, type Drawn, type Patch, type Shown, type Sign } from "./draw.ts";
import { withForms } from "./forms.ts";
import { light } from "./light.ts";
import { PLACES } from "../rules/numbers.ts";
import { parts } from "../rules/parts.ts";
import { REACHES, standing, type Around } from "./stands.ts";
import { isMade, kindOf, lookOf } from "./shapes.ts";

/** Your own light, in every sea: a coral heart in a body as clear as water. */
const CLEAR: Colour = [0.90, 0.985, 0.99], HEART: Colour = [1.25, 0.27, 0.12];
/** So many seconds until one sign has become another one, and so many seconds the shadow of the giant takes across the picture. */
const TURNS = 0.16, GLIDES = 5.6;
/**
 * Around you, when you hide, the light of the sea goes: so wide, in units, so much of it, and so much of the sea's own deep water comes for it. Between the stems of a
 * grove it is dim, and below a coral only a soft cool shade, in which the sand stays sand.
 */
const SHADES = { grove: { wide: 15, takes: 0.85, much: 0.12 }, roof: { wide: 9.5, takes: 0.50, much: 0.42 } } as const;
/** The sugars of the vents that bubbles come out of. */
const VENTS: readonly Colour[] = [[1.0, 0.62, 0.74], [0.80, 0.66, 1.0], [1.0, 0.72, 0.56]];
/** So far a current leans what sways in it, as an angle. */
const LEANS = -0.45, flow: [number, number] = [0, 0];
/** The light of a great fish as it runs through you: as bright as that of all others, and a little of white in it. Whoever has no light of its own has that of its juice. */
const tideOf = (kind: string, juice: Colour): Colour => { const its = kindOf(lookOf(kind)).light ?? juice.map((v) => v ** 2.2), most = Math.max(...its); return its.map((v) => mix(v / most, 1, 0.12)) as unknown as Colour; };
/** So many seconds the far shapes of a place take to come out of the water. */
const COMES = 1.2;
/** So much of its size a meal has in the belly, which leaves room for the heart. */
const INSIDE = 0.68;

/** How a meal lies that points somewhere. As long as it has a face its back is up: to the left it is mirrored and not turned over, and then `heading` only says how far its nose is up. */
/** Whether its tail is drawn first and its other eye last: when its head comes out to whoever looks. Seen from the side both ends are as near, and then only the eye counts that lies on this side: which one goes by where it looks, and not by a breath of its tail. */
const turnedOf = (rows: Float32Array, a: number, roll: number): boolean => { const x = rows[a]! - rows[a + 40]!, y = rows[a + 1]! - rows[a + 41]!, z = rows[a + 2]! - rows[a + 42]!, out = 0.42 * Math.hypot(x, y); return z > out || (z > -out && roll < 0); };
const lying = (turn: number, hasFace: boolean): { heading: number; roll: number } => (hasFace && Math.cos(turn) < 0 ? { heading: Math.PI - turn, roll: -1 } : { heading: turn, roll: 1 });

/** How far one is on the way to the next sea, 0 to 1, and how high the water stands there: it rises until it is that of the new one. */
export const wayOf = ({ sea, next, pull }: Pick<Truth, "sea" | "next" | "pull">): number => (next ? clamp(-Math.log(pull) / Math.log((sea.scale.grows * sea.scale.start) / next.scale.start)) : 0);
export const tallOf = (truth: Pick<Truth, "sea" | "next" | "pull" | "tall" | "you" | "view">): number => { const { next, tall, you: { width }, view } = truth; return next ? tall * (Math.max(next.places[0]!.tall * width, PLACES.sees * view.tall + PLACES.over * width) / tall) ** wayOf(truth) : tall; };

/** How far whatever stands in the old sea has gone by then, 0 to 1: all of it before one is there. */
export const sinksAt = (way: number): number => smooth(0.45, 0.95, way);

/** Whom one sees, and how: out of what is true, in the order in which they lie over each other. */
export function createCast() {
  /** What each one is just like: its sign, which goes over into another one, and its tail beats so far. */
  const known = new Map<number, { gold: number; cold: number; tail: number; beat: number; seen: number; isLarger?: boolean }>();
  let turn = 0, tide: Colour | undefined, shoals: ReturnType<typeof import("./shoals.ts").createShoals> | null = null;
  const none = { patches: [], still: 0 };
  let thick: ReturnType<NonNullable<typeof withForms.here>["createThick"]> | null = null;
  let flashes: ReturnType<NonNullable<typeof withForms.here>["createFlashes"]> | null = null;

  /** Rock candy: small ones, large ones, and pairs of them. */
  function stones(truth: Scene["truth"], grown: number, there: number): Drawn[] {
    const { x, y, wide, tall } = truth.view, pixel = tall / 900;
    return stonesIn(truth, x - 0.5 * wide - 9, x + 0.5 * wide + 9).filter(({ width }) => width >= 12 * pixel).sort((a, b) => b.width - a.width).filter(() => there > 0.005).map(({ x: at, width: rests, lean, of }) => {
      const width = rests * mix(0.5, 1, there);
      return { kind: lookOf(of), x: at - x, y: seenAt(at, grown, there) - 0.12 * width - y, width, heading: 0.12 * lean, roll: 1, bend: 0, beat: 0, dye: CLEAR, seed: -1, far: 1 - there, ...SIGNS.none };
    });
  }

  /** How far each place of the sea is there with its far shapes, 0 to 1: they come out of the water and go back into it as one swims from one to the next. */
  let there: number[] = [], sea = "";
  const came = new Map<string, number>();
  function stand({ dt, truth }: Scene, grown: number, exists: number, time: number): { readonly far: Drawn[]; readonly near: Drawn[]; readonly shines: Patch[] } {
    const far: Drawn[] = [], near: Drawn[] = [], shines: ReturnType<typeof standing>["shines"] = [], now = placeAt(truth, truth.view.x);
    if (sea !== truth.sea.id) sea = truth.sea.id, there = truth.sea.places.map((_, i) => Number(i === now));
    // On the way to the next sea what reaches the waves goes first, before its end comes into the picture. Where there is no ground any more all goes together with it, and all else before one is there: the new sea has none of it.
    const { next, pull } = truth, endsAll = !!next && lookIn(next, 0).floor === 0, leaves = next ? (of: Stand): number => (REACHES.has(of.kind) ? smooth(1, 0.80, pull) : endsAll ? smooth(1, 0.66, pull) : 1 - exists) : (): number => 1 - exists;
    const { dark, currents } = truth, around: Around = { cracks: truth.cracks, lightHere: dark && ((x, y) => parts.later!.lightAt(dark, x, y)), leans: currents?.length ? (x, y) => (parts.later!.driftAt(currents, x, y, 1, flow), LEANS * Math.tanh(0.5 * flow[0])) : undefined, leaves };
    const isBare = truth.sea.places.some((_, i) => lookIn(truth.sea, i).floor === 0);
    for (const i of truth.sea.places.keys()) {
      const much = (there[i] = mix(there[i]!, Number(i === now), ease(dt, COMES))), all = standing(lookIn(truth.sea, i), truth.view, tallOf(truth), time, standsAt(truth, i), (x) => seenAt(x, grown, exists), exists, around);
      if (much > 0.01) for (const one of all.far) far.push(much > 0.99 ? one : { ...one, far: mix(1, one.far, much) });
      // Where a sea has no ground in one of its places, what stands in the other comes and goes together with its ground, or it would hang in the water.
      if (much > 0.01) for (const one of all.near) near.push(!isBare || much > 0.99 ? one : { ...one, far: mix(1, one.far, much) });
      else if (!isBare) near.push(...all.near);
      shines.push(...(isBare ? all.shines.map((one) => ({ ...one, much: much * one.much })) : all.shines));
    }
    // Where it bubbles there is a vent of sugar in the ground, and it shines.
    if (isMade("vent") && exists > 0.005) for (const { x, wide } of truth.springs ?? []) if (Math.abs(x - truth.view.x) < 0.5 * truth.view.wide + 2 * wide) near.push({ kind: "vent", x: x - truth.view.x, y: seenAt(x, grown, exists) - 0.06 * wide - truth.view.y, width: 0.62 * wide * mix(0.5, 1, exists), heading: 0, roll: Math.sin(7 * x) < 0 ? -1 : 1, bend: 0, beat: 0, dye: VENTS[Math.floor(Math.abs(x)) % VENTS.length]!, seed: -1, far: 1 - exists, ...SIGNS.none });
    // Whatever has only just been fetched grows out of the ground.
    for (const list of [far, near]) for (const [i, one] of list.entries()) {
      if (!came.has(one.kind)) came.set(one.kind, time);
      const part = smooth(0, 0.7, time - came.get(one.kind)!);
      if (part < 1 && !REACHES.has(one.kind)) list[i] = { ...one, width: Math.max(1e-3, part * one.width) };
    }
    return { far, near, shines: shines.map((one) => { const part = smooth(0, 0.7, time - (came.get(lookOf(one.kind)) ?? time)); return { ...one, much: part * one.much, takes: part * (one.takes ?? 0) }; }) };
  }

  return (scene: Scene, grown: number, exists: number, time: number): Shown => {
    if (scene.instead) return scene.instead;
    const { dt, truth, water: { tumbles }, bodies: { solved, floating, taken, trembles, startled, rows, self: form } } = scene, { view, you, creatures, inside, giant, sea: { look: { juices }, giant: { kind: giantKind, width: large } } } = truth;
    turn++;
    // The new part takes the light of whoever melts in you, also when the next sea is there already.
    const great = form.part ? undefined : creatures.find(({ id }) => id === giant.id);
    if (great) tide = tideOf(giantKind, juices[great.colour]!);
    const seen = (one: Creature): Drawn => {
      const isYou = one === you, want: Sign = isYou || (one.heldBy && one.heldBy !== you.id) ? SIGNS.none : one.isPast && one.fit === "sock" ? SIGNS.former : SIGNS[one.fit];
      let is = known.get(one.id);
      if (!is) known.set(one.id, (is = { ...want, beat: 6.28 * one.seed, seen: turn }));
      // Gold is what one can bite: the tip of an arm only as long as that lies there.
      const part = ease(dt, mix(0.7, TURNS, exists));
      is.gold = mix(is.gold, want.gold, part), is.cold = mix(is.cold, want.cold, part), is.tail = mix(is.tail, one.bitten ? (one.mood === "sleepy" && one.arms !== 0 ? -1 : 0) : want.tail, part), is.seen = turn;
      is.beat = (is.beat + dt * (2.4 + (3.0 * one.speed) / one.width)) % 6283.1853;
      // Over whom you are being pulled: that one pours from its own sign into the look that it has in your belly.
      const pours = one.id === you.sockOf ? smooth(0.05, 0.95, you.sock) : 0;
      const { row, shows } = solved.get(one.id) ?? {}, own = juices[one.colour]!;
      // An arm tells its way by its pitch alone, all round, and has no other side.
      // One that waits with a light is hardly more than a shade behind it, until you have bitten.
      const bite = scene.bodies.aside.bite?.id === one.id ? scene.bodies.aside.bite : undefined, lit = bite?.lit || one.lit, shy = one.lit !== undefined && one.fit !== "food" && !one.isPast ? 0.62 * clamp(lit ?? 0) : 0;
      const roll = one.bitten && row === undefined && Math.cos(one.pitch) < 0 ? -1 : one.roll;
      return { kind: lookOf(one.kind), x: one.x - view.x + (isYou ? scene.bodies.aside.x : 0), y: one.y - view.y + (isYou ? scene.bodies.aside.y : 0), width: isYou && row !== undefined ? rows[4 * 32 * BODY_ROWS * row + 3]! : one.width, heading: one.roll < 0 ? Math.PI - one.pitch : one.pitch, tumbled: tumbles.get(one.id) ?? 0, roll, bend: one.bend, beat: is.beat, dye: isYou ? CLEAR : own, ...(isYou && { self: { ...form, tide } }), open: one.blown ?? 0, ...(lit !== undefined && { lit, bow: [bite?.x ?? 0, bite?.y ?? 0, -1 - shy] as const }), startled: startled.get(one.id) ?? 0, seed: one.seed, far: trembles.get(one.id) ?? 0, gold: mix(is.gold, 1, pours), cold: is.cold * (1 - pours), tail: is.tail, arms: one.arms, ...(isYou && { heart: HEART }), ...(row !== undefined && { row, own, shows, spine: [4, 15, 27].flatMap((i) => { const a = 4 * (32 * BODY_ROWS * row + i); return [rows[a]!, rows[a + 1]!]; }), isTurned: turnedOf(rows, 4 * (32 * BODY_ROWS * row + 3), one.roll) }) };
    };
    const { aside } = scene.bodies, { grip } = aside, host = creatures.find(({ id }) => id === (aside.by || inside?.by)), under: Drawn[] = [], larger: Drawn[] = [], loose: Drawn[] = [], who: Creature[] = [], smaller: Drawn[] = [], sock: Drawn[] = [];
    let before: Drawn | null = null;
    for (const one of creatures) {
      if (one === host || (one.heldBy === you.id && one.id !== you.sockOf)) continue;
      const it = guarded(`the look of ${one.kind}`, () => seen(one), null);
      if (!it) continue;
      if (one.isBehind) { under.push(it); continue; }
      // An arm that has you lies round you: one half of its curl behind you, the other one before you.
      if (one.id === grip?.id && it.row !== undefined) { const winds = (side: number): Drawn => ({ ...it, gate: [grip.x - view.x, grip.y - view.y, grip.wayX, grip.wayY, grip.wide, 0, 0, side, grip.onX, grip.onY, 0, 0, grip.lies, grip.side] }); larger.push(winds(-1)), (before = winds(1)); continue; }
      // Over whom you are being pulled: nobody else swims between the two of you.
      if (one.id === you.sockOf) { sock.push(it); continue; }
      if (it.row === undefined) who.push(one);
      // Who was behind the others stays there, also when you get larger all of a sudden.
      (it.row === undefined ? loose : (known.get(one.id)!.isLarger ??= one.width > you.width) ? larger : smaller).push(it);
    }
    const me = seen(you);
    shoals ??= parts.shoals?.createShoals() ?? null, shoals?.(loose, who, larger, me, view.tall, dt);
    const bySize = (a: Drawn, b: Drawn): number => b.width - a.width, drawn = (isWanted: boolean): Drawn[] => floating.filter(({ isOut }) => !!isOut === isWanted).map(({ kind, x, y, width, turn, seed, colour, round, pull }) => ({ kind: lookOf(kind), x: x - view.x, y: y - view.y, width: width * mix(1, INSIDE, round), ...lying(turn, round < 0.06), bend: round, beat: 0, dye: juices[colour]!, seed: 2 + seed, far: 0, heart: [...pull, 0], ...SIGNS.none, gold: mix(1, 0.55, round) }));
    const all = [...larger.sort(bySize), ...loose.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0)), ...smaller.sort(bySize)], meals = drawn(false), self: Drawn[] = [...drawn(true), ...sock, ...taken.map(({ one, age }): Drawn => { const it = seen(one); return { ...it, gold: Math.max(0.25, 1 - 2.5 * age), tail: it.tail * Math.max(0, 1 - 3 * age) }; }), me, ...meals.sort((a, b) => (a.kind < b.kind ? -1 : 1))];
    // What goes in goes through the ring of your lips, and nothing ever lies before your eyes.
    if (me.row !== undefined && [0, 6].some((at) => rows[4 * (32 * (BODY_ROWS * me.row! + 3) + at)]! > 0.03)) self.push({ ...me, part: 1 });
    if (me.row !== undefined && meals.length) self.push({ ...me, part: 2 });
    if (before) self.push(before);
    // On your way through its lips you are before whoever swallows you as far as you are not in yet, with the near half of the lips before you, and what is in already is seen through its skin. Then all of you is.
    if (host) {
      const its = seen(host), { gate } = aside, [inX, inY, ...large] = gate?.room ?? [0, 0, 0, 0];
      const through = (side: number): Drawn[] => self.filter((one) => side !== 1 || one.row !== undefined).map((one) => (one.row === undefined || !gate ? one : { ...one, gate: [gate.x - view.x, gate.y - view.y, gate.outX, gate.outY, gate.wide, gate.much, gate.tilt, side, ...(side > 0 ? [0, 0, 0, 0] : [inX - view.x, inY - view.y, ...large]), gate.floor, gate.ceil] }));
      self.splice(0, self.length, ...(!gate?.isOpen ? [...through(0), its] : [...(gate.isCut ? [...through(-1), its, ...through(1)] : [its, ...through(2)]), { ...its, part: 1 as const }]));
    }
    if (turn % 300 === 0) for (const [id, { seen }] of known) if (seen < turn - 2) known.delete(id);

    // Before the giant comes, its shadow glides over the sea, far behind the hills and the way that it is going to swim. Never out of the water.
    const stood = stand(scene, grown, exists, time), far = stood.far, gone = giant.state === "shadow" ? giant.since : giant.state === "current" ? 3 + giant.since : -1;
    if (gone >= 0 && isMade(giant.of || giantKind)) {
      const isGiant = giant.of === giantKind, up = (isGiant && truth.sea.giant.stands) || 0.04, width = isGiant ? Math.min(0.52 * view.tall, 0.75 * large) : 0.2 * view.tall, part = gone / GLIDES;
      far.push({ kind: lookOf(giant.of || giantKind), x: giant.side * mix(-0.5 * view.wide - 1.6 * width, 0.5 * view.wide + 1.6 * width, part), y: Math.min(0.20 * view.tall, truth.tall - view.y - 0.8 * width), width, heading: giant.side > 0 ? up : Math.PI - up, roll: giant.side, bend: 0, beat: 1.1 * time, dye: CLEAR, far: 1 - 0.42 * smooth(0, 0.15, part) * smooth(1, 0.85, part), ...SIGNS.large });
    }
    // Hidden between stems or below a roof it is dim around you, in the colour of the sea.
    const lights = (flashes ??= withForms.here?.createFlashes() ?? null)?.(scene) ?? none, here = placeAt(truth, you.x), { wide: shades, takes, much } = SHADES[truth.sea.places[here]!.ground.groves ? "grove" : "roof"];
    const hidden = truth.shade > 0.02 ? [{ x: you.x - view.x, y: you.y - view.y, way: 0, wide: shades, high: shades, light: light(lookIn(truth.sea, here).water[2]), much: much * truth.shade, takes: takes * truth.shade }] : [];
    const { dark } = truth, night = dark && { much: dark.much, at: (x: number, y: number) => parts.later!.lightAt(dark, x + view.x, y + view.y), lamps: dark.glows.map(({ of, x: atX, y: atY, reach, much, light: [r, g, b] }) => ({ x: atX - view.x + (of === "you" ? scene.bodies.aside.x : 0), y: atY - view.y + (of === "you" ? scene.bodies.aside.y : 0), wide: reach, high: reach, way: 0, light: [r, g, b] as const, much })) };
    const { finds } = scene;
    return { ...(night && { dark: night }), far, stones: [...stones(truth, grown, exists), ...stood.near, ...(finds?.stones ?? [])], under, all: [...all, ...(finds?.all ?? [])], self: [...self, ...(finds?.self ?? [])], clouds: (thick ??= withForms.here?.createThick() ?? null)?.(scene), flashes: { ...lights, patches: [...lights.patches, ...stood.shines, ...hidden, ...(finds?.flashes?.patches ?? [])] } };
  };
}
