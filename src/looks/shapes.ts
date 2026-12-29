import type { Shape } from "../contract.ts";
import { bean } from "./bean.ts";
import { bottle } from "./bottle.ts";
import { carp } from "./carp.ts";
import { corsair } from "./corsair.ts";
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
export interface Kind { /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean; /** Its arms: where they begin, how far they open and close as it swims, and how far each of them waves by itself. */ readonly arms?: readonly [from: number, opens: number, waves: number]; /** How much of its own colour it keeps although it is larger than you, 0 to 1, and the light in its middle then: the great fish are the most beautiful, and only their rim is cold. */ readonly keeps?: number; readonly light?: readonly [number, number, number]; /** As a hunter it is dark: how much of red, green and blue its jelly swallows then. Usually that leaves the violet of blackberries. */ readonly night?: readonly [number, number, number]; /** It blows itself up as it winds up, to a ball so many times as high. */ readonly puffs?: number; /** An arm: from where on in its form its tip rolls up as it winds up, and how far round. */ readonly rolls?: readonly [from: number, round: number]; /** The same with only so many arms, and how many those are in all. */ readonly limbs?: readonly [all: number, make: (arms: number) => Form]; /** It opens its arms as it winds up, so many times as wide and once more. */ readonly spreads?: number; /** Where before it a lantern seems to swim, x and y in its form, and how wide that is there: what others take for food. */ readonly lure?: readonly [x: number, y: number, width: number]; /** Its fins lie folded, so much of them as a part, and it opens them as it winds up. */ readonly fans?: number; /** It keeps its colour only until it opens its fins: before that it looks like something else. */ readonly hides?: boolean; /** It stands in the water, its nose so far up, as an angle. */ readonly stands?: number; readonly make: () => Form; readonly tall: number; readonly shows: number; /** Where in it the light in its middle is, and how large. */ readonly heart?: readonly [x: number, y: number, size: number]; }
/** You are another one after each great fish. What the solver has to know is the grown up one of each form: a young one is a part of that. */
const youAs = (n: number) => { const one = { look: formOf(n), there: 1, grown: 1 }; return { form: (): Form => madeYou([one], one), tall: 1.08 * one.look.high }; }, YOU = /^you (\d+)$/;
/** The kind that you are as the so many-th form. */
export const youOf = (n: number): string => `you ${n}`;
const KINDS = {
  bean: { make: bean, tall: 1.0, shows: 0.42 }, shrimp: { make: shrimp, tall: 1.05, shows: 0.30 }, gummy: { make: gummy, tall: 0.94, shows: 0.30, heart: [0.36, 0, 0.30] },
  shark: { make: shark, tall: 0.66, shows: 0.34, heart: [0.40, -0.02, 0.24] }, whale: { make: whale, tall: 0.67, shows: 0.22, heart: [0.42, 0, 0.30] }, you: { make: youAs(0).form, tall: youAs(0).tall, shows: 0.46, heart: [0.26, -0.06, 0.21] },
  corsair: { make: corsair, tall: 0.60, shows: 0.34, heart: [0.36, -0.02, 0.20] }, eel: { make: eel, tall: 0.36, shows: 0.30, isWavy: true }, 
  pearl: { make: pearl, tall: 2.0, shows: 0.30 }, ring: { make: ring, tall: 1.96, shows: 0.34 }, bottle: { make: bottle, tall: 0.92, shows: 0.34, heart: [0.35, 0, 0.32] }, parasol: { make: parasol, tall: 1.34, shows: 0.30 }, star: { make: star, tall: 1.8, shows: 0.22 },
  lochie: { make: lochie, tall: 0.52, shows: 0.24, heart: [-0.10, 0, 0.20] },
  puffer: { make: puffer, tall: 1.25, shows: 0.40, puffs: 1.42, heart: [0.20, 0, 0.26] }, carp: { make: carp, tall: 0.75, shows: 0.24, keeps: 0.85, light: [0.62, 0.30, 0.04], heart: [0.34, 0, 0.26] }, silver: { make: silver, tall: 0.48, shows: 0.24 },
  candy: { make: candy, tall: 1.6, shows: 0 },
} satisfies Record<string, Kind>;
/** Those of the later levels: each comes in a file of its own, while one still plays the level before. */
const LATER = {
  lionfish: () => import("./deep/lionfish.ts"), barracuda: () => import("./deep/barracuda.ts"), seahorse: () => import("./deep/seahorse.ts"), turtle: () => import("./deep/turtle.ts"),
  narwhal: () => import("./deep/narwhal.ts"), manta: () => import("./deep/manta.ts"), sunfish: () => import("./deep/sunfish.ts"), cloak: () => import("./deep/cloak.ts"), leopard: () => import("./deep/leopard.ts"),
  croc: () => import("./deep/croc.ts"), newt: () => import("./deep/newt.ts"), pike: () => import("./deep/pike.ts"), snowfin: () => import("./deep/snowfin.ts"), seal: () => import("./deep/seal.ts"), frostback: () => import("./deep/frostback.ts"),
  coin: () => import("./deep/coin.ts"), octopus: () => import("./deep/octopus.ts"), moray: () => import("./deep/moray.ts"), sailfish: () => import("./deep/sailfish.ts"), hammerhead: () => import("./deep/hammerhead.ts"),
  flyer: () => import("./flyer.ts"), blue: () => import("./deep/blue.ts"), calf: () => import("./deep/calf.ts"), ship: () => import("./deep/ship.ts"), submarine: () => import("./deep/submarine.ts"),
  serpent: () => import("./deep/serpent.ts"), squid: () => import("./deep/squid.ts"), kraken: () => import("./deep/kraken.ts"),
  lantern: () => import("./deep/lantern.ts"), angler: () => import("./deep/angler.ts"), ribbon: () => import("./deep/ribbon.ts"), tuna: () => import("./deep/tuna.ts"), queen: () => import("./deep/queen.ts"), orca: () => import("./deep/orca.ts"),
  ancient: () => import("./deep/ancient.ts"), glowworm: () => import("./deep/glowworm.ts"), nautilus: () => import("./deep/nautilus.ts"), dragon: () => import("./deep/dragon.ts"), arm: () => import("./deep/arm.ts"), tip: () => import("./deep/tip.ts"),
  fan: () => import("./lands/fan.ts"), branch: () => import("./lands/branch.ts"), tubes: () => import("./lands/tubes.ts"), arch: () => import("./lands/arch.ts"), kelp: () => import("./lands/kelp.ts"),
  ice: () => import("./lands/ice.ts"), wreck: () => import("./lands/wreck.ts"), peak: () => import("./lands/peak.ts"), cliff: () => import("./lands/cliff.ts"),
  anemone: () => import("./lands/anemone.ts"), table: () => import("./lands/table.ts"), hollow: () => import("./lands/hollow.ts"), throne: () => import("./lands/throne.ts"),
  school: () => import("./lands/school.ts"), rowboat: () => import("./lands/rowboat.ts"), buoy: () => import("./lands/buoy.ts"), shellbed: () => import("./lands/shellbed.ts"), glowcap: () => import("./lands/glowcap.ts"), starfan: () => import("./lands/starfan.ts"), streetlamp: () => import("./lands/streetlamp.ts"), car: () => import("./lands/car.ts"), moonbed: () => import("./lands/moonbed.ts"),
  yacht: () => import("./lands/yacht.ts"), bus: () => import("./lands/bus.ts"), lotus: () => import("./lands/lotus.ts"), wall: () => import("./lands/wall.ts"), geode: () => import("./lands/geode.ts"), lighthouse: () => import("./lands/lighthouse.ts"), toybed: () => import("./lands/toybed.ts"), wheel: () => import("./lands/wheel.ts"), columns: () => import("./lands/columns.ts"), templebed: () => import("./lands/templebed.ts"),
  littledoor: () => import("./lands/littledoor.ts"), warmnest: () => import("./lands/warmnest.ts"),
  ribs: () => import("./lands/ribs.ts"), floe: () => import("./lands/floe.ts"), snowdrift: () => import("./lands/snowdrift.ts"), floecracked: () => import("./lands/floecracked.ts"), snowbed: () => import("./lands/snowbed.ts"), sled: () => import("./lands/sled.ts"), skate: () => import("./lands/skate.ts"),
  cabin: () => import("./lands/cabin.ts"), hull: () => import("./lands/hull.ts"), sailbed: () => import("./lands/sailbed.ts"), barrel: () => import("./lands/barrel.ts"), anchor: () => import("./lands/anchor.ts"),
  nest: () => import("./lands/nest.ts"), trunk: () => import("./lands/trunk.ts"), vent: () => import("./lands/vent.ts"), basin: () => import("./lands/basin.ts"),
  teacup: () => import("./lands/teacup.ts"), lostkey: () => import("./lands/lostkey.ts"), pail: () => import("./lands/pail.ts"), straw: () => import("./lands/straw.ts"),
  snail: () => import("./lands/snail.ts"), clam: () => import("./lands/clam.ts"), lostring: () => import("./lands/lostring.ts"), flask: () => import("./lands/flask.ts"),
} satisfies Record<string, () => Promise<{ readonly kind: Kind }>>;
/** Their names, for whoever wants all of them. */
export const COMING = Object.keys(LATER) as (keyof typeof LATER)[];
export type LookId = keyof typeof KINDS | keyof typeof LATER;
/** Who stands in for whom, until that one is made. */
const STANDS: Readonly<Record<string, LookId>> = {
  coral: "candy",
  giantsquid: "squid", leviathan: "serpent",
};
const here = new Map<string, Kind>(Object.entries(KINDS));
/** Fetches those of `kinds` that are not here yet. Until then each of them looks like a gummy fish. Tells who has come: they still have to be prepared. */
export async function bring(kinds: readonly string[]): Promise<readonly LookId[]> {
  // Whoever carries a lantern before it brings that along, and the kraken its arms.
  const asked = [...new Set([...kinds, ...(kinds.includes("angler") ? ["lantern"] : []), ...(kinds.includes("kraken") ? ["arm", "tip"] : [])].map((id) => STANDS[id] ?? id))].filter((id): id is keyof typeof LATER => id in LATER && !here.has(id)), all = await Promise.all(asked.map((id) => LATER[id]()));
  const come = asked.filter((id, i) => !here.has(id) && here.set(id, all[i]!.kind));
  LOOKS.push(...come);
  return come;
}
/** One that somebody else has fetched, such as the finds. */
export const take = (id: string, kind: Kind): void => void (here.has(id) || here.set(id, kind));
export const isHere = (kind: string): boolean => here.has(kind);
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
/** A form as a shape 1 high, as the contract says. */
export function skinned({ position, normal, colour, place, loose, index, lips, eyes, body: [from, to] }: Form, tall: number, puffs = 0, fans = 0, rolls = false): Skin {
  // The last that was put in are its two eyes.
  const [one = index.length, other = one] = eyes.slice(-2);
  return {
    position: Float32Array.from(position, (v) => v / tall), normal: Float32Array.from(normal), paint: Uint8Array.from(colour), index: Uint32Array.from(index), turned: Uint32Array.of(...index.slice(0, from), ...backwards(index.slice(from, to)), ...index.slice(to, one), ...index.slice(other), ...index.slice(one, other)),
    puffs, fans, rolls, lips: lips && [lips[0] / tall, lips[1] / tall, lips[2] / tall],
    finish: Float32Array.from(place, (v, i) => (i % 4 === 0 && place[i + 1]! < 0.5) || (i % 4 === 2 && place[i - 1]! > 4.5) ? v / tall : v), loose: Float32Array.from(loose, (v, i) => (i % 2 === 0 && loose[i + 1] === 3 ? v / tall : v)),
  };
}
/** Somebody who has lost some of its arms. Its body is the same, so the solver knows nothing of that. */
export function armedOf(kind: LookId, arms: number): Skin {
  const { limbs, tall } = kindOf(kind), name = `${kind} with ${arms}`;
  let skin = made.get(name);
  if (!skin) made.set(name, (skin = skinned(limbs![1](arms), tall)));
  return skin;
}
/** The skin of a kind at rest, the same one each time. The solver binds its lattice to it. */
export function shapeOf(kind: string): Skin {
  const form = kind === "you" ? "0" : YOU.exec(kind)?.[1], id = lookOf(kind), name = form ? formOf(Number(form)).name : id;
  let skin = made.get(name);
  if (!skin) { const { form: make, tall } = form ? youAs(Number(form)) : { form: kindOf(id).make, tall: kindOf(id).tall }, { puffs, spreads = 0, rolls, fans = rolls ? -1 : -spreads } = kindOf(id); made.set(name, (skin = skinned(make(), tall, puffs, fans, !!rolls))); }
  return skin;
}
