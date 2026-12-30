import type { Shape } from "../contract.ts";
import { bean } from "./bean.ts";
import type { Form } from "./form.ts";
import { formOf, made as madeYou } from "./forms.ts";
import { candy } from "./plants.ts";
import { puffer } from "./puffer.ts";
import { shrimp } from "./shrimp.ts";

/** How a kind is made, how high its body is there, and how far it turns its face to whoever looks, as an angle. */
export interface Kind { /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean; /** Its arms: where they begin, how far they open and close as it swims, and how far each of them waves by itself. */ readonly arms?: readonly [from: number, opens: number, waves: number]; /** How much of its own colour it keeps although it is larger than you, 0 to 1, and the light in its middle then: the great fish are the most beautiful, and only their rim is cold. */ readonly keeps?: number; readonly light?: readonly [number, number, number]; /** As a hunter it is dark: how much of red, green and blue its jelly swallows then. Usually that leaves the violet of blackberries. */ readonly night?: readonly [number, number, number]; /** It blows itself up as it winds up, to a ball so many times as high. */ readonly puffs?: number; /** An arm: from where on in its form its tip rolls up as it winds up, and how far round. */ readonly rolls?: readonly [from: number, round: number]; /** The same with only so many arms, and how many those are in all. */ readonly limbs?: readonly [all: number, make: (arms: number) => Form]; /** It opens its arms as it winds up, so many times as wide and once more. */ readonly spreads?: number; /** Where before it a lantern seems to swim, x and y in its form, and how wide that is there: what others take for food. */ readonly lure?: readonly [x: number, y: number, width: number]; /** Its fins lie folded, so much of them as a part, and it opens them as it winds up. */ readonly fans?: number; /** It keeps its colour only until it opens its fins: before that it looks like something else. */ readonly hides?: boolean; /** It stands in the water, its nose so far up, as an angle. */ readonly stands?: number; readonly make: () => Form; readonly tall: number; readonly shows: number; /** Where in it the light in its middle is, and how large. */ readonly heart?: readonly [x: number, y: number, size: number]; }
/** You are another one after each great fish. What the solver has to know is the grown up one of each form: a young one is a part of that. */
const youAs = (n: number) => { const one = { look: formOf(n), there: 1, grown: 1 }; return { form: (): Form => madeYou([one], one), tall: 1.08 * one.look.high }; }, YOU = /^you (\d+)$/;
/** The kind that you are as the so many-th form. */
export const youOf = (n: number): string => `you ${n}`;
const KINDS = {
  bean: { make: bean, tall: 1.0, shows: 0.42 }, shrimp: { make: shrimp, tall: 1.05, shows: 0.30 },
  puffer: { make: puffer, tall: 1.25, shows: 0.40, puffs: 1.42, heart: [0.20, 0, 0.26] }, you: { make: youAs(0).form, tall: youAs(0).tall, shows: 0.46, heart: [0.26, -0.06, 0.21] }, candy: { make: candy, tall: 1.6, shows: 0 },
} satisfies Record<string, Kind>;
/** Where those are who come later. The table itself comes after the start too. */
const later = () => import("./kinds.ts");
export type LookId = keyof typeof KINDS | keyof typeof import("./kinds.ts").KINDS;
/** The names of all who come later, for whoever wants them. */
export const coming = async (): Promise<readonly LookId[]> => Object.keys((await later()).KINDS) as LookId[];
/** Who stands in for whom, until that one is made. */
const STANDS: Readonly<Record<string, LookId>> = {
  coral: "candy",
  giantsquid: "squid",
};
const here = new Map<string, Kind>(Object.entries(KINDS));
/** Fetches those of `kinds` that are not here yet. Until then each of them looks like a bean. Tells who has come: they still have to be prepared. */
export async function bring(kinds: readonly string[]): Promise<readonly LookId[]> {
  // Whoever carries a lantern before it brings that along, and the kraken its arms.
  const wanted = [...new Set([...kinds, ...(kinds.includes("angler") ? ["lantern"] : []), ...(kinds.includes("kraken") ? ["arm", "tip"] : [])].map((id) => STANDS[id] ?? id))].filter((id) => !here.has(id));
  if (!wanted.length) return [];
  const { KINDS: all } = await later(), asked = wanted.filter((id): id is keyof typeof all => id in all), fetched = await Promise.all(asked.map((id) => all[id]()));
  const come = asked.filter((id, i) => !here.has(id) && here.set(id, fetched[i]!.kind));
  LOOKS.push(...come);
  return come;
}
/** One that somebody else has fetched, such as the finds. */
export const take = (id: string, kind: Kind): void => void (here.has(id) || here.set(id, kind));
export const isMade = (kind: string): boolean => made.has(STANDS[kind] ?? kind);
/** Whoever has no looks of its own is a bean. */
export const lookOf = (kind: string): LookId => { const id = STANDS[kind] ?? kind; return here.has(id) ? (id as LookId) : YOU.test(kind) ? "you" : "bean"; };
/** All that are here. */
export const LOOKS = Object.keys(KINDS) as LookId[];
export const kindOf = (id: LookId): Kind => here.get(id)!;

/** A skin at rest, 1 high, as the contract says, with what its places are made of. */
export interface Skin extends Required<Shape> {
  readonly finish: Float32Array;
  /** The same corners as `index`, but the body from its tail to its nose and the other eye last: nothing here has a depth, so its farther end has to come first. */
  readonly turned: Uint32Array;
}
/** The corners in the order for somebody who looks the other way: see `Skin.turned`. Such a list is never spread into the arguments of a call: a phone has room for some 100,000 of them, where a computer has room for 700,000, and what is too long there throws. */
function turns(index: readonly number[], from: number, to: number, one: number, other: number): Uint32Array {
  // In some the body was put in after the eyes, and then a part of it stands there twice.
  const turned = new Uint32Array(to + Math.max(0, one - to) + index.length - one);
  let at = 0;
  const takes = (begin: number, end: number): void => { for (let i = begin; i < end; i++) turned[at++] = index[i]!; };
  takes(0, from);
  // Three corners at a time, the last three first.
  for (let i = to - 3; i >= from; i -= 3) takes(i, i + 3);
  takes(to, one), takes(other, index.length), takes(one, other);
  return turned;
}
const made = new Map<string, Skin>();
/** A form as a shape 1 high, as the contract says, a little at a time. */
export function* skinning(form: Form, tall: number, puffs = 0, fans = 0, rolls = false): Generator<void, Skin> {
  while (!form.goes()) yield;
  const { position, normal, colour, place, loose, index, lips, eyes, body: [from, to] } = form;
  // The last that was put in are its two eyes.
  const [one = index.length, other = one] = eyes.slice(-2);
  const scaled = Float32Array.from(position, (v) => v / tall);
  yield;
  const turned = turns(index, from, to, one, other);
  yield;
  const finish = Float32Array.from(place, (v, i) => (i % 4 === 0 && place[i + 1]! < 0.5) || (i % 4 === 2 && place[i - 1]! > 4.5) ? v / tall : v);
  yield;
  return { position: scaled, normal: Float32Array.from(normal), paint: Uint8Array.from(colour), index: Uint32Array.from(index), turned, puffs, fans, rolls, lips: lips && [lips[0] / tall, lips[1] / tall, lips[2] / tall], finish, loose: Float32Array.from(loose, (v, i) => (i % 2 === 0 && loose[i + 1] === 3 ? v / tall : v)) };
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
    const form = kind === "you" ? "0" : YOU.exec(kind)?.[1], id = lookOf(kind), { form: make, tall } = form ? youAs(Number(form)) : { form: kindOf(id).make, tall: kindOf(id).tall }, { puffs, spreads = 0, rolls, fans = rolls ? -1 : -spreads } = kindOf(id);
    making.set(name, (goes = skinning(make(), tall, puffs, fans, !!rolls)));
  }
  try {
    const { done, value } = goes.next();
    if (done) made.set(name, value), making.delete(name);
    return !!done;
  } catch (error) {
    // Better a bean that swims than a picture that stands still.
    making.delete(name);
    if (name === "bean" || !made.has("bean")) throw error;
    made.set(name, made.get("bean")!), console.error(`No shape for ${name}`, error);
    return true;
  }
}
/** Somebody who has lost some of its arms. Its body is the same, so the solver knows nothing of that. Made a little further for so many milliseconds: true when it is there. */
export function arms(kind: LookId, left: number, much: number): boolean {
  const name = `${kind} with ${left}`, { limbs, tall } = kindOf(kind), start = performance.now();
  if (made.has(name)) return true;
  if (!making.has(name)) making.set(name, skinning(limbs![1](left), tall));
  do { const { done, value } = making.get(name)!.next(); if (done) return made.set(name, value), making.delete(name), true; } while (performance.now() - start < much);
  return false;
}
export const armedOf = (kind: LookId, left: number): Skin => { arms(kind, left, Infinity); return made.get(`${kind} with ${left}`)!; };
/** The skin of a kind at rest, the same one each time. The solver binds its lattice to it. */
export function shapeOf(kind: string): Skin {
  while (!makes(kind));
  return made.get(nameOf(kind))!;
}
