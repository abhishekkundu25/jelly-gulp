// The scenes for scripts/clips.mjs: how each begins, what a hand does in it, and what its event is. They run in the page. Nothing here is by chance: the same scene is the same each time.
import type { Creature, GameEvent, Rules, Truth, Wish } from "../src/contract.ts";
import { runsAt } from "../src/rules/currents.ts";
import { visitOf } from "../src/finds/keep.ts";
import { finder } from "../tests/finders.ts";
import { HANDS, plays } from "../tests/hands.ts";

export interface Stage { readonly rules: Rules; readonly truth: Truth; /** Seconds since it began, and what happened just now. */ readonly time: number; readonly events: readonly GameEvent[]; readonly finds: { readonly watch: { readonly now: never } } }
export interface Act {
  readonly name: string; /** What there is to see, for whoever has never played. */ readonly says: string;
  /** The page: which level, how large, which seed. */ readonly depth?: number; readonly width?: number; readonly seed: number; readonly page?: readonly [number, number];
  /** Seconds before the event and after it. */ readonly clip: readonly [number, number];
  /** Where twenty pictures in a row begin, in seconds after the event, and what they show. How much room there is around you in what is cut out, in parts of your size. */ readonly rows?: readonly (readonly [at: number, what: string])[]; readonly room?: number;
  /** The event was so many seconds before `is` tells it. */ readonly late?: number;
  /** Nobody begins to hunt you. */ readonly calm?: boolean;
  readonly hand: () => (stage: Stage) => Wish | null;
  readonly is: () => (stage: Stage) => boolean;
  /** The other one that it is about. It is measured too, and what is cut out has it in it when `isBoth`. */ readonly it?: (truth: Truth) => Creature | undefined; readonly isBoth?: boolean; /** The find that comes in this level. */ readonly find?: string;
}
const to = ({ you }: Truth, x: number, y: number, much = 1): Wish => { const dx = x - you.x, dy = y - you.y, far = Math.hypot(dx, dy) || 1e-6, k = much * Math.min(1, far / 1.2); return { x: (dx / far) * k, y: (dy / far) * k }; };
const plays_ = (name: string, seed: number) => () => { const hand = HANDS[name]!(seed); return ({ rules }: Stage): Wish | null => hand(rules, 1 / 60); };
/** A list of ways, each until a time: a hand that is told all of it before. */
const told = (...ways: readonly (readonly [until: number, wish: Wish | null])[]) => () => ({ time }: Stage): Wish | null => ways.find(([until]) => time < until)?.[1] ?? null;
const at = (time: number) => () => (stage: Stage): boolean => stage.time >= time;
const on = (test: (event: GameEvent, truth: Truth) => boolean) => () => ({ events, truth }: Stage): boolean => events.some((event) => test(event, truth));
const isGiant = (truth: Truth, id: number): boolean => truth.giant.id === id;
const hunter = ({ creatures }: Truth): Creature | undefined => creatures.find(({ mood }) => mood === "winds" || mood === "rushes");
const arm = ({ creatures }: Truth): Creature | undefined => creatures.find(({ kind }) => kind === "arm");
const giant = ({ creatures, giant: { id } }: Truth): Creature | undefined => creatures.find((one) => one.id === id);
/** Waits in the middle of the water until somebody has it, and swims off to the ground as soon as it is out. */
const deep = () => { let isOut = false; return ({ truth, events }: Stage): Wish | null => { const { you, tall } = truth, off = 0.45 * tall - you.y; isOut ||= events.some(({ kind }) => kind === "spat"); return isOut ? { x: -0.55, y: -0.8 } : hunter(truth) ? null : { x: 0.35, y: Math.max(-1, Math.min(1, 0.6 * off)) }; }; };
/** Whoever hunts you, has you, and has had you. */
const holder = () => { let id = 0; return (truth: Truth): Creature | undefined => { id = truth.inside?.by ?? hunter(truth)?.id ?? id; return truth.creatures.find((one) => one.id === id); }; };
const right = { x: 1, y: 0 }, left = { x: -1, y: 0 };

export const ACTS: readonly Act[] = [
  { name: "01-rest-and-slow", says: "You hang at rest, begin to swim slowly to the right, go up and down a little, and come to rest again. Event: you begin to swim.", width: 2, seed: 3, calm: true, clip: [3, 5], rows: [[-0.05, "it begins to swim"]],
    hand: told([1, right], [4, null], [6, { x: 0.35, y: 0.06 }], [7.5, { x: 0.4, y: -0.12 }]), is: at(4) },
  { name: "02-turns-and-flips", says: "Quick turns: right, left, right, up, down and to the left, and a flip in one spot. Event: the second turn.", width: 2, seed: 3, calm: true, clip: [2, 4], rows: [[-0.72, "from right to left"], [-0.05, "from left to right"], [1.9, "the last quick turns"]],
    hand: told([1.6, right], [2.2, left], [2.8, right], [3.3, { x: 0, y: 1 }], [3.8, { x: -0.7, y: -0.7 }], [4.1, right], [4.4, left], [4.7, right], [5.2, { x: 0.7, y: 0.7 }], [6, left]), is: at(2.2) },
  { name: "03-three-meals", says: "Three usual meals, one soon after the other. Event: the third one is swallowed.", width: 1.25, seed: 11, clip: [2.2, 2], rows: [[-0.13, "the third bite"]], hand: plays_("good", 11),
    is: () => { const gulps: number[] = []; let since = -1; return ({ time, events, truth }) => { if (truth.inside || truth.you.sockOf || hunter(truth)) gulps.length = 0; for (const event of events) if (event.kind === "gulp") gulps.push(time); const n = gulps.length; if (n >= 3 && gulps[n - 1]! - gulps[n - 3]! < 1.9 && gulps[n - 2]! - gulps[n - 3]! > 0.3 && gulps[n - 1]! - gulps[n - 2]! > 0.3 && since < 0) since = time; return since === time; }; } },
  { name: "04-like-a-sock", says: "Somebody larger than you, with a golden tail: you stretch over it from behind like a sock, and it is in. Event: it is in.", depth: 1, width: 1.2, seed: 5, clip: [2, 2.2], room: 0.1, it: ({ creatures, you }) => creatures.find(({ id }) => id === you.sockOf), rows: [[-0.85, "it begins to stretch"], [-0.23, "over the head, and in"]], hand: plays_("good", 5), is: on((event, truth) => event.kind === "sock" && event.state === "done" && !isGiant(truth, event.id)) },
  { name: "05-dash", says: "A dash: a jet of your own juice drives you, it stays behind as pearls, and you come back for them. Event: the dash begins.", width: 2.1, seed: 3, calm: true, clip: [1.5, 4], rows: [[-0.05, "the jet begins"], [1.15, "it ends"]],
    hand: () => ({ time, truth }) => (time < 2.5 ? { x: 0.8, y: 0 } : time < 3.7 ? { x: 1, y: 0.15, dash: true } : time < 4.1 ? { x: 0.6, y: 0 } : truth.trail.length ? to(truth, truth.trail.at(-1)!.x, truth.trail.at(-1)!.y) : left), is: on((event) => event.kind === "dash" && event.state === "begins") },
  { name: "06-hunter-misses", says: "A hunter draws back and winds up, rushes at you, and misses. Event: it rushes.", depth: 1, width: 1.05, seed: 24, clip: [2.4, 2.2], rows: [[-0.1, "it rushes"], [0.3, "past you"]], it: hunter, isBoth: true, hand: plays_("middle", 8),
    // Told a while after, when it is known that it has missed: `late`.
    late: 1.2, is: () => { let since = -9, id = 0, least = 9; const were = new Set<number>(); return ({ truth: { you, creatures, inside }, time }) => {
      for (const one of creatures) { if (one.mood === "rushes" && !were.has(one.id) && time - since > 1.3) (since = time), (id = one.id), (least = 9); one.mood === "rushes" ? were.add(one.id) : were.delete(one.id); }
      const it = creatures.find((one) => one.id === id); if (inside || you.sockOf || !it) id = 0; else least = Math.min(least, Math.hypot(it.x - you.x, it.y - you.y));
      return id > 0 && least < 2.1 && Math.abs(time - since - 1.2) < 1 / 120; }; } },
  { name: "07-caught-and-out", says: "A hunter swallows you. One sees you through its skin, it swallows hard, its cheeks fill, and it spits you out again, a pearl poorer. The hand steers down and to the left from the first moment outside. Event: you are out.", depth: 1, width: 1.1, seed: 7, clip: [2.2, 3], room: 0.7, rows: [[-1.12, "it swallows you"], [-0.32, "it swallows hard, and its cheeks fill"], [-0.02, "and out"], [0.31, "it is sour"]], it: holder(), isBoth: true,
    hand: deep, is: on(({ kind }) => kind === "spat") },
  ...([["08-carp-and-1-to-2", 0, 2.8, 7, "The first great fish, a carp: you stretch over it, swallow it, and become the second form"], ["09-evolution-2-to-3", 1, 1.83, 7, "The seahorse is swallowed from below, and you become the third form"], ["10-evolution-3-to-4", 2, 1.83, 7, "The turtle is swallowed, and you become the fourth form"], ["21-narwhal", 4, 1.83, 7, "The narwhal is swallowed, with its horn"], ["22-manta", 5, 1.83, 7, "The manta is swallowed"], ["23-serpent", 9, 1.83, 7, "The sea serpent is swallowed"], ["24-great-squid", 10, 1.83, 7, "The great squid is swallowed"], ["25-crocodile", 3, 1.83, 7, "The crocodile is swallowed"], ["26-lake-monster", 6, 1.83, 7, "The lake monster is swallowed, with its long neck"], ["27-sunfish", 7, 1.83, 7, "The sunfish is swallowed"], ["28-whale", 8, 1.83, 7, "The whale is swallowed"]] as const).map(([name, depth, width, seed, says]): Act => (
    { name, says: `${says}, while the picture goes back. Event: it is swallowed.`, depth, width, seed, clip: [3.2, 5], rows: [[-0.23, "over it, and in"], [0.1, "it swells"]], room: 0.1, it: giant, hand: plays_("good", seed), is: on(({ kind }) => kind === "pull") })),
  { name: "11-leap", says: "Up from below, out of the water, and back in with a splash. Event: you are out.", depth: 3, width: 1.5, seed: 7, calm: true, clip: [2, 3], rows: [[-0.1, "out of the water"]],
    hand: () => ({ time, truth: { you, tall } }) => (time < 1.4 ? { x: 0.7, y: -0.7 } : you.y > tall ? { x: 0.5, y: 0 } : time < 3.6 ? { x: 0.35, y: 1, dash: time > 1.8 } : { x: 0.8, y: -0.3 }), is: on(({ kind }) => kind === "leap") },
  { name: "12-bubble-column", says: "Into a column of bubbles, which lifts you. Event: you are in it.", depth: 3, width: 1.2, seed: 4, calm: true, clip: [2, 4], rows: [[-0.05, "into the bubbles"]],
    hand: () => { let since = 0; return ({ truth }) => { const { you, springs } = truth; if (truth.time < 1.4) return null; const all = (springs ?? []).filter(({ isJet }) => !isJet).sort((a, b) => Math.abs(a.x - you.x) - Math.abs(b.x - you.x)), one = all[0]; if (!one) return { x: 1, y: -0.1 }; if (Math.abs(one.x - you.x) < 0.4 * one.wide) since += 1 / 60; return since > 1.6 ? { x: 0.8, y: 0.1 } : since > 0 ? null : to(truth, one.x, Math.min(you.y, 5), 0.85); }; },
    is: () => ({ truth: { you, springs } }) => !!springs?.some(({ x, wide, isJet }) => !isJet && Math.abs(x - you.x) < 0.4 * wide) },
  { name: "13-lure-and-bite", says: "In the dark a light hangs before an angler. You bite it, it shows itself, and comes for you. Event: you bite the light.", depth: 7, width: 1.05, seed: 6, clip: [2.5, 3], rows: [[-0.13, "the bite"], [0.4, "it comes for you"]], it: ({ creatures }) => creatures.find(({ lit }) => lit !== undefined), isBoth: true,
    hand: () => { let isBitten = false; const usual = HANDS["middle"]!(6); return ({ rules, truth, events }) => { if (events.some(({ kind }) => kind === "bait")) isBitten = true; const lure = truth.dark?.glows.find((one) => one.of === "lure"), next = usual(rules, 1 / 60); return lure && !isBitten ? to(truth, lure.x, lure.y) : next; }; }, is: on(({ kind }) => kind === "bait") },
  { name: "14-shoal-flees", says: "Into a great shoal of flying fish: it parts before you, turns, and flees. Event: you get to it.", depth: 6, width: 1.3, seed: 5, calm: true, clip: [2.5, 3.5], rows: [[-0.05, "it parts"]],
    hand: () => ({ truth }) => { const { you, creatures } = truth, all = creatures.filter(({ kind, heldBy }) => kind === "flyer" && !heldBy); if (all.length < 16) return { x: 1, y: Math.sign(0.5 * truth.tall - you.y) * 0.15 }; return to(truth, all.reduce((a, one) => a + one.x, 0) / all.length, all.reduce((a, one) => a + one.y, 0) / all.length); },
    is: () => ({ truth: { you, creatures } }) => creatures.filter((one) => one.kind === "flyer" && one.mood === "flees" && Math.hypot(one.x - you.x, one.y - you.y) < 5).length > 9 },
  { name: "15-current-and-song", says: "A current takes you along, and the rings of the whale's song go through the water. Event: the first ring goes out.", depth: 8, width: 1.3, seed: 18, calm: true, clip: [3.5, 3.5], rows: [[-0.1, "the ring goes out"], [-2.45, "a turn in the current"]], room: 0.5,
    hand: () => ({ truth }) => { const { you, currents = [] } = truth, near = currents.map((one) => ({ one, y: 0, x: you.x < one.from ? one.from + 8 : you.x > one.to ? one.to - 8 : you.x })).map(({ one, x }) => { let best = one.y, much = 0; for (let y = 1; y < truth.tall; y += 0.4) { const m = runsAt(one, x, y); if (m > much) much = m, best = y; } return { one, x, y: best }; }).sort((a, b) => Math.hypot(a.x - you.x, a.y - you.y) - Math.hypot(b.x - you.x, b.y - you.y))[0]; if (!near) return right; const isIn = (truth.carried ?? 0) > 0.25; return isIn ? { x: 0.25 * near.one.way, y: Math.max(-0.5, Math.min(0.5, 0.5 * (near.y - you.y))) } : to(truth, near.x + 2 * near.one.way, near.y); },
    is: () => ({ truth: { songs = [], carried = 0 } }) => carried > 0.3 && songs.some(({ since }) => since > 0.3 && since < 2) },
  { name: "16-kraken-arm", says: "An arm of the kraken comes in, rolls up its tip, reaches, misses, lies there with a golden tip, and you bite that off. Event: the bite. The first arm that is bitten off within three seconds after it has reached.", depth: 11, width: 1.38, seed: 12, clip: [5.4, 2.4], rows: [[-0.28, "your lips hold the tip, and it snaps off"], [-2.0, "it has reached"]], room: 0.5, it: arm, hand: plays_("middle", 53),
    is: () => { let reached = -9; return ({ events, time }) => events.some((event) => { if (event.kind !== "arm") return false; if (event.state === "reaches") reached = time; return event.state === "bitten" && time - reached < 3; }); } },
  { name: "31-arm-lets-go", says: "An arm of the kraken gets hold of you, draws you along, and flings you off, a pearl poorer. The hand steers up from then on. Event: you are free.", depth: 11, width: 1.38, seed: 12, clip: [2, 2.4], rows: [[-0.95, "it has you"], [-0.1, "it lets go of you"], [0.23, "and you are off"]], room: 0.6, it: arm, isBoth: true,
    hand: () => { let isOut = false; return ({ events, truth }) => ((isOut ||= events.some(({ kind }) => kind === "spat")), isOut ? { x: 0, y: 1 } : { x: 0, y: Math.sign(0.5 * truth.tall - truth.you.y) * 0.3 }); }, is: on(({ kind }) => kind === "spat") },
  { name: "17-kraken-and-the-end", says: "The beaten kraken lies at its bed: you swallow it from behind, and the picture goes back to the end. Event: it is swallowed.", depth: 11, width: 1.38, seed: 53, it: giant, room: 0.1, clip: [3, 5], rows: [[-0.23, "over it, and in"]], hand: plays_("middle", 53), is: on(({ kind }) => kind === "won") },
  { name: "18-duck-found", says: "A rubber duck swims on the water: you leap at it from below, and it has its moment. Event: it is found.", depth: 3, width: 1.1, seed: 9, find: "duck", room: 0.6, clip: [2.5, 3.5], rows: [[-0.13, "it is found"]], hand: () => { let hand: ReturnType<typeof finder> | null = null; return ({ rules, finds }) => (hand ??= finder("good", 5, () => finds.watch.now, undefined, true))(rules, 1 / 60); }, is: on((event) => event.kind === "find" && event.state === "found" && event.id === "duck") },
  { name: "19-next-place", says: "You have outgrown the meadow: the next place of the same level begins around you. Event: the border is crossed.", width: 1.58, seed: 7, clip: [2.5, 4], rows: [[-0.05, "the border"]], hand: plays_("good", 7), is: on(({ kind }) => kind === "cross") },
  { name: "20-phone", says: "A phone, held upright: a finger steers, and you swim and eat. Event: a meal.", width: 1.2, seed: 9, page: [390, 844], clip: [4, 4], rows: [[-0.13, "a bite"]], hand: plays_("finger", 9), is: () => { let n = 0; return ({ events }) => events.some(({ kind }) => kind === "gulp") && ++n === 6; } },
  // Somebody who does not know of the tail: first to where one is above the great fish, a little before its middle, and then straight at that.
  ...([["29-aims-at-the-crocodile", 3, "crocodile"], ["30-aims-at-the-seahorse", 1, "seahorse"]] as const).map(([name, depth, of]): Act => (
    { name, says: `You do not know that the ${of} can only be had from behind, and swim straight at the middle of it. You come to lie there, drift along it to its tail, and swim into that. Event: you have its tail.`, depth, width: 1.83, seed: 7, clip: [5.5, 1.5], rows: [[-4, "at its middle"], [-2, "along it"], [-0.4, "its tail"]], room: 0.1, it: giant, isBoth: true,
      hand: () => { const by = HANDS.good!(7); let isThere = false; return ({ rules, truth, time }) => {
        const one = giant(truth), { you } = truth;
        if (!one || truth.giant.state !== "rests" || you.sockOf) return you.sockOf ? null : by(rules, 1 / 60);
        const x = one.x + (depth === 1 ? 3.6 : 0.8 * truth.giant.side), y = one.y + (depth === 1 ? 0.6 : 4.6);
        isThere ||= Math.hypot(you.x - x, you.y - y) < 0.8;
        return isThere ? to(truth, one.x + 0.2 * Math.sin(3 * time), one.y + 0.15 * Math.cos(2 * time)) : to(truth, x, y);
      }; }, is: on((event, truth) => event.kind === "sock" && event.state === "begins" && isGiant(truth, event.id)) })),
];
export { plays, visitOf };
