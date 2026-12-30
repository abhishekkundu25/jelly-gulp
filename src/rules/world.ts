import type { Creature, Fit, GameEvent, Habit, KindId, Truth, You } from "../contract.ts";
import { FIT } from "./numbers.ts";

export type Open<T> = { -readonly [K in keyof T]: T[K] };
/** Some that swim together: they keep to places around a middle that wanders. */
export interface Shoal { x: number; y: number; heading: number; toHeading: number; speed: number; next: number; /** It has no way below and above that, and keeps apart for so many seconds after somebody has startled it. */ low: number; high: number; scare: number }
export type Swimmer = Open<Creature> & {
  vx: number; vy: number; age: number; side: number; turning: number; heavy: number; tipping: number;
  /** A push that it has not taken up yet: a heavy one does that slowly. */
  pushX: number; pushY: number;
  /** Where it is going to rush, and whether that is set. */
  aims: number; isSet: boolean;
  shoal: Shoal | null; offX: number; offY: number;
  /** Seconds left of its mood, until it may hunt again, and how often it has rushed. */
  left: number; long: number; calm: number; rushes: number;
  hunts: boolean; flees: number;
  readonly habit: Habit | undefined; eats: readonly KindId[];
  /** As wide as it is at rest, and how much more when it blows itself up. */
  rests: number; readonly blows: number;
  /** Whom it goes for, whether it is going to get that, and seconds until it wants the next one. */
  prey: number; isLucky: boolean; meal: number;
  /** You have outgrown it, and how long it still makes off from the shock. */
  isPast: boolean; shock: number;
  /** Seconds until its next leap or look, where it hides, whether it has looked round at you and for how long it still does. */
  hop: number; cover: number | null; hasLooked: boolean; looks: number;
  /** Its nose is up so far, always. */
  readonly stands: number;
  /** Half as high as its body is, in its widths, for whoever swims against it. */
  readonly thick: number;
  /** Of one that lures: how bright its light is, and seconds until that may light up again. */
  lit?: number; lured: number;
  /** You have bitten its lure, and this is the rush that follows. */
  isBitten?: boolean;
  /** Somebody else moves it: the fight. */
  isLed: boolean;
  isBehind: boolean; blown: number; readonly home: { readonly id: number; readonly x: number; readonly y: number; readonly side: number } | null;
  /** From its middle to the tip of its tail, in its widths. */
  half: number;
  /** You draw it round to your mouth just now. */
  isDrawn: boolean;
  /** Seconds that it has been in the picture without a break. */
  shown: number;
  /** The first one of a life: it draws back for long and rushes slowly. */
  readonly isSlow: boolean;
};
export type Me = Swimmer & Open<You> & { /** As wide as you are going to be when you have swollen. */ full: number; /** As wide as others take you for, see boost.ts. */ like: number; /** Seconds left of the one swell with which you go on to the next place. */ swell: number };
/** What the parts of the rules share. */
export interface World {
  readonly truth: Open<Truth>;
  you: Me;
  readonly creatures: Swimmer[];
  random: () => number;
  /** Seconds in which nobody begins to hunt you. */
  rest: number;
  /** You are below a roof, where no hunter gets. */
  isHidden: boolean;
  /** You are in the air. */
  isOut: boolean;
  /** You are drawn to an opening, since you hold against a wall: whoever is in between makes way. */
  isGuided: boolean;
  /** You have just been drawn to the tail of the great fish, since you held against it. */
  isDrawn: boolean;
  /** How hard it is just now (level.ts): 0 at first, 1 is a lot, and it goes on past that. */
  much: number;
  told: GameEvent[];
  /** How the giant moves the water at a place, in units a second. */
  flow(x: number, y: number, out: [number, number]): void;
  make(more: Partial<Swimmer>): Swimmer;
  /** Whether one of that kind may come already: its body is made ready while one plays. */
  knows(kind: KindId): boolean;
  /** Whether the next place or the next sea is ready for you. */
  leads(to: "place" | "sea"): boolean;
}

/** What one that is `ratio` times as wide as you is to you. */
export function fitOf(ratio: number, was: Fit): Fit {
  const sticks = (fit: Fit, border: number): number => border * (1 + (was === fit ? FIT.keeps : -FIT.sticks));
  return ratio <= sticks("food", FIT.food) ? "food" : ratio <= sticks("even", FIT.even) ? "even" : ratio <= sticks("sock", FIT.sock) ? "sock" : "large";
}
export const between = (random: () => number, [low, high]: readonly [number, number] | readonly number[]): number => low! + random() * (high! - low!);
