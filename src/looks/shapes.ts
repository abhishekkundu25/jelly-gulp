import type { Shape } from "../contract.ts";
import { bean } from "./bean.ts";
import { bottle } from "./bottle.ts";
import { carp } from "./carp.ts";
import { corsair } from "./corsair.ts";
import { croc } from "./croc.ts";
import type { Form } from "./form.ts";
import { eel } from "./eel.ts";
import { gummy } from "./gummy.ts";
import { lochie } from "./lochie.ts";
import { manta } from "./manta.ts";
import { narwhal } from "./narwhal.ts";
import { parasol } from "./parasol.ts";
import { pearl } from "./pearl.ts";
import { candy } from "./plants.ts";
import { puffer } from "./puffer.ts";
import { ring } from "./ring.ts";
import { seahorse } from "./seahorse.ts";
import { shark } from "./shark.ts";
import { shrimp } from "./shrimp.ts";
import { silver } from "./silver.ts";
import { star } from "./star.ts";
import { turtle } from "./turtle.ts";
import { sunfish } from "./sunfish.ts";
import { whale } from "./whale.ts";
import { you } from "./you.ts";

/** How a kind is made, how high its body is there, and how far it turns its face to whoever looks, as an angle. */
export interface Kind { /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean; /** Its arms: where they begin, how far they open and close as it swims, and how far each of them waves by itself. */ readonly arms?: readonly [from: number, opens: number, waves: number]; /** How much of its own colour it keeps although it is larger than you, 0 to 1, and the light in its middle then: the great fish are the most beautiful, and only their rim is cold. */ readonly keeps?: number; readonly light?: readonly [number, number, number]; /** It blows itself up as it winds up, to a ball so many times as high. */ readonly puffs?: number; /** It stands in the water, its nose so far up, as an angle. */ readonly stands?: number; readonly make: () => Form; readonly tall: number; readonly shows: number; /** Where in it the light in its middle is, and how large. */ readonly heart?: readonly [x: number, y: number, size: number]; }
const KINDS = {
  bean: { make: bean, tall: 1.0, shows: 0.42 }, shrimp: { make: shrimp, tall: 1.05, shows: 0.30 }, gummy: { make: gummy, tall: 0.94, shows: 0.30, heart: [0.36, 0, 0.30] },
  shark: { make: shark, tall: 0.66, shows: 0.34, heart: [0.40, -0.02, 0.24] }, whale: { make: whale, tall: 0.67, shows: 0.22, heart: [0.42, 0, 0.30] }, you: { make: you, tall: 1.08, shows: 0.46, heart: [0.26, -0.06, 0.21] },
  corsair: { make: corsair, tall: 0.60, shows: 0.34, heart: [0.36, -0.02, 0.20] }, eel: { make: eel, tall: 0.36, shows: 0.30, isWavy: true }, 
  pearl: { make: pearl, tall: 2.0, shows: 0.30 }, ring: { make: ring, tall: 1.96, shows: 0.34 }, bottle: { make: bottle, tall: 0.92, shows: 0.34, heart: [0.35, 0, 0.32] }, parasol: { make: parasol, tall: 1.34, shows: 0.30 }, star: { make: star, tall: 1.8, shows: 0.22 },
  croc: { make: croc, tall: 0.42, shows: 0.34, heart: [0.02, 0, 0.17] }, lochie: { make: lochie, tall: 0.52, shows: 0.24, heart: [-0.10, 0, 0.20] },
  puffer: { make: puffer, tall: 1.25, shows: 0.40, puffs: 1.42, heart: [0.20, 0, 0.26] }, carp: { make: carp, tall: 0.75, shows: 0.24, keeps: 0.85, light: [0.62, 0.30, 0.04], heart: [0.34, 0, 0.26] }, silver: { make: silver, tall: 0.48, shows: 0.24 },
  manta: { make: manta, tall: 1.05, shows: 0.16, keeps: 0.60, light: [0.10, 0.22, 0.55], heart: [0.36, 0, 0.14] }, sunfish: { make: sunfish, tall: 1.20, shows: 0.26, keeps: 0.85, light: [0.42, 0.36, 0.22], heart: [0.30, 0, 0.30] },
  seahorse: { make: seahorse, tall: 1.05, shows: 0.24, stands: 1.36, keeps: 0.85, light: [0.60, 0.16, 0.24], heart: [0.12, -0.05, 0.16] }, turtle: { make: turtle, tall: 0.95, shows: 0.26, keeps: 0.85, light: [0.36, 0.42, 0.10], heart: [-0.08, 0.10, 0.26] }, narwhal: { make: narwhal, tall: 0.60, shows: 0.26, keeps: 0.85, light: [0.16, 0.30, 0.46], heart: [0.40, 0, 0.18] },
  candy: { make: candy, tall: 1.6, shows: 0 },
} satisfies Record<string, Kind>;
/** Those of the later levels: each comes in a file of its own, while one still plays the level before. */
const LATER = {
  flyer: () => import("./flyer.ts"), blue: () => import("./deep/blue.ts"), calf: () => import("./deep/calf.ts"), ship: () => import("./deep/ship.ts"), submarine: () => import("./deep/submarine.ts"),
  serpent: () => import("./deep/serpent.ts"), squid: () => import("./deep/squid.ts"), kraken: () => import("./deep/kraken.ts"),
  fan: () => import("./lands/fan.ts"), branch: () => import("./lands/branch.ts"), tubes: () => import("./lands/tubes.ts"), arch: () => import("./lands/arch.ts"), kelp: () => import("./lands/kelp.ts"),
  ice: () => import("./lands/ice.ts"), wreck: () => import("./lands/wreck.ts"), peak: () => import("./lands/peak.ts"), cliff: () => import("./lands/cliff.ts"),
  anemone: () => import("./lands/anemone.ts"), table: () => import("./lands/table.ts"), hollow: () => import("./lands/hollow.ts"), throne: () => import("./lands/throne.ts"),
  snail: () => import("./lands/snail.ts"), clam: () => import("./lands/clam.ts"), lostring: () => import("./lands/lostring.ts"), flask: () => import("./lands/flask.ts"),
} satisfies Record<string, () => Promise<{ readonly kind: Kind }>>;
export type LookId = keyof typeof KINDS | keyof typeof LATER;
const here = new Map<string, Kind>(Object.entries(KINDS));
/** Fetches those of `kinds` that are not here yet. Until then each of them looks like a gummy fish. Tells who has come: they still have to be prepared. */
export async function bring(kinds: readonly string[]): Promise<readonly LookId[]> {
  const asked = kinds.filter((id): id is keyof typeof LATER => id in LATER && !here.has(id)), all = await Promise.all(asked.map((id) => LATER[id]()));
  const come = asked.filter((id, i) => !here.has(id) && here.set(id, all[i]!.kind));
  LOOKS.push(...come);
  return come;
}
export const isHere = (kind: string): boolean => here.has(kind);
/** Who stands in for whom, until that one is made. */
const STANDS: Readonly<Record<string, LookId>> = { coral: "candy", lionfish: "sunfish", barracuda: "narwhal", fringehead: "sunfish", leopard: "narwhal" };
/** Whoever has no looks of its own is a gummy fish. */
export const lookOf = (kind: string): LookId => (here.has(kind) ? (kind as LookId) : STANDS[kind] ?? "gummy");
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
const made = new Map<LookId, Skin>();
/** The skin of a kind at rest, the same one each time. The solver binds its lattice to it. */
export function shapeOf(kind: string): Skin {
  const id = lookOf(kind);
  let skin = made.get(id);
  if (!skin) {
    const { make, tall, puffs = 0 } = kindOf(id), { position, normal, colour, place, loose, index, lips, eyes, body: [from, to] } = make();
    // The last that was put in are its two eyes.
    const [one = index.length, other = one] = eyes.slice(-2);
    made.set(id, (skin = {
      position: Float32Array.from(position, (v) => v / tall), normal: Float32Array.from(normal), paint: Uint8Array.from(colour), index: Uint32Array.from(index), turned: Uint32Array.of(...index.slice(0, from), ...backwards(index.slice(from, to)), ...index.slice(to, one), ...index.slice(other), ...index.slice(one, other)),
      puffs, lips: lips && [lips[0] / tall, lips[1] / tall, lips[2] / tall],
      finish: Float32Array.from(place, (v, i) => (i % 4 === 0 && place[i + 1]! < 0.5) || (i % 4 === 2 && place[i - 1]! > 4.5) ? v / tall : v), loose: Float32Array.from(loose, (v, i) => (i % 2 === 0 && loose[i + 1] === 3 ? v / tall : v)),
    }));
  }
  return skin;
}
