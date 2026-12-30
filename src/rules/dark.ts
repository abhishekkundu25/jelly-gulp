import type { Creature, Dark, Glow, KindId, Truth } from "../contract.ts";
import { clamp, ease, mix, noseX, noseY, smooth } from "../core.ts";
import { quick } from "./numbers.ts";
import { face } from "./swim.ts";
import type { Swimmer, World } from "./world.ts";

/** Lengths in widths of whoever it is about, seconds. */
export const DARK = {
  /** How far your own light goes, how much more with each form, and so many times as far from the moon on. */
  yours: 3.5, grows: 0.05, moon: 7, moonly: 1.4, /** Until then it is silver, as Moon herself is: a warm one turns grey in blue water. */ king: 10,
  /** Eyes of those who hunt: always a glint, and a lamp as soon as they want something. */
  eyes: { reach: 0.75, much: 0.40, hunts: 1.9, burns: 1.15 },
  lure: {
    /** Where it hangs, beside its middle and along its nose. The same as `lure` in src/looks/deep/angler.ts. */
    ahead: 0.84, above: 0.74,
    /** It lights up when you are so near, no more often than that, and so much brighter. */
    near: 5.5, again: 7, brighter: 0.55,
    /** So near to it is bitten, in your widths and in its own. */
    bites: 0.62, wide: 0.18,
    /** It shows itself for so long, and only then it goes for you. */
    shows: 0.55,
    /** Meanwhile it draws back so many times as fast as others do: whoever has bitten is close to its mouth, and is to have the room to get away. */
    back: 3,
    /** In the rush after a bite it turns only so much as fast as others do, and a dash does not make it last longer: whoever takes fright and is off at once gets away. */
    bends: 0.9,
    /** How fast it drifts among those whose light it copies, and how far it looks for them. */
    drifts: 0.75, looks: 15,
    /** It waits no higher than this part of the water: over it there has to be room to get away. */
    high: 0.5,
    /** After so many rushes it puts out its light and leaves, so many times as fast as it drifts, until it is so far from you. */
    tries: 2, leaves: 4, off: 12,
  },
} as const;

/** Who has a light of its own: how far it goes, how strong it is, and its colour. */
const BURNS: Readonly<Record<KindId, readonly [reach: number, much: number, light: Glow["light"]]>> = {
  lantern: [2.7, 0.85, [1.0, 0.80, 0.42]], glowworm: [2.6, 0.85, [0.55, 1.0, 0.72]], ribbon: [1.7, 0.75, [0.62, 0.72, 1.0]], sunfish: [1.7, 0.95, [1.0, 0.90, 0.70]],
  dragon: [1.6, 0.75, [0.55, 0.90, 1.0]], squid: [1.3, 0.5, [0.80, 0.55, 1.0]], giantsquid: [1.4, 0.7, [0.90, 0.55, 1.0]], submarine: [1.8, 0.8, [1.0, 0.86, 0.55]],
};
const YOURS: Glow["light"] = [1.0, 0.94, 0.84], SILVER: Glow["light"] = [0.62, 0.86, 1.0], LURE: Glow["light"] = [1.0, 0.80, 0.42], EYES: Glow["light"] = [0.78, 0.74, 1.0];

/** Where the lure of somebody hangs just now. */
export function lureAt(one: Pick<Creature, "x" | "y" | "width" | "roll" | "pitch">): readonly [x: number, y: number] {
  const { ahead, above } = DARK.lure, { x, y, width } = one;
  return [x + width * (ahead * noseX(one) - above * one.roll * Math.sin(one.pitch)), y + width * (ahead * noseY(one) + above * Math.cos(one.pitch))];
}

/** How much the eyes of somebody want something as one sees it: that is there at once, for it warns you, and goes softly. */
const wanted = new WeakMap<Creature, number>();
/** All that glows in a dark sea, out of what is there just now. Undefined where it is light. `way`: how far it has become as dark or as light as it is in the next sea, 0 to 1. */
export function darkOf({ sea, next, form, you, creatures, inside }: Pick<Truth, "sea" | "next" | "form" | "you" | "creatures" | "inside">, way = 0, dt = 0): Dark | undefined {
  const much = mix(sea.dark ?? 0, next?.dark ?? 0, way);
  if (much <= 0) return undefined;
  const { yours, grows, moon, moonly, king, eyes } = DARK, glows: Glow[] = [{ of: "you", x: you.x, y: you.y, reach: yours * (1 + grows * form) * (form >= moon ? moonly : 1) * you.width, much: inside ? 0.7 : 1, light: form >= moon && form < king ? SILVER : YOURS }];
  for (const one of creatures) {
    if (one.heldBy) continue;
    const { kind, x, y, width, mood, lit } = one, burns = BURNS[kind];
    if (burns) glows.push({ of: "light", x, y, reach: burns[0] * width * (kind === "lantern" || kind === "glowworm" ? 1 : 1.2), much: burns[1], light: burns[2] });
    if (lit !== undefined && lit > 0.02) { const [atX, atY] = lureAt(one); glows.push({ of: "lure", x: atX, y: atY, reach: BURNS["lantern"]![0] * 0.46 * width * (0.7 + 0.3 * lit), much: 0.85 * lit, light: LURE }); }
    // Eyes first: whoever is going to hunt is seen before it does. One that lures keeps them shut.
    const asks = mood === "winds" || mood === "rushes" ? 1 : mood === "hunts" ? 0.8 : 0, was = wanted.get(one) ?? asks, wants = Math.max(asks, dt ? was + (asks - was) * ease(dt, 0.2) : 0);
    wanted.set(one, wants);
    if (one.fit !== "food" && (wants > 0.02 || lit === undefined)) glows.push({ of: "eyes", x: x + 0.9 * width * noseX(one), y: y + 0.9 * width * noseY(one) + 0.1 * width, reach: (eyes.reach + (eyes.hunts - eyes.reach) * wants) * Math.min(width, 2.2 * you.width), much: eyes.much + (eyes.burns - eyes.much) * wants, light: EYES });
  }
  return { much, glows };
}
/** How light it is at a place, 0 dark to 1. The picture works it out in the same way (glow.frag.glsl). */
export function lightAt({ much, glows }: Dark, x: number, y: number): number {
  let sum = 0;
  for (const { x: atX, y: atY, reach, much: strong } of glows) { const far = ((x - atX) ** 2 + (y - atY) ** 2) / reach ** 2; if (far < 1) sum += strong * (1 - far) ** 2 * Math.exp(-1.6 * far); }
  return 1 - much * (1 - clamp(1.5 * sum));
}

/**
 * One that waits with a light on its rod. It hangs among real lanterns and is as slow as they are. They drift, and its own swings a little: that tells it apart for
 * whoever looks. Come near and it lights up. Bite, and it shows itself; you have half a second for the fright, and then it comes.
 */
export function lures(world: World, one: Swimmer, dt: number, wants: boolean): void {
  const isLeaving = one.rushes >= DARK.lure.tries, mayBite = wants && !isLeaving;
  const { you, creatures, told } = world, { near, again, brighter, bites, wide, shows, drifts, looks } = DARK.lure, own = quick(one.width), [atX, atY] = lureAt(one);
  one.mood = "swims", one.part = 0, one.lured -= dt, one.isBitten = false;
  const mouthX = you.x + 0.35 * you.width * noseX(you), mouthY = you.y + 0.35 * you.width * noseY(you), far = Math.hypot(mouthX - atX, mouthY - atY), tempts = mayBite ? smooth(near, 0.4 * near, far) : 0;
  one.lit = (one.lit ?? 0) + ((mayBite || (one.calm < 1.5 && !isLeaving) ? 1 + brighter * tempts * (0.7 + 0.3 * Math.sin(5 * one.age)) : 0) - (one.lit ?? 0)) * ease(dt, 0.35);
  if (tempts > 0.05 && one.lured < 0) one.lured = again, told.push({ kind: "light", of: one.kind, x: atX });
  // To where most of its kind of light is, and never quickly.
  let goX = 0, goY = 0, least: number = looks;
  for (const other of creatures) if (other.kind === "lantern" && !other.heldBy) { const off = Math.hypot(other.x - atX, other.y - atY); if (off < least) least = off, goX = other.x - atX, goY = other.y - atY; }
  if (isLeaving) { goX = Math.sign(one.x - you.x || 1) * 20, goY = 0; if (Math.abs(one.x - you.x) > DARK.lure.off) one.rushes = 0; }
  if (one.y > DARK.lure.high * world.truth.tall && goY > -2) goY = -4;
  const long = Math.hypot(goX, goY) || 1, much = (isLeaving ? DARK.lure.leaves : 1) * drifts * own * clamp((long - 1.1 * one.width) / one.width);
  const part = ease(dt, 0.9);
  one.vx += ((goX / long) * much - one.vx) * part, one.vy += ((goY / long) * much + 0.12 * own * Math.sin(0.8 * one.age) - one.vy) * part;
  // Its face is to where you are, as long as that is not too close to see it turn.
  const side = isLeaving ? Math.sign(one.x - you.x) || 1 : far > 2.5 * one.width ? Math.sign(you.x - one.x) || 1 : one.side;
  face(one, side > 0 ? 0 : Math.PI, dt);
  if (!mayBite || (one.lit ?? 0) < 0.7 || far > bites * you.width + wide * one.width) return;
  one.mood = "winds", one.left = one.long = shows, one.aims = one.heading, one.isSet = false, one.lit = 0, one.lured = again, one.isBitten = true;
  told.push({ kind: "seen", id: one.id }, { kind: "bait", id: one.id, x: atX, y: atY });
}
