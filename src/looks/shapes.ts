import type { Shape } from "../contract.ts";
import { bean } from "./bean.ts";
import { bottle } from "./bottle.ts";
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
import { ring } from "./ring.ts";
import { shark } from "./shark.ts";
import { shrimp } from "./shrimp.ts";
import { star } from "./star.ts";
import { whale } from "./whale.ts";

/** How a kind is made, how high its body is there, and how far it turns its face to whoever looks, as an angle. */
export interface Kind {  /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean; readonly make: () => Form; readonly tall: number; readonly shows: number; /** Where in it the light in its middle is, and how large. */ readonly heart?: readonly [x: number, y: number, size: number]; }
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
  candy: { make: candy, tall: 1.6, shows: 0 },
} satisfies Record<string, Kind>;
export type LookId = keyof typeof KINDS;
/** Whoever has no looks of its own is a gummy fish. */
export const lookOf = (kind: string): LookId => (kind in KINDS ? (kind as LookId) : YOU.test(kind) ? "you" : "gummy");
export const LOOKS = Object.keys(KINDS) as readonly LookId[];
export const kindOf = (id: LookId): Kind => KINDS[id];

/** A skin at rest, 1 high, as the contract says, with what its places are made of. */
export interface Skin extends Required<Shape> {
  readonly finish: Float32Array;
  /** The same corners as `index`, but the body from its tail to its nose and the other eye last: nothing here has a depth, so its farther end has to come first. */
  readonly turned: Uint32Array;
}
const made = new Map<string, Skin>();
/** A form as a shape 1 high, as the contract says. */
export function skinned({ position, normal, colour, place, loose, index, lips, eyes, body: [from, to] }: Form, tall: number): Skin {
  // The last that was put in are its two eyes.
  const [one = index.length, other = one] = eyes.slice(-2);
  const count = position.length / 3, scaled = new Float32Array(position.length), finish = new Float32Array(place), told = new Float32Array(loose), turned = new Uint32Array(index);
  for (let i = 0; i < position.length; i++) scaled[i] = position[i]! / tall;
  for (let i = 0; i < count; i++) {
    const what = place[4 * i + 1]!;
    if (what < 0.5) finish[4 * i]! /= tall;
    if (what > 4.5) finish[4 * i + 2]! /= tall;
    if (loose[2 * i + 1] === 3) told[2 * i]! /= tall;
  }
  for (let i = from; i < to; i += 3) for (let k = 0; k < 3; k++) turned[from + to - 3 - i + k] = index[i + k]!;
  turned.set(index.slice(other), one), turned.set(index.slice(one, other), one + index.length - other);
  return {
    position: scaled, normal: new Float32Array(normal), paint: new Uint8Array(colour), index: new Uint32Array(index), turned, finish, loose: told,
    lips: lips && [lips[0] / tall, lips[1] / tall, lips[2] / tall],
  };
}
/** The skin of a kind at rest, the same one each time. The solver binds its lattice to it. */
export function shapeOf(kind: string): Skin {
  const form = kind === "you" ? "0" : YOU.exec(kind)?.[1], id = lookOf(kind), name = form ? formOf(Number(form)).name : id;
  let skin = made.get(name);
  if (!skin) { const { form: make, tall } = form ? youAs(Number(form)) : { form: KINDS[id].make, tall: KINDS[id].tall }; made.set(name, (skin = skinned(make(), tall))); }
  return skin;
}
