/** All that one turns to change how it plays. Lengths and speeds are in your widths, times in seconds. */
export const FIT = {
  /** Up to these parts of your width: food, about as large, to be had from behind. */
  food: 0.8, even: 1.25, sock: 1.7,
  /** What somebody was stays that until it is so much past the border. */
  sticks: 0.02,
} as const;
export const EAT = {
  /** The mouth is so far before your middle, and gets hold of whatever comes nearer to it than this and half of its own width. */
  mouth: 0.45, reach: 0.52, body: 0.42,
  /** From so far off it draws in what is before it, and how quickly. */
  draws: 1.5, pull: 5.5,
  /** So much of a meal you become, by area, and how quickly you swell. */
  grows: 0.10, swells: 0.16, settles: 0.7,
  /** A sea is too small for more than so many times the width at which its giant fits: from there on you grow no more. */
  full: 1.22,
  /** Seconds to the belly, and there until it is molten. */
  in: 0.16, melts: 2.2,
  /** Meals so quickly one after the other are a row, for the notes. */
  row: 0.9,
  /** So many of one colour make a rush, so long, with a mouth so much wider. */
  colour: 5, rush: 4, wider: 1.45,
} as const;
export const SOCK = {
  /** From so near to its tail, at most so far aside from the way it looks (radians). */
  near: 0.62, aside: 1.35,
  /** How long you are at it, how wide you are over it, and so much of its width is yours in the end. */
  long: 0.5, over: 0.96, gives: 0.86, slow: 1.4,
} as const;
export const HUNT = {
  /** It comes nearer until it is so far off, draws back for a while, which gets shorter (`hard`), and rushes. */
  near: 6.2, comes: 4.3, winds: [1.2, 0.72], back: 1.3, rush: 9.4, long: 0.85, bends: [1.3, 1.75],
  /** It rushes to where you are going to be, for so much of the way that it takes. */
  leads: 0.65,
  /** Then it is out of breath, and leaves you alone for a while. After so many rushes it goes. The pause is so much shorter when it is hard. */
  tired: 1.5, calm: [8, 14], sooner: 0.45, rushes: 3,
  /** Its mouth is so far before its middle and catches your middle in so much of its width and of yours. */
  mouth: 0.6, catches: 0.36, wider: 0.42,
} as const;
export const BELLY = {
  long: 3.5,
  /** Presses for one that is just larger, for each width more, and for each sea. */
  least: 9, more: 4.5, deeper: 1.7, most: 26,
  /** So many more when you were in a belly a short while ago, and how long that counts. */
  again: 2.5, forgets: 25,
  /** Two presses count when there is so much between them. */
  apart: 0.075,
  /** By area so much of it is yours after bursting out, but never more than so many times your width. */
  gives: 0.07, mostly: 1.12,
  /** Spat out you are so much of what you were, never less than `small`. */
  spat: 2 / 3, small: 0.62,
  /** You shoot out so fast and cannot be caught for a while. */
  shoots: 13, safe: 1.8,
  /** Nobody hunts you for so long after you got out by yourself, and after you were spat out. */
  rest: [4, 9],
} as const;
export const GIANT = {
  /** Seconds until the first shadow of a sea, from then on between two visits, and when it can be had. */
  first: 9, between: [22, 32], ready: [6, 9],
  shadow: 3, current: 2.4,
  /** It crosses the picture in so many seconds, slower when it can be had. */
  crosses: 9, slowly: 15,
  /** Free water between you and it, in your widths. */
  beside: 1.6,
  stretch: 2.4,
} as const;
/** How hard it is: 0 at first, 0.5 at the end of the first sea, and 1 from the third or fourth on. */
export const hard = (depth: number, width: number, giant: number): number => Math.min(1, 0.22 * depth + (0.5 * Math.log(Math.max(1, width))) / Math.log(giant / FIT.sock));
/** Who comes. Counted on the screen and just beyond it. */
export const CROWD = {
  food: 10, most: 17, even: 2, large: 1,
  /** Seconds from the beginning of a run until the first of them, and between two that come. */
  from: { even: 7, large: 13, hunter: 18 }, gap: { food: 0.55, even: 3.2, large: 13, hunter: 7 },
  /** From this size on two hunt at a time. */
  second: 1.6,
} as const;
