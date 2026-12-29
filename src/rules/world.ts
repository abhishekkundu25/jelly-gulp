import type { Creature, Fit, GameEvent, Lives, Truth, You } from "../contract.ts";
import { FIT } from "./numbers.ts";

export type Open<T> = { -readonly [K in keyof T]: T[K] };
/** Some that swim together: they keep to places around a middle that wanders. */
export interface Shoal { x: number; y: number; heading: number; toHeading: number; speed: number; next: number }
export type Swimmer = Open<Creature> & {
  vx: number; vy: number; age: number; side: number; turning: number; heavy: number; tipping: number;
  /** A push that it has not taken up yet: a heavy one does that slowly. */
  pushX: number; pushY: number;
  /** Where it is going to rush, and whether that is set. */
  aims: number; isSet: boolean;
  shoal: Shoal | null; offX: number; offY: number;
  /** Seconds left of its mood, until it may hunt again, and how often it has rushed. */
  left: number; long: number; calm: number; rushes: number;
  readonly hunts: boolean; readonly flees: number;
  /** From its middle to the tip of its tail, in its widths. */
  readonly half: number;
  /** You draw it round to your mouth just now. */
  isDrawn: boolean;
  /** Seconds that it has been in the picture without a break. */
  shown: number;
  /** The first one of a life: it draws back for long and rushes slowly. */
  readonly isSlow: boolean;
};
export type Me = Swimmer & Open<You> & { /** As wide as you are going to be when you have swollen. */ full: number };
/** What the parts of the rules share. */
export interface World {
  readonly truth: Open<Truth>;
  you: Me;
  readonly creatures: Swimmer[];
  random: () => number;
  /** Seconds in which nobody begins to hunt you. */
  rest: number;
  /** How hard it is just now (level.ts): 0 at first, 1 is a lot, and it goes on past that. */
  much: number;
  told: GameEvent[];
  /** How the giant moves the water at a place, in units a second. */
  flow(x: number, y: number, out: [number, number]): void;
  make(more: Partial<Swimmer>): Swimmer;
}

/** What one that is `ratio` times as wide as you is to you. */
export function fitOf(ratio: number, was: Fit): Fit {
  const sticks = (fit: Fit, border: number): number => border * (1 + (was === fit ? FIT.sticks : -FIT.sticks));
  return ratio <= sticks("food", FIT.food) ? "food" : ratio <= sticks("even", FIT.even) ? "even" : ratio <= sticks("sock", FIT.sock) ? "sock" : "large";
}
export const between = (random: () => number, [low, high]: readonly [number, number] | readonly number[]): number => low! + random() * (high! - low!);
/** A kind of this sea that is so large. */
export function kindFor(lives: readonly Lives[], width: number, hunts: boolean, random: () => number, isLarge = false): Lives {
  const all = lives.filter((one) => !!one.hunts === hunts && (isLarge || !one.isLong)), fits = all.filter(({ sizes }) => sizes[0] <= width && width <= sizes[1]), from = fits.length ? fits : all;
  let at = random() * from.reduce((sum, { often }) => sum + often, 0);
  return from.find(({ often }) => (at -= often) < 0) ?? from[0]!;
}
