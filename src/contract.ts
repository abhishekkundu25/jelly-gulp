/**
 * How the parts of the game talk to each other.
 *
 * Units: one is as wide as you are when a sea begins. `Truth.unit` says how many metres that is, so 3 mm and 3 km are the
 * same to all other numbers. The sea is seen from the side: x goes right, y up, z towards the eye. Its ground lies at y = 0
 * and it goes on for ever to both sides. Time is in seconds, angles are 0 to the right and grow to the left turn (up).
 *
 * Whoever draws takes away the place of the view first (`Truth.view`), in plain numbers of the script, and sends only what is
 * left. Nothing that goes to the chip grows with how far somebody has swum.
 */

import type { Shown } from "./looks/draw.ts";

/** Names of creatures: a file in src/looks for each. */
export type KindId = string;

/**
 * What one may do with it, as the light on it says.
 * food: up to 0.8 of your width, glows gold. even: bumps softly, dim. large: deep and cool. sock: larger, but its tail glows
 * gold, since it can be swallowed from behind.
 */
export type Fit = "food" | "even" | "large" | "sock";

/** winds: it has seen you and draws back before it rushes. sleepy: it does nothing for a while. flies: you have bumped it, and it goes off wobbling. */
export type Mood = "swims" | "flees" | "hunts" | "winds" | "rushes" | "sleepy" | "flies";

export interface Creature {
  readonly id: number;
  readonly kind: KindId;
  /** Its middle. */
  readonly x: number;
  readonly y: number;
  /** Which way it goes, for whoever steers by that. **Nothing that one sees goes by it**: as it turns round it sweeps over the top or below. */
  readonly heading: number;
  /**
   * How it lies, for all that one sees. `pitch`: how far its nose is up, as an angle. `roll`: how far it has turned round, 1 it looks to the right, -1 to the left,
   * 0 at whoever looks; its back is always up. Its nose lies at `noseX`, `noseY` (src/core.ts) from its middle, its tail the other way. Neither of them ever jumps.
   */
  readonly pitch: number;
  readonly roll: number;
  /** How high its body is. All of its shape goes by that. */
  readonly width: number;
  readonly speed: number;
  /** How its nose goes up or down just now, radians a second, to the left turn: the body bends that way. */
  readonly bend: number;
  /** Which of the juices of the sea it is full of. */
  readonly colour: number;
  readonly fit: Fit;
  readonly mood: Mood;
  /** How far that has gone, 0 to 1: how long it winds up, how far it flees. */
  readonly part: number;
  /** Who has it in its mouth or belly, 0 for nobody, and how far in: 0 at the lips, 1 in the belly, 2 molten. */
  readonly heldBy: number;
  readonly held: number;
  /** How far its mouth is open, 0 to 1. */
  readonly mouth: number;
  /** Where it can be bitten when that is not at its tail: its tip is golden then. An arm of the kraken. */
  readonly bitten?: "ahead";
  /** How many arms it still has, of a kraken in a fight. Only those are drawn, and with each that it has lost the ember in it is brighter. Without it: all. Of an arm by itself: 0 once its tip is bitten off. */
  readonly arms?: number;
  /** A number for its own small differences. */
  readonly seed: number;
  /** It is at home behind the stones just now. */
  readonly isBehind?: boolean;
  /** How far it has blown itself up, 0 to 1. Its `width` has that already. */
  readonly blown?: number;
  /** Of one that lures: how bright the light on its rod is, 1 as a real one, more when it tempts you, 0 when it is out. */
  readonly lit?: number;
  /** As wide as it is without that: its one true size. */
  readonly rests?: number;
  /** You have feared it once, and now it fears you. */
  readonly isPast?: boolean;
}

export interface You extends Creature {
  /** Where it swims, in units a second. */
  readonly vx: number;
  readonly vy: number;
  readonly pearls: number;
  /** How many of one colour in a row, and how many seconds are left of a rush. */
  readonly row: number;
  readonly rush: number;
  /** Whom you stretch over like a sock, 0 for nobody, and how far, 0 to 1. */
  /** Seconds in which nobody can swallow you: you have just come out of somebody. */
  readonly safe: number;
  readonly sockOf: number;
  readonly sock: number;
  /** How strongly a jet of your own juice drives you just now, 0 to 1, and how much breath is left for that, 0 to 1. 0 as well when you are too small to give anything. */
  readonly dash: number;
  readonly breath: number;
}

/** A pearl of jelly with a drop of your own juice in it, that hangs in the water behind a dash. You can have it back, small ones eat it, and hunters stop for a sip. `left` goes from 1 to 0. */
export interface Drop { readonly x: number; readonly y: number; readonly radius: number; readonly colour: number; readonly left: number; readonly seed: number; /** Somebody had you, and it comes out of there after you: so many seconds ago. */ readonly isLost?: boolean; readonly age?: number }

/** You are in somebody's belly, for a moment. There is nothing to do in there. */
export interface Inside {
  readonly by: number;
  /** Seconds until you are out. */
  readonly left: number;
}

/** What is seen of the sea: a place and how wide and high that is. It follows you softly. */
export interface View { readonly x: number; readonly y: number; readonly wide: number; readonly tall: number }

/** shadow: only its shade glides over the sea. current: the water moves. body: it is there and passes. rests: it fits into you, and lies at its bed until you come. */
export interface Giant { readonly id: number; readonly state: "far" | "shadow" | "current" | "body" | "rests"; /** Seconds in this state. */ readonly since: number; /** Where it swims to, 1 right or -1 left: the water goes there before one sees it. */ readonly side: number; /** Whose shadow that is. It may be somebody of a later place. */ readonly of: KindId; /** Where on the ground its bed is, once it has one. Tall weed stands around it. */ readonly bed?: number }

/** pulling: the giant is swallowed, and the picture goes back until the sea is a pool in the next one. */
export type Phase = "waiting" | "running" | "pulling" | "over" | "rests";

/** A place on the ground from which bubbles rise up to the surface, in seas that have such: a column lifts whoever swims in, a jet throws one out of the water. */
export interface Spring { readonly x: number; /** How wide it is. */ readonly wide: number; readonly isJet: boolean; /** How strong it blows just now, 0 to 1. A column always does, a jet for a moment. */ readonly blows: number; /** How far a jet has gathered strength for that, 0 to 1: one sees it before. */ readonly gathers: number }

/** What is true. Owned by src/rules, which knows nothing of jelly or pictures and runs in Node. */
export interface Truth {
  readonly phase: Phase;
  /** Seconds of this run, and in this phase. */
  readonly time: number;
  readonly since: number;
  readonly sea: Sea;
  /** The sea after this one, from the moment the giant is swallowed until one has arrived there. */
  readonly next: Sea | null;
  /** Seconds that you are large enough already for what comes next, and it has not been fetched yet. */
  readonly waits: number;
  /** Which sea of the run it is, from 0 on. */
  readonly depth: number;
  /** How far something that stands or hangs in the sea is cracked, by its number (`Solid.id`): above 0 one sees the cracks, at 1 it is gone. */
  readonly cracks?: ReadonlyMap<number, number>;
  /** How far you are out of sight, 0 to 1: under a roof, or slowly in the shade of a grove. Nobody begins to hunt you then. */
  readonly shade: number;
  /** Which form you have: 0 at first, and one more with each giant, up to `FORMS`. */
  readonly form: number;
  /** Which of the places of the sea is the one of your size. It only goes on. What stands and lives in the picture may still be of an earlier one: see `borders`. */
  readonly place: number;
  /** For each place that you have outgrown the stretch, from left to right, in which it still stands: what was in the picture then. All around it is the next one. */
  readonly borders: readonly (readonly [from: number, to: number])[];
  /** How high the water stands just now. It rises softly to what the place has. */
  readonly tall: number;
  /** Metres in one unit. */
  readonly unit: number;
  readonly you: You;
  /** All others that are near. The same record as long as it lives, but its place in the list changes. */
  readonly creatures: readonly Creature[];
  readonly inside: Inside | null;
  /** Those that are near, in a sea that has any. */
  readonly springs?: readonly Spring[];
  /** All that glows, in a sea that is dark. */
  readonly dark?: Dark;
  /** The currents that are near, in a sea that has any, how strongly one carries you just now, 0 to 1, and the songs that are on their way. */
  readonly currents?: readonly Current[];
  readonly carried?: number;
  readonly songs?: readonly Song[];
  readonly giant: Giant;
  readonly view: View;
  /** How large the sea that one comes from still is while it is pulling: 1 at first, about `1 / grows` at the end. The view has it already. */
  readonly pull: number;
  /** How fast time runs, 1 as usual: for a moment after a gulp it almost stands. The rules slow down by themselves, bodies and water go on. */
  readonly pace: number;
  /** What you have lost by dashing, the oldest first. */
  readonly trail: readonly Drop[];
  /** How large one really is just now, in metres: without a stretch or a swell. It falls only when one loses something. */
  readonly now: number;
  /** How large one has become in this run and in the best one, in metres. */
  readonly size: number;
  readonly best: number;
}

/** Something that glows: how far that goes, how strong it is, and its colour. `lure`: the light of somebody who only wants to be taken for food. */
export interface Glow { readonly of: "you" | "light" | "lure" | "eyes"; readonly x: number; readonly y: number; readonly reach: number; readonly much: number; readonly light: Colour }
/** How dark a sea is where nothing glows, 0 to 1, and all that does. */
export interface Dark { readonly much: number; readonly glows: readonly Glow[] }
/**
 * A band of water that runs. Its middle is told by `lineAt` (src/rules/currents.ts): it swings up and down as a sine, `high` to both sides of `y` over a length of 6.28 `long`, and goes to `ends` where
 * it stops. `way`: to the right 1 or to the left -1. `leads`: to where there is food, or to the great fish.
 */
export interface Current { readonly id: number; readonly from: number; readonly to: number; readonly y: number; readonly high: number; readonly long: number; readonly phase: number; readonly wide: number; readonly way: 1 | -1; readonly ends: number; readonly leads: "food" | "giant" | null }
/** A song that spreads as a ring from where the great fish is, and how many seconds ago it began. */
export interface Song { readonly x: number; readonly y: number; readonly since: number }

export const FORMS = 12;
/** So many times as long as usual one takes to become the so many-th form: the great ones, Veil, Moon and King, are moments of their own, and the Crown is the end of it all. */
export const lasts = (form: number): number => ([4, 7, 10, FORMS].includes(form) ? 1.55 : 1);

/** Told once, in the step in which it happens. */
export type GameEvent =
  /** You have outgrown a place and the kind `of` that you feared in it: `to` is the next one. */
  | { readonly kind: "cross"; readonly to: number; readonly of: KindId; readonly x: number; readonly y: number }
  /** The giant has reached your belly: on the way back you become the form `to`. Nobody can hurt you meanwhile. */
  | { readonly kind: "evolve"; readonly to: number }
  /** Somebody else than you has swallowed somebody. */
  | { readonly kind: "takes"; readonly by: number; readonly id: number; readonly x: number; readonly y: number }
  | { readonly kind: "start" }
  /** Something fits and is in. `row`: so many quickly one after the other, for a note higher each time. */
  | { readonly kind: "gulp"; readonly id: number; readonly of: KindId; readonly colour: number; readonly x: number; readonly y: number; readonly width: number; readonly row: number; /** How much of a mouthful it was, 0 to 1, and whether it was the fifth of a row. */ readonly weight: number; readonly isFeast: boolean }
  /**
   * The true beats of a gulp, which the bodies tell and not the rules (`Bodies.beats`): `snap`, the lips close behind the meal, about 0.15 s after `gulp`, and `pop`,
   * it bursts in the belly, about 0.25 s later. In a row both come quicker. `weight` is how large it was for you, 0 a bean, 1 as large as you.
   */
  | { readonly kind: "snap" | "pop"; readonly row: number; readonly weight: number; readonly colour: number; readonly isFeast: boolean ; /** With a snap: the lips stay open for another one that is there already. */ readonly isAmong?: boolean }
  /** After a whole shoal one more gulp, long and happy, with closed eyes: `row` tells how many there were before. */
  | { readonly kind: "content"; readonly row: number }
  /** You have become the so many-th form, told by the bodies too, when all of it is there. */
  | { readonly kind: "evolved"; readonly form: number }
  /** One that you have bumped has flown into somebody larger, who is dazed by that. */
  | { readonly kind: "knock"; readonly id: number; readonly on: number; readonly x: number; readonly y: number }
  /** Some of the juice that hangs in the water goes in, four times a second while you swim in it. */
  | { readonly kind: "sip"; readonly x: number; readonly y: number; readonly colour: number; /** One of those that you lost by being caught, and not by a dash. */ readonly lost?: boolean }
  /** Two that are about as large have touched. */
  | { readonly kind: "bump"; readonly id: number; readonly x: number; readonly y: number; readonly speed: number }
  | { readonly kind: "rush" }
  /** A jet of your own juice drives you, or stops. `empty`: you are too small for that, it only sputters. */
  | { readonly kind: "dash"; readonly state: "begins" | "ends" | "empty"; readonly x: number; readonly y: number }
  /** You shoot out of the water, or fall back in. `speed` is up or down, in units a second. */
  | { readonly kind: "leap" | "splash"; readonly x: number; readonly y: number; readonly speed: number; readonly width: number }
  /** You begin to stretch over somebody, have it in, or it got away. */
  | { readonly kind: "sock"; readonly id: number; readonly state: "begins" | "done" | "lost" }
  /** Somebody has seen you. */
  | { readonly kind: "seen"; readonly id: number }
  | { readonly kind: "swallowed"; readonly by: number }
  /** You are out again, or an arm has let go of you, and a pearl is gone: so many are left. */
  | { readonly kind: "spat"; readonly id: number; readonly pearls: number }
  | { readonly kind: "giant"; readonly state: Giant["state"] }
  /** Its tail glows from now on. */
  | { readonly kind: "ready" }
  /** The giant is swallowed: from now on the picture goes back. `sea` is the next one, which begins with `arrived`. */
  | { readonly kind: "pull"; readonly sea: Sea }
  | { readonly kind: "arrived" }
  /** One of the 24 finds (src/finds): it is there and can be seen, or it is found, as the so many-th. */
  | { readonly kind: "find"; readonly state: "comes" | "found"; readonly id: string; readonly name: string; readonly many: number; readonly x: number; readonly y: number }
  /** The ceiling of ice: you touch it and slide along, it breaks, or you leave it. */
  | { readonly kind: "ice"; readonly state: "slide" | "crack" | "off"; readonly x: number }
  /** A line of help has just come up. The page tells that, and the sound hears it in the next step. */
  | { readonly kind: "hint" }
  /** A band of light begins to run along somebody, or a lure lights up. */
  | { readonly kind: "light"; readonly of: KindId; readonly x: number }
  /** You have bitten the lure of `id`: it shows itself, and comes for you half a second later. */
  | { readonly kind: "bait"; readonly id: number; readonly x: number; readonly y: number }
  /** The great fish begins to sing, there. */
  | { readonly kind: "song"; readonly x: number; readonly y: number }
  /** A current has taken you, or has let go of you. */
  | { readonly kind: "ride"; readonly state: "begins" | "ends"; readonly x: number; readonly y: number }
  /** That was the last sea that is there: the run rests, and is kept. `isWon`: it was the last one of all. */
  /** The fight with the kraken: an arm comes in, rolls up its tip, reaches, has missed and lies there with a golden tip, is bitten off, or has you. `ends`: it lets go of its last ones. `left`: so many are still to be bitten off. */
  | { readonly kind: "arm"; readonly state: "comes" | "winds" | "reaches" | "misses" | "bitten" | "holds" | "ends"; readonly left: number; readonly x: number; readonly y: number }
  /** The great fish of the very last sea is swallowed: the run is won. */
  | { readonly kind: "won"; readonly size: number; readonly time: number }
  | { readonly kind: "rests"; readonly isWon: boolean; readonly size: number; readonly time: number }
  | { readonly kind: "over"; readonly size: number; readonly isBest: boolean };

/** Where the hand wants to go: a direction, and how much of it, 0 to 1, and a little more for a moment after a flick. Null: it rests. */
export interface Wish { readonly x: number; readonly y: number; /** It holds whatever makes you dash. */ readonly dash?: boolean }

/** What is left of a run when somebody goes away: enough to go on in the same sea, as large as one was. */
export interface Kept { readonly seed: number; readonly depth: number; readonly unit: number; readonly time: number; readonly size: number; readonly width: number; readonly y: number; readonly pearls: number; readonly colour: number; readonly row: number; readonly hand: number }

export interface Rules {
  readonly truth: Truth;
  /** Any time in seconds: it goes in whole steps of its own. The same seed and wishes give the same game. */
  step(dt: number, wish: Wish | null): readonly GameEvent[];
  /** A press of a finger, a button or a key. Only before and after a run it means something. */
  press(): void;
  /** The page has another shape. */
  shape(aspect: number): void;
  /** A new run at once, from the very beginning. After a loss a press goes on at the beginning of the same sea instead. */
  restart(seed: number): void;
  /** What one of the finds does to you: nobody begins to hunt you for so many seconds, a push, how high the picture is to reach for a moment (only if that takes little), or it is found and gives you its treat. */
  find(does: { readonly calm?: number; readonly push?: readonly [x: number, y: number]; readonly looks?: number; readonly isFound?: boolean }): void;
  /** The run as it is, or null when there is none. */
  keep(): Kept | null;
}

/** One sort of creature of a sea: how often it comes, how large, and in shoals of how many. Sizes are in widths of a sea. */
export interface Lives { readonly kind: KindId; readonly sizes: readonly [number, number]; readonly shoal: readonly [number, number]; readonly often: number; /** Whether it hunts. */ readonly hunts?: boolean; /** How quickly it gets away from you, 0 to 1. */ readonly flees?: number; /** How far its body reaches from its middle to the tip of its tail, in its widths, when that is not as usual. */ readonly half?: number; /** Half as high as its body is, in its widths, when it is slimmer than most. */ readonly thick?: number; /** It comes only as one that can be swallowed from behind. */ readonly isLong?: boolean; /** What it does all day. */ readonly habit?: Habit; /** Whom it goes for besides you. */ readonly eats?: readonly KindId[]; /** It blows itself up when it rushes: so many times as wide. */ readonly blows?: number; /** It hunted you in an earlier place or sea. */ readonly wasFeared?: boolean; /** It was the great fish of the last sea: never more than a few of them at a time. */ readonly wasGreat?: boolean; /** It comes from so many seas ago: from sea to sea more rarely (`FADES`), never cut off. */ readonly since?: number; /** It stands upright: its nose is always up as far as this angle, and it is swallowed from below. */ readonly stands?: number; /** What is otherwise about it when it is food in the next place. */ readonly later?: Partial<Lives> }
/**
 * drifts: hangs in a cloud and lets the water carry it. hops: along the ground, and into the weed when it startles. schools: close together, all one way, and
 * apart when somebody comes. peeks: looks out from between two stones and draws back. lurks: alone and slow. patrols: along its way and back again.
 * floats: at the surface, half out of the water. hangs: in the air over a spring, for whoever leaps. glides: a stroke, and then a long way without one. lures: waits in the dark with a light before it (src/rules/dark.ts). Without any it swims about.
 */
export type Habit = "swarms" | "lures" | "floats" | "hangs" | "drifts" | "hops" | "schools" | "peeks" | "lurks" | "patrols" | "glides";

/** A part of a sea for one size: you grow through them one after the other. Whatever comes in newly from beyond the edge of the picture belongs to the one of your size. */
export interface Place {
  readonly id: string;
  /** From this width on. The first one begins with 0. */
  readonly from: number;
  /** You never get narrower than this here, whatever takes some of you: its food is still food for you then. */
  readonly least: number;
  /** How high the water stands. */
  readonly tall: number;
  readonly lives: readonly Lives[];
  /** Whom you have to fear here until you go on, and then no more. */
  readonly fears?: KindId;
  /** Whose shadow passes far away. The giant itself comes only where that is its own. */
  readonly shadow: KindId;
  /** Seconds in which nobody hunts you after you were caught, and until when in a run that happens only once. */
  readonly rests: number;
  readonly once?: number;
  /** So many of its hunter are about at a time. Only one goes for you at once. */
  readonly hunters: number;
  /** So many times as long as usual a hunter waits between two rushes. */
  readonly calm: number;
  /** Seconds after the crossing until its hunter comes. Without it that is soon. */
  readonly meets?: number;
  /** How much a meal gives, 1 as usual. */
  readonly feeds: number;
  /** What stands on the ground: how many of its stretches have weed, 0 to 1, of up to so many blades, so many times as high as usual, how many of them stand in front, how many small and large stones, and how many pairs of large ones, with room for somebody behind. */
  readonly ground: { readonly weed: number; readonly blades: number; readonly high: number; readonly near: number; readonly stones: number; readonly rocks: number; readonly pairs: number; /** So many of all stones but the pairs are corals, 0 to 1. */ readonly corals: number; /** How many of its stretches of 20 units have a grove, 0 to 1: tall stems close together, in whose shade one is not seen. */ readonly groves?: number };
  /** Whatever looks otherwise here than in the sea as a whole. */
  readonly look?: Partial<SeaLook>;
}

/** A sea is a record with a seed. Whatever is only for the eye is `look`. The rules read of it only what is solid (src/seas/bars.ts) and where the bed of the great fish is, since that has to be just as one sees it. */
/**
 * The whole game has one true scale: everybody is as large in one sea as in the next. Within a sea the picture is as high from its beginning to its end.
 * So wide are you, as a part of the shorter side of the picture, when it begins, and when its giant fits. The giant makes you exactly `grows` times as wide
 * as you were when it began, and just so far the picture goes back then. The numbers stay those of the old sea until `arrived`. In that step all is
 * divided by `grows`, so you are 1 wide again and the picture stays as it was.
 */
export interface Scale { readonly start: number; readonly end: number; readonly grows: number; /** One gets truly larger only to this power of how much wider one gets. Without it as much. */ readonly slow?: number }
export interface Sea {
  readonly id: string;
  readonly name: string;
  readonly seed: number;
  /** In the order in which one grows through them, at least one. */
  readonly places: readonly Place[];
  /** Its great fish. `name` and `way` are how one says it: "Now swallow the carp. From behind." `half` as with `Lives`. */
  readonly scale: Scale;
  readonly giant: { readonly kind: KindId; readonly name: string; readonly way: string; readonly width: number; readonly half?: number; readonly stands?: number };
  /** One can leap out of its water. */
  readonly isOpen?: boolean;
  /** So far apart its springs stand on average, and how many of them are jets, 0 to 1. */
  /** Its great fish fights, in the last place of it (src/rules/kraken.ts). */
  readonly isFight?: boolean;
  readonly springs?: { readonly apart: number; readonly jets: number };
  /** How dark it is where nothing glows, 0 to 1. */
  readonly dark?: number;
  /** Whether bands of its water run, and its great fish sings. */
  readonly currents?: boolean;
  readonly look: SeaLook;
}
/** Colours are red, green and blue from 0 to 1, as they are seen. */
/** A sort of thing that stands around. One may stand in each stretch `each` units long, as often as `often` says (0 to 1), `high` units high. */
/** Light that a thing throws into the water and on whoever is near: where and how large, in its heights, how it lies, in which light and how much of that. */
export interface Shine { readonly x: number; readonly y: number; readonly wide: number; readonly high: number; readonly way?: number; readonly light: Colour; readonly much: number; /** How much of the water's own colour goes for it, 0 to 1. */ readonly takes?: number }
export interface Stand { readonly kind: KindId; readonly each: number; readonly often: number; readonly high: readonly [number, number]; readonly dyes: readonly Colour[]; /** Behind the near hills, only a shape in the water, 0 to 1: the more the farther, and the slower it goes by. */ readonly far?: number; /** How far the water sways it, as a part of its height. */ readonly sways?: number; /** From the surface down. */ readonly hangs?: boolean; /** How much of the water lies before it, 0 to 1. */ readonly haze?: number; /** Nothing else stands so near to it, in its heights. */ readonly clears?: number; /** The great fish of the sea lies down here as soon as it fits. */ readonly isEven?: boolean; /** So one after the other in even steps, as the rooms of a ship are. */ readonly isBed?: boolean; /** How much of its height lies in the ground, 0.03 as usual. */ readonly sinks?: number; /** What it throws around it, as long as it is near. */ readonly shines?: readonly Shine[]; /** A far one that goes its way, so many units a second to the right. */ readonly drifts?: number; /** So high above the ground it swims or stands. */ readonly lifts?: number }

export type Colour = readonly [number, number, number];
export interface SeaLook {
  /** The water high up, in the middle and near the ground, the ground, and the light from above. */
  readonly water: readonly [Colour, Colour, Colour];
  readonly ground: Colour;
  readonly light: Colour;
  /** What the puddings on the horizon are made of. */
  readonly hills: readonly [Colour, Colour, Colour, Colour];
  /** Above the water, for whoever leaps out of it: just over the horizon, in the middle and high up, and its clouds where the sun lies on them and where it does not. */
  readonly sky: readonly [Colour, Colour, Colour];
  readonly clouds: readonly [Colour, Colour];
  /** How much of a soda it is, 0 to 1: strings of bubbles, and a ground that fizzes. */
  readonly fizz: number;
  /** How far its hills are terraces with sugared rims, and not puddings, 0 to 1. */
  readonly terraces: number;
  /** How strong the light stands in the water in beams, 1 as usual. */
  readonly beams: number;
  /** How high the hills stand, 1 as usual, 0 none at all, and how much glows by itself in the water, 0 to 1. */
  readonly rise?: number;
  readonly sparks?: number;
  /** A storm above, 0 to 1: high waves, rain, and now and then lightning that one sees down below too. */
  readonly storm?: number;
  /** How much sugar snow sinks through the water, how strong northern lights move in it, and how far its ground is there, 1 as usual: at 0 it only gets deeper. */
  readonly snow?: number;
  readonly aurora?: number;
  readonly floor?: number;
  /** A rainbow above the waves, 0 to 1. */
  readonly rainbow?: number;
  /** What stands around, beside the weed and the stones of `Ground`. */
  readonly stands?: readonly Stand[];
  /** Two jellies that its weed is made of. */
  readonly weed: readonly [Colour, Colour];
  /** The juices that its creatures are full of (`Creature.colour`), as dyes: what is left of white light. */
  readonly juices: readonly Colour[];
}

// ---- Bodies and water: src/body and src/water

/**
 * A closed skin at rest: heading to the right, back up, its middle at 0, and 1 high. Made once for each kind by src/looks.
 * The body bends it, so the same points come back in the same order.
 */
export interface Shape {
  readonly position: Float32Array;
  readonly normal: Float32Array;
  /** Red, green, blue of the skin itself, which the juice is seen through, and what it is: see src/looks. */
  readonly paint: Uint8Array;
  readonly index: Uint32Array;
  /** Two numbers for each point: how far out it is on something that hangs loose, 0 to 1, and what that is: 0 the tail, 1 the back fin, 2 the fins at its sides. An eye is 3 and tells its radius: with its normals that gives its middle, and it stays round. */
  readonly loose?: Float32Array;
  /** The middle of a mouth that can open, and how thick its lips are then. Without it all of the nose rolls up to a ring. */
  readonly lips?: readonly [x: number, y: number, thick: number] | null;
  /** It can blow itself up to a ball so many times as high as it is. 0: it cannot. */
  readonly puffs?: number;
  /** Whether it has fins that it opens for that instead: then its skin makes that and not its width, as with a ball. */
  readonly fans?: number;
  /** It is an arm whose tip rolls up as it winds up. */
  readonly rolls?: boolean;
}

/**
 * One that the solver moves. It is not sent point by point: the solver writes some rows of numbers, and `bent()` in
 * src/body/bodied.glsl bends any `Shape` along with them, in every pass that needs it. `row` is what that wants to be told.
 */
export interface Solved { readonly id: number; readonly row: number; /** How far the picture is to follow that, 0 to 1. Whom the solver takes or leaves goes over softly from the way in which it bends by itself. */ readonly shows: number }

/** A meal that floats in a belly, small and slowly melting. It is there longer than the creature that it was. */
export interface Floating {
  readonly by: number;
  readonly kind: KindId;
  readonly colour: number;
  readonly x: number;
  readonly y: number;
  /** How high it is now, and how it has turned. */
  readonly width: number;
  readonly turn: number;
  /** Once it is in it is a plain sweet: without a face, and rounder and rounder until it is a ball, 1. */
  readonly round: number;
  /** As it is sucked in it is pulled: which way, and so many times as long as usual. 0 when it is not. */
  readonly pull: readonly [number, number];
  /** It is on its way to the lips, and has not touched them yet. */
  readonly isOut?: boolean;
  readonly seed: number;
}

/** You, hunters, whoever is being swallowed, the giant: at most eight at once are real soft bodies. All others bend by themselves in the shader. */
export interface Bodies {
  readonly solved: ReadonlyMap<number, Solved>;
  /** Red, green, blue and alpha of a texture, 32 points wide: `BODY_ROWS` rows for each of eight. Places in it are beside the middle of the view. */
  readonly rows: Float32Array;
  readonly floating: readonly Floating[];
  /** What sloshes in your clear belly, as a map over your straight body (src/body/juice.ts): red, green, blue, and how much is there. Air in it: how far behind the nose, how high, how large. Where up is there, and how fresh the last meal is. */
  readonly juice: { readonly map: Uint8Array; readonly bubbles: Float32Array; readonly up: readonly [number, number]; readonly fresh: number; /** Where its front is behind the nose, and whether it has drawn back from an open mouth. */ readonly front: readonly [number, number] };
  /** All that the solver does not move are jelly too: how much taller each is just now, as it trembles, below 0 flatter. */
  readonly trembles: ReadonlyMap<number, number>;
  /** What you are: which form, from 0 on, how far grown up in it, 0 to 1, and how far gone over into the next one after a great fish. `rises`: how far a light has run through you as you come into the next place. */
  readonly self: { readonly form: number; readonly grown: number; readonly part: number; readonly rises: number };
  /** What a gulp does beside the rules, in this step: `snap`, `pop` and `content`. */
  readonly beats: readonly GameEvent[];
  /** How near those are to going into your mouth who are just about to, 0 to 1. */
  readonly startled: ReadonlyMap<number, number>;
  /** What is drawn beside what the rules say (src/body/hunted.ts). */
  readonly aside: {
    /**
     * The lips through which you go into somebody just now, as they are drawn: the middle of their opening, which way is out on the page, half as wide as they are open, and how much they are seen from the side:
     * so much of that the near lip lies farther in than the middle. `much`: how far you are held to that. Nothing of you is deeper than `floor` beyond them yet, nor farther out than `ceil` any more. Once you
     * are folded to them (`isCut`) the near lip hides you, and at last all of you is in. `room` in there: its middle, and how far it goes aside and along.
     */
    readonly gate: { readonly x: number; readonly y: number; readonly outX: number; readonly outY: number; readonly wide: number; readonly tilt: number; readonly much: number; readonly floor: number; readonly ceil: number; readonly isCut: boolean; readonly isOpen: boolean; readonly room: readonly [x: number, y: number, aside: number, along: number] } | null;
    /** Who has you, from its bite until your last fin is out of its lips again: longer than `Truth.inside`. 0 for nobody. And how far you are drawn aside of where the rules have you meanwhile. */
    readonly by: number;
    readonly x: number;
    readonly y: number;
    /** What you lose comes out of there, after you: the lips of whoever has just let go of you, how far that way it flies at first, and seconds since then. */
    readonly spits: { readonly x: number; readonly y: number; readonly outX: number; readonly outY: number; readonly since: number } | null;
    /** An arm that has you: whose tip winds round you, and the numbers for that (`winds` in solved.vert.glsl): where it gets to you and which way it comes, how wide it lies round you, how far all of it is drawn on beside where the rules have it, which way it goes on along you, and round which side of you first. */
    readonly grip: { readonly id: number; readonly x: number; readonly y: number; readonly wayX: number; readonly wayY: number; readonly wide: number; readonly onX: number; readonly onY: number; readonly lies: number; readonly side: number } | null;
    /** Whoever misses you, and how far that one is drawn aside of you. */
    readonly past: number;
    readonly pastX: number;
    readonly pastY: number;
    /** You have just bitten somebody's lure: whose, how far its rod is bowed to your mouth or swings after, and how much of the light there still is on it. */
    readonly bite: { readonly id: number; readonly x: number; readonly y: number; readonly lit: number } | null;
  };
  /** Whom you have just swallowed whole, like a sock: each still has the body that it had, behind your skin, and is drawn inwards until it has melted. `age` in seconds. The creature is as it was last. */
  readonly taken: readonly { readonly one: Creature; readonly age: number }[];
  /** Measures the skin and the flesh of these kinds, a little in each call. True when all are done. */
  prepare(kinds: readonly KindId[]): boolean;
  step(dt: number, truth: Truth, events: readonly GameEvent[]): void;
}

/** One blade of weed: where it stands, how high and how wide it is, and how far its middle and its tip are aside of that. `near`: before the creatures. */
export interface Weed { readonly x: number; readonly y: number; readonly high: number; readonly wide: number; readonly middle: number; readonly tip: number; readonly near: boolean; readonly seed: number; /** Of which place of the sea it is. */ readonly place: number }

/** How the water moves, and all that floats in it or stands in it: clouds of juice, bubbles, sand, weed. Only for the eye, but for the current of the giant, which the rules make themselves. */
export interface Water {
  /** Fetches what nobody needs in the first seconds. */
  load(): Promise<void>;
  /** Rehearses a little of that, before one sees it. Tells whether that is done. */
  prepare(): boolean;
  /** Units a second at a place, written into `out`. */
  flow(x: number, y: number, out: [number, number]): void;
  /** What stands out of the surface or runs over it, six times four numbers: where in the sea, how wide, how high, and how far a ring has run from there. */
  readonly waves: Float32Array;
  /** All blades that one can see. */
  readonly weeds: readonly Weed[];
  /** Small ones that the current turns over and over: how far, as an angle to add to how far their nose points up. */
  readonly tumbles: ReadonlyMap<number, number>;
  step(dt: number, truth: Truth, events: readonly GameEvent[]): void;
}

// ---- Picture

/** Everything a layer needs for one picture. */
export interface Scene {
  readonly dt: number;
  readonly truth: Truth;
  readonly bodies: Bodies;
  readonly water: Water;
  readonly events: readonly GameEvent[];
  /** The finds among all that swims here, and what is drawn instead of all of it: their shelf. */
  readonly finds?: Partial<Shown> | undefined;
  readonly instead?: Shown;
}

/** Something that draws: water and light behind, creatures, juice before them. It has its own passes and buffers. */
export interface Layer {
  /** Draws one of what it ever draws, far beside the picture: the chip makes much only for the first one. */
  prepare?(): void;
  draw(scene: Scene): void;
}

/** Owned by src/picture. */
export interface Picture {
  /** Before the first picture: makes a little more of what will be needed, and tells how much of it is there, up to 1. Whatever is made only when it is seen comes late. */
  prepare(): number;
  /** Somebody has come who was not there at the beginning: the chip gets its shape before anyone sees it. */
  meets(kind: KindId): boolean;
  /** Fetches what only later levels draw. What it gives makes a little of that ready with each call, and is true when all is there. */
  more(): Promise<() => boolean>;
  /** Off while pictures come seldom on purpose, which says nothing about the device. */
  setPace(isOn: boolean): void;
  resize(width: number, height: number, ratio: number): void;
  draw(scene: Scene): void;
  /** A place of the page in the sea. */
  toSea(x: number, y: number, truth: Truth): readonly [number, number];
}
