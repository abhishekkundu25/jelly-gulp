import type { Shape } from "../contract.ts";
import { bean } from "./bean.ts";
import { bottle } from "./bottle.ts";
import { carp } from "./carp.ts";
import { corsair } from "./corsair.ts";
import { croc } from "./croc.ts";
import type { Form } from "./form.ts";
import { eel } from "./eel.ts";
import { formOf, made as madeYou } from "./forms.ts";
import { gummy } from "./gummy.ts";
import { lochie } from "./lochie.ts";
import { parasol } from "./parasol.ts";
import { pearl } from "./pearl.ts";
import { candy } from "./plants.ts";
import { puffer } from "./puffer.ts";
import { ring } from "./ring.ts";
import { shark } from "./shark.ts";
import { shrimp } from "./shrimp.ts";
import { star } from "./star.ts";
import { silver } from "./silver.ts";
import { whale } from "./whale.ts";

/** How a kind is made, how high its body is there, and how far it turns its face to whoever looks, as an angle. */
export interface Kind { /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean; /** Its arms: where they begin, how far they open and close as it swims, and how far each of them waves by itself. */ readonly arms?: readonly [from: number, opens: number, waves: number]; /** How much of its own colour it keeps although it is larger than you, 0 to 1, and the light in its middle then: the great fish are the most beautiful, and only their rim is cold. */ readonly keeps?: number; readonly light?: readonly [number, number, number]; /** It blows itself up as it winds up, to a ball so many times as high. */ readonly puffs?: number; /** Its fins lie folded, so much of them as a part, and it opens them as it winds up. */ readonly fans?: number; /** It stands in the water, its nose so far up, as an angle. */ readonly stands?: number; readonly make: () => Form; readonly tall: number; readonly shows: number; /** Where in it the light in its middle is, and how large. */ readonly heart?: readonly [x: number, y: number, size: number]; }
/** You are another one after each great fish. What the solver has to know is the grown up one of each form: a young one is a part of that. */
const youAs = (n: number) => { const one = { look: formOf(n), there: 1, grown: 1 }; return { form: (): Form => madeYou([one], one), tall: 1.08 * one.look.high }; }, YOU = /^you (\d+)$/;
/** The kind that you are as the so many-th form. */
export const youOf = (n: number): string => `you ${n}`;
const KINDS = {
  bean: { make: bean, tall: 1.0, shows: 0.42 }, shrimp: { make: shrimp, tall: 1.05, shows: 0.30 }, gummy: { make: gummy, tall: 0.94, shows: 0.30, heart: [0.36, 0, 0.30] },
  shark: { make: shark, tall: 0.66, shows: 0.34, heart: [0.40, -0.02, 0.24] }, whale: { make: whale, tall: 0.67, shows: 0.22, heart: [0.42, 0, 0.30] }, you: { make: youAs(0).form, tall: youAs(0).tall, shows: 0.46, heart: [0.26, -0.06, 0.21] },
  corsair: { make: corsair, tall: 0.60, shows: 0.34, heart: [0.36, -0.02, 0.20] }, eel: { make: eel, tall: 0.36, shows: 0.30, isWavy: true }, 
  pearl: { make: pearl, tall: 2.0, shows: 0.30 }, ring: { make: ring, tall: 1.96, shows: 0.34 }, bottle: { make: bottle, tall: 0.92, shows: 0.34, heart: [0.35, 0, 0.32] }, parasol: { make: parasol, tall: 1.34, shows: 0.30 }, star: { make: star, tall: 1.8, shows: 0.22 },
  croc: { make: croc, tall: 0.42, shows: 0.34, heart: [0.02, 0, 0.17] }, lochie: { make: lochie, tall: 0.52, shows: 0.24, heart: [-0.10, 0, 0.20] },
  puffer: { make: puffer, tall: 1.25, shows: 0.40, puffs: 1.42, heart: [0.20, 0, 0.26] }, carp: { make: carp, tall: 0.75, shows: 0.24, keeps: 0.85, light: [0.62, 0.30, 0.04], heart: [0.34, 0, 0.26] }, silver: { make: silver, tall: 0.48, shows: 0.24 },
  candy: { make: candy, tall: 1.6, shows: 0 },
} satisfies Record<string, Kind>;
/** Those of the later levels: each comes in a file of its own, while one still plays the level before. */
const LATER = {
  lionfish: () => import("./deep/lionfish.ts"), barracuda: () => import("./deep/barracuda.ts"), seahorse: () => import("./deep/seahorse.ts"), turtle: () => import("./deep/turtle.ts"),
  narwhal: () => import("./deep/narwhal.ts"), manta: () => import("./deep/manta.ts"), sunfish: () => import("./deep/sunfish.ts"), cloak: () => import("./deep/cloak.ts"), leopard: () => import("./deep/leopard.ts"),
  flyer: () => import("./flyer.ts"), blue: () => import("./deep/blue.ts"), calf: () => import("./deep/calf.ts"), ship: () => import("./deep/ship.ts"), submarine: () => import("./deep/submarine.ts"),
  serpent: () => import("./deep/serpent.ts"), squid: () => import("./deep/squid.ts"), kraken: () => import("./deep/kraken.ts"),
  fan: () => import("./lands/fan.ts"), branch: () => import("./lands/branch.ts"), tubes: () => import("./lands/tubes.ts"), arch: () => import("./lands/arch.ts"), kelp: () => import("./lands/kelp.ts"),
  ice: () => import("./lands/ice.ts"), wreck: () => import("./lands/wreck.ts"), peak: () => import("./lands/peak.ts"), cliff: () => import("./lands/cliff.ts"),
  anemone: () => import("./lands/anemone.ts"), table: () => import("./lands/table.ts"), hollow: () => import("./lands/hollow.ts"), throne: () => import("./lands/throne.ts"),
  snail: () => import("./lands/snail.ts"), clam: () => import("./lands/clam.ts"), lostring: () => import("./lands/lostring.ts"), flask: () => import("./lands/flask.ts"),
} satisfies Record<string, () => Promise<{ readonly kind: Kind }>>;
/** Their names, for whoever wants all of them. */
export const COMING = Object.keys(LATER) as (keyof typeof LATER)[];
export type LookId = keyof typeof KINDS | keyof typeof LATER;
/** Who stands in for whom, until that one is made. */
const STANDS: Readonly<Record<string, LookId>> = { coral: "candy", fringehead: "lionfish" };
const here = new Map<string, Kind>(Object.entries(KINDS));
/** Fetches those of `kinds` that are not here yet. Until then each of them looks like a gummy fish. Tells who has come: they still have to be prepared. */
export async function bring(kinds: readonly string[]): Promise<readonly LookId[]> {
  const asked = [...new Set(kinds.map((id) => STANDS[id] ?? id))].filter((id): id is keyof typeof LATER => id in LATER && !here.has(id)), all = await Promise.all(asked.map((id) => LATER[id]()));
  const come = asked.filter((id, i) => !here.has(id) && here.set(id, all[i]!.kind));
  LOOKS.push(...come);
  return come;
}
export const isMade = (kind: string): boolean => made.has(kind);
/** Whoever has no looks of its own is a gummy fish. */
export const lookOf = (kind: string): LookId => { const id = STANDS[kind] ?? kind; return here.has(id) ? (id as LookId) : YOU.test(kind) ? "you" : "gummy"; };
/** All that are here. */
export const LOOKS = Object.keys(KINDS) as LookId[];
export const kindOf = (id: LookId): Kind => here.get(id)!;

/** A skin at rest, 1 high, as the contract says, with what its places are made of. */
export interface Skin extends Required<Shape> {
  readonly finish: Float32Array;
  /** The same corners as `index`, but the body from its tail to its nose and the other eye last: nothing here has a depth, so its farther end has to come first. */
  readonly turned: Uint32Array;
}
/** Three corners at a time, the last three first. */
const backwards = (index: readonly number[]): number[] => index.map((_, i) => index[index.length - 3 - 3 * Math.floor(i / 3) + (i % 3)]!);
const made = new Map<string, Skin>();
/** A form as a shape 1 high, as the contract says, a little at a time. */
export function* skinning(form: Form, tall: number, puffs = 0, fans = 0): Generator<void, Skin> {
  while (!form.goes()) yield;
  const { position, normal, colour, place, loose, index, lips, eyes, body: [from, to] } = form;
  // The last that was put in are its two eyes.
  const [one = index.length, other = one] = eyes.slice(-2);
  const scaled = Float32Array.from(position, (v) => v / tall);
  yield;
  const turned = Uint32Array.of(...index.slice(0, from), ...backwards(index.slice(from, to)), ...index.slice(to, one), ...index.slice(other), ...index.slice(one, other));
  yield;
  const finish = Float32Array.from(place, (v, i) => (i % 4 === 0 && place[i + 1]! < 0.5) || (i % 4 === 2 && place[i - 1]! > 4.5) ? v / tall : v);
  yield;
  return { position: scaled, normal: Float32Array.from(normal), paint: Uint8Array.from(colour), index: Uint32Array.from(index), turned, puffs, fans, lips: lips && [lips[0] / tall, lips[1] / tall, lips[2] / tall], finish, loose: Float32Array.from(loose, (v, i) => (i % 2 === 0 && loose[i + 1] === 3 ? v / tall : v)) };
}
/** Whoever is being made just now. */
const making = new Map<string, Generator<void, Skin>>();
const nameOf = (kind: string): string => { const form = kind === "you" ? "0" : YOU.exec(kind)?.[1]; return form ? formOf(Number(form)).name : lookOf(kind); };
/** Makes the skin of a kind a little further, much less than a millisecond. True when it is there. */
export function makes(kind: string): boolean {
  const name = nameOf(kind);
  if (made.has(name)) return true;
  let goes = making.get(name);
  if (!goes) {
    const form = kind === "you" ? "0" : YOU.exec(kind)?.[1], id = lookOf(kind), { form: make, tall } = form ? youAs(Number(form)) : { form: kindOf(id).make, tall: kindOf(id).tall }, { puffs, fans } = kindOf(id);
    making.set(name, (goes = skinning(make(), tall, puffs, fans)));
  }
  const { done, value } = goes.next();
  if (done) made.set(name, value), making.delete(name);
  return !!done;
}
/** The skin of a kind at rest, the same one each time. The solver binds its lattice to it. */
export function shapeOf(kind: string): Skin {
  while (!makes(kind));
  return made.get(nameOf(kind))!;
}
