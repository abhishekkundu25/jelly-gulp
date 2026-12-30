import type { Sea } from "../contract.ts";

/** All that one turns to change how it plays. Speeds are for `quick`, lengths are in units if nothing else is said, times in seconds. */
/** Units along the shorter side of the picture, in the sea in which one is just now: `Scale.start` says it. Whoever moves the rules a step says first which sea that is (`within`). */
let units = 1 / 0.07;
export const within = ({ scale }: Pick<Sea, "scale">): void => void (units = 1 / scale.start);
export const short = (): number => units;
/**
 * How fast somebody so wide is, in units a second for each number of this file. On the screen that is always the same, however large a unit is: you swim half
 * a height of the picture a second (scripts/pace.mjs). The larger ones are only a little quicker, and never by as much as they are larger.
 */
export const quick = (width: number): number => (units / 14.8) * width ** 0.2;
export const FIT = {
  /** Up to these parts of your width: food, about as large, to be had from behind. */
  food: 0.8, even: 1.25, sock: 1.7,
  /** What somebody was stays that until it is so much past the border. */
  sticks: 0.02,
  /** And so much when you get narrower: what was gold stays gold until it is clearly too large. */
  keeps: 0.06,
} as const;
export const EAT = {
  /** The mouth is so far before your middle, and gets hold of whatever comes nearer to it than this and half of its own width. */
  mouth: 0.45, reach: 0.52,
  /** From so far off it draws in what is before it, and how quickly. */
  draws: 1.3, pull: 5.5,
  /** Whoever touches you is eaten: your body goes from the tail to the head and is so thick, and what comes so near to it, before you or anywhere, is drawn round to the mouth, so quickly. The head does not turn to it. */
  tail: -1.1, head: 0.5, thick: 0.4, before: 0.5, around: 0.33, sucks: 13,
  /** So much of a meal you become, by area, and how quickly you swell. */
  grows: 0.053, swells: 0.16, settles: 0.7,
  /** A sea is too small for more than so many times the width at which its giant fits: from there on you grow no more. */
  full: 1.07,
  /** Seconds to the belly, and there until it is molten. */
  in: 0.16, melts: 2.2,
  /** Meals so quickly one after the other are a row, for the notes. */
  row: 1.4,
  /** The fifth of a row is a feast: it counts so many times as much. */
  feast: 5, counts: 2,
  /** Only at a feast, a sock and a burst time runs slower for so many seconds, softly in and out, and never slower than this. The weight of a usual meal is in the body. */
  feastHolds: 0.32, greatHolds: 0.42, slowest: 0.5,
  /** So many of one colour make a rush, so long, with a mouth so much wider. */
  colour: 5, rush: 4, wider: 1.45,
} as const;
/** How far a body reaches from its middle to its tail, in its widths, if its kind does not say so. */
export const HALF = 1.05;
/** Half as high as a body is for whoever swims against it, in its widths. */
export const THICK = 0.44;
export const SOCK = {
  /** From so near to its tail, at most so far aside from the way it looks (radians). */
  near: 0.6, aside: 1.05,
  /** How long you are at it, how slowly the others swim meanwhile, how wide you are over it, and so much of it, by area, is yours in the end. */
  long: 0.8, others: 0.62, over: 0.96, /** So many times as much as in one gulp somebody gives whom you still have to fear. */ hunter: 3, /** A former hunter or great fish is a treat and not the whole diet: so much of what it gives whole in one gulp, since by growing one gets there sooner. */ former: 0.9, slow: 1.4,
} as const;
export const HUNT = {
  /** It comes nearer until it is so far off, draws back for a while, which gets shorter (`hard`), and rushes. */
  near: 5.6, comes: 4.3, winds: [1.15, 0.76], back: 1.3, rush: 9.4, long: 0.85, bends: [1.3, 1.75], usual: 1.58,
  /** The hunter of a place dares only as long as it is, blown up, so many times as wide as you. */
  over: 1.09,
  /** From so much of its own width on it blows itself up when you come so near. */
  shy: 0.92, bristles: 4.5,
  /** While it draws back it looks for you as softly as this, in seconds, and after so much of that time it sets its way. */
  looks: 0.4, sets: 0.6,
  /** It rushes to where you are going to be, for so much of the way that it takes. */
  leads: 0.65,
  /** Then it is out of breath, and leaves you alone for a while. After so many rushes it goes. The pause is so much shorter when it is hard. */
  /** It draws back only when it has been in the picture for so long, and can only catch you when it has been there for a while without a break (`stays`). Beyond the edge it gives up. */
  shown: 0.4, stays: 1, slow: { winds: 2, rush: 7, shown: 2.2 },
  /** Whoever swims towards it is met sooner: so many seconds of how fast they come together. */
  meets: 0.75,
  tired: 1.5, calm: [7.5, 13], sooner: 0.45, rushes: 3,
  /** Its mouth is so much of its width behind the tip of its nose, and catches your middle in so much of its width and of yours. No less: where two bodies touch (0.34 and 0.42 from there) they push each other away, and it would never get hold of you. */
  mouth: 0.45, catches: 0.36, wider: 0.42,
} as const;
export const BELLY = {
  long: 3.5,
  /**
   * So many presses, fewer in each later sea and for whoever is larger, and fewer with each time that one has not got out, but never less than `least`: whoever
   * presses four or five times a second and does not give up gets out. The very first time in a life it takes only a few, however long that lasts.
   */
  presses: 8, later: 0.4, larger: 1.5, eases: 2, least: 4, first: 4,
  /** Two presses count when there is so much between them. */
  apart: 0.075,
  /** By area so much of it is yours after bursting out, but never more than so many times your width. */
  gives: 0.05, mostly: 1.10,
  /** Its juice hangs there for so many seconds, so many times as wide as it was, and gives so much more to whoever swims in it, within so many seconds. */
  juice: { long: 7, wide: 1.25, gives: 0.07, takes: 2.2 },
  /** Spat out you are so much of what you were, never less than the place has as its least. */
  spat: 0.90, /** What you lose hangs around you in so many pearls, for so many seconds. */ pearls: 12, stays: 9,
  /** You shoot out so fast and cannot be caught for a while. */
  shoots: 13, safe: 1.8,
  /** Nobody hunts you for so long after you got out by yourself, and after you were spat out. */
  rest: [9, 16],
} as const;
export const GIANT = {
  /** Seconds until the first shadow of a sea, and from then on between two visits. */
  first: 9, between: [22, 32],
  shadow: 3, current: 2.4, passes: 5.6,
  /** It crosses the picture in so many seconds. */
  crosses: 9,
  /** Free water between you and it, in your widths. */
  beside: 1.6,
  /** As soon as it fits it rests: so far beyond the edge of the picture, over the ground (in its widths), and never farther from you than `most`. It glides there so fast, and nobody hunts you as near as `calm`. */
  off: 1.7, over: 0.62, /** So many of your widths over the ground is the tail of one that stands. */ below: 1.8, /** So far from the edge of a roof. */ free: 4, /** So much room there is behind its tail, in your widths. */ room: 1.7, most: 75, settles: 4.5, calm: 11, /** It never stands on its head on its way there: its nose is at most so far down, as an angle. */ tips: 0.4,
  stretch: 2.4,
  /** One that is beaten can be had as soon as it is so near to its bed, in its widths. */
  sunk: 1.1,
} as const;
/** What your size and the sea make of the level: 0 at first, 0.5 at the end of the first sea, and so much more in each. */
export const hard = (depth: number, width: number, giant: number): number => 0.2 * depth + (0.5 * Math.log(Math.max(1, width))) / Math.log(giant / FIT.sock);
/** What the hand makes of it: a little more for whatever goes well, and by itself in each second, less when it does not. */
export const LEVEL = {
  least: -0.32, most: 0.3, creeps: 0.0005, takes: 2.5, dodged: 0.015, sock: 0.015, burst: -0.04, spat: -0.18,
  /** Never less than so much of the most in this run, nor than so much for each sea, and never more than the last. */
  keeps: 0.55, floor: 0.16, end: 2.4,
} as const;
/** Whoever is about as large as you is a toy: so fast it flies off, for so many seconds, and whoever it hits is dazed for so long. When somebody large lies roughly in its way (radians), at most so far off, it flies there. */
export const BUMP = { flies: 5.5, more: 0.75, long: 1.1, daze: 2.4, keeps: 0.85, helps: 1, far: 7 } as const;
/** From one place of a sea to the next: you swell once by so much, the water rises so fast, what was in the picture stays and so much more beside it, and for a while nobody hunts you. */
export const PLACES = { grows: 1.06, swells: 0.9, bulge: 0.13, rises: 2.5, /** So far beyond the edge of the picture an old place is still there: the widest thing that stands reaches ten to each side. */ beyond: 12, rests: 7, /** At least so much of a picture is water, and so much more. */ sees: 0.84, over: 3.6, /** Whom you have just outgrown makes off for so long, and the first one of them flees only so quickly. */ startles: 1.6, treat: 0.3 } as const;
/** Who startles, and how. `past`: from so much farther off whoever you once feared keeps away from you. `looks`: so long somebody looks round at you. */
export const SCARE = { past: 2.6, looks: 0.42, keeps: 0.7 } as const;
/** Slower than this one is not seen in the shade, after about so many seconds, and from so much of it on. */
export const SHADE = { calm: 3.6, takes: 0.5, hides: 0.6 } as const;
/** Hunters go for others too: from so far off, but for nobody so near to you, and never when there are fewer than `many` of them. So often it gets one, and then it is full for a while. */
export const CHAIN = { sees: 11, off: 2.6, many: 3, lucky: 0.45, long: 7, comes: 3.2, dart: 7.4, darts: 2, again: [4, 8], full: 9, /** Whoever hunts you leaves the others alone when you are so near. */ you: 11 } as const;
/** How somebody goes along the ground in leaps. */
export const HOPS = { far: 1.5, high: 2.7, falls: 5.5, sinks: 1.9, rests: [0.7, 2.2] } as const;
/** So far it looks out, in its widths, so near you may come, and so long it stays in. */
export const PEEKS = { out: 1.9, near: 3.6, waits: 1.6 } as const;
/** Who comes. Counted on the screen and just beyond it. */
export const CROWD = {
  food: 5.5, most: 8.5, even: 2, large: 1, /** So many of the last great fish at a time in a later sea, one soon after the other. */ past: 3, /** And never more of the last great fish than so many. */ great: 3,
  /** Nobody hunts you who is more than so many times as wide as you, so the greatest come only when you have grown. */
  dares: 2.65,
  /** So long there may be nothing to eat in sight. */
  hungry: 1.2,
  /** Where a hunter is, whatever it eats comes so much rather when there is none. */
  lures: 4,
  /** And so many seconds after some came for it no others do. */
  baits: 9,
  /** Who hops comes only when the picture reaches down so far, and never more of all together than so many come only for hunger. */
  low: 0.6, full: 34,
  /** Seconds from the beginning of a run until the first of them, and between two that come. */
  from: { even: 7, large: 13, hunter: 18 }, /** Where a sea has places, its hunter goes its own ways from so soon on. */ meets: 9, gap: { food: 0.4, even: 3.2, large: 13, past: 8, hunter: 9.5 },
  /** From this level on two hunt at a time, and so much sooner they come then. */
  second: 0.2, sooner: 2.5,
} as const;
/** Whoever has found one of the finds cannot be swallowed for so many seconds, and gets a pearl back, or is so many times as wide when there is none to give back. For what is above the water the picture goes up at most so many units, and you stay in it. */
export const FINDS = { safe: 2.6, grows: 1.03, looks: 4.2 } as const;
