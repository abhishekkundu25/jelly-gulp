// Hands of code that know how each find is found: for tests/finds.test.ts and scripts/finds.mjs.
import type { GameEvent, Rules, Truth, Wish } from "../src/contract.ts";
import { clamp } from "../src/core.ts";
import type { Now } from "../src/finds/watch.ts";
import { visitOf, type Finds } from "../src/finds/keep.ts";
import { solidsIn } from "../src/seas/stands.ts";
import { HANDS } from "./hands.ts";

/** To a place, slower when it is near. */
const to = ({ you }: Truth, x: number, y: number, rests = 0.3): Wish => { const dx = x - you.x, dy = y - you.y, far = Math.hypot(dx, dy) || 1e-6, much = clamp((far - rests) / 1.6); return { x: (dx / far) * much, y: (dy / far) * much }; };
/** Below it, and up out of the water a little before it. `ahead`: so many seconds of its way. */
function leaps(ahead: number): Way {
  let goes = 0, left = 0, was = NaN, fast = 0;
  return (truth, { play }, dt) => {
    const { you, tall } = truth;
    if (!Number.isNaN(was)) fast += ((play.x - was) / dt - fast) * Math.min(1, 6 * dt);
    was = play.x;
    const dx = play.x + ahead * fast - you.x;
    if (you.y > tall) return { x: Math.max(-1, Math.min(1, 0.8 * (play.x + 0.3 * fast - you.x))), y: 1 };
    if ((left -= dt) > 0) return { x: 0.45 * goes, y: 0.95, dash: true };
    goes = Math.sign(dx) || 1;
    // What goes to and fro is not waited for: from wherever that is near enough.
    if (you.y < tall - 3.2 * you.width && Math.abs(dx) < 3.4 * you.width) return left = 1.3, { x: 0.45 * goes, y: 0.95, dash: true };
    return to(truth, play.x + ahead * fast - 2.6 * goes * you.width, tall - 4.4 * you.width, 0.1);
  };
}
/** Through the mouth of a cave: first as high as that is, then in. */
function intoCave(truth: Truth, x: number, y: number): Wish {
  const { you } = truth, dx = x - you.x, isBefore = Math.abs(dx) > 5.4 + 0.5 * you.width, level = Math.abs(you.y - y - 0.5) < 0.7;
  return isBefore && Math.abs(dx) < 7.5 && !level ? to(truth, x - Math.sign(dx) * 6.8, y + 0.5, 0.1) : to(truth, isBefore && !level ? x - Math.sign(dx) * 7 : x, y + 0.5, 0.4);
}
/** What one does for a find that is in the picture. */
export type Way = (truth: Truth, now: Now, dt: number) => Wish | null;
export const WAYS: Readonly<Record<string, () => Way>> = {
  "golden-shrimp": () => (truth, { play }) => { const { you } = truth, dx = play.x - you.x, dy = play.y - you.y, far = Math.hypot(dx, dy) || 1; return { x: dx / far, y: dy / far }; },
  "clams-pearl": () => (truth, { play }) => { const { you } = truth, x = play.x + 1.6 * (Math.sign(you.x - play.x) || 1), y = play.y + 1.1 + 0.4 * you.width; return Math.hypot(you.x - x, you.y - y) < 1 ? null : to(truth, x, y); },
  "bottle-ship": () => { let off = 0; return (truth, { play }, dt) => { const { you } = truth; if (Math.hypot(you.x - play.x, (you.y - play.y) * 1.4) < 1.25 + 0.4 * you.width) off = 0.5; return (off -= dt) > 0 ? { x: 0.15, y: 1 } : to(truth, play.x, play.y, 0); }; },
  // Into the grove, and still.
  leaf: () => (truth, { play }) => (Math.hypot(truth.you.x - play.x, truth.you.y - play.y) < 1.8 ? null : ((wish) => ({ x: 0.8 * wish.x, y: 0.8 * wish.y }))(to(truth, play.x, play.y - 0.5, 1.2))),
  marble: () => (truth, { play }) => to(truth, play.x, play.y + 1.1, 0.4),
  duck: () => leaps(0), balloon: () => leaps(0), "rainbow-flyer": () => leaps(0.9),
  "fallen-star": () => (truth, { play }) => to(truth, play.x, play.y, 0),
  "moon-jelly": () => () => null,
  "bubble-fish": () => (truth, { play }) => to(truth, play.x + 1.6, play.y, 0.4),
  "frozen-shrimp": () => (truth, { play }) => (Math.abs(play.x - truth.you.x) > 0.8 ? to(truth, play.x, play.y - 3 - truth.you.width, 0.2) : { x: 0, y: 1 }),
  penguin: () => (truth, { play }) => to(truth, play.x, play.y - 0.9 * truth.you.width, 0.2),
  "music-box": () => { let a = 0; return (truth, { play }, dt) => { const { you } = truth, r = 1.5 + 0.5 * you.width; if (Math.hypot(you.x - play.x, you.y - play.y) < r + 1.4) a += 2.2 * dt; else a = Math.atan2(you.y - play.y, you.x - play.x); return to(truth, play.x + r * Math.cos(a), play.y + 0.75 * r * Math.sin(a), 0.1); }; },
  // Over the ship, down through the hole in its deck, and into the room where he is.
  captain: () => (truth, { play }) => {
    const { you } = truth, all = solidsIn(truth, play.x - 16, play.x + 16).filter(({ kind, long, thick, x }) => kind === "cabin" && long > 2 * thick && Math.abs(x - play.x) < 11), low = all.filter(({ under }) => under < play.y).sort((a, b) => a.x - b.x), high = all.filter(({ under }) => under > play.y).sort((a, b) => a.x - b.x);
    if (low.length < 2 || high.length < 2) return to(truth, play.x, play.y, 0.8);
    const holeOf = ([a, b]: typeof all): number => 0.5 * (a!.x + a!.long + b!.x - b!.long), top = high[0]!.under, floor = low[0]!.under + low[0]!.thick, isIn = you.x > low[0]!.x - low[0]!.long && you.x < low[1]!.x + low[1]!.long;
    if (isIn && you.y > floor && you.y < top) return to(truth, play.x, play.y, 1.4);
    if (you.y < floor && isIn) return Math.abs(you.x - holeOf(low)) > 0.6 ? to(truth, holeOf(low), low[0]!.under - 1.4, 0.1) : { x: 0, y: 1 };
    return Math.abs(you.x - holeOf(high)) > 0.8 ? to(truth, holeOf(high), top + 1.2 + you.width, 0.1) : { x: 0, y: -1 };
  },
  // Beside it, slowly.
  "little-whale": () => (truth, { play }) => { const { you } = truth, wish = to(truth, play.x - (Math.sign(play.x - you.x) || 1) * (1.2 * you.width + 0.9), play.y, 0.5), far = Math.hypot(play.x - you.x, play.y - you.y), much = far < 4.5 + you.width ? 0.5 : 1; return { x: much * wish.x, y: much * wish.y }; },
  answer: () => () => null,
  "glass-ship": () => (truth, { play }) => to(truth, play.x, truth.tall - 0.9 - 0.7 * truth.you.width, 0.3),
  "party-submarine": () => { let off = 0; return (truth, { play }, dt) => { const { you } = truth, dy = you.y - play.y; if (Math.abs(you.x - play.x) < 1.6 + 0.4 * you.width && Math.abs(dy) < 0.75 + 0.45 * you.width) off = 0.45; return (off -= dt) > 0 ? { x: 0.1, y: Math.sign(dy) || 1 } : to(truth, play.x, play.y, 0); }; },
  "little-door": () => (truth, { play }) => intoCave(truth, play.x, play.y), "dragons-egg": () => (truth, { play }) => intoCave(truth, play.x, play.y),
  "krakens-bear": () => (truth, { play }) => to(truth, play.x, play.y + 0.3, 0.2),
  "last-bean": () => (truth, { play }) => { const { you } = truth, far = Math.hypot(play.x - you.x, play.y - you.y); return far < 1.9 + 1.1 * you.width ? null : to(truth, play.x, play.y, 1.2 + you.width); },
  twin: () => { let a = 0; return (truth, _, dt) => { a += 2.5 * dt; const low = truth.you.y < 2.5 * truth.you.width; return { x: Math.cos(a), y: Math.sin(a) + (low ? 0.4 : 0) }; }; },
};

/** These show themselves only to who does it before he has seen them. */
const UNSEEN: ReadonlySet<string> = new Set(["moon-jelly", "answer"]);
/** Plays as `name` does until a find is in the picture, and then goes for it, if `sees` says so. */
export function finder(name: string, seed: number, now: () => Now | null, sees: (id: string) => boolean = () => true, /** Whoever has found something looks at it. */ looks = false): (rules: Rules, dt: number) => Wish | null {
  const plays = HANDS[name]!(seed);
  let way: Way | null = null, of: unknown = null, isWanted = false;
  return (rules, dt) => {
    const is = now(), usual = plays(rules, dt), { truth } = rules;
    if (is?.play !== of) of = is?.play, way = is ? (WAYS[is.entry.id]?.() ?? null) : null, isWanted = !!is && sees(is.entry.id);
    if (looks && is && is.since >= 0 && !truth.inside) return null;
    // Somebody who hunts goes before all else.
    if (!is || !way || !isWanted || (is.shown < 0.5 && !UNSEEN.has(is.entry.id)) || is.since >= 0 || truth.inside || truth.phase !== "running") return usual;
    if (truth.creatures.some(({ mood, x, y }) => (mood === "winds" || mood === "rushes") && Math.hypot(x - truth.you.x, y - truth.you.y) < 6)) return usual;
    return way(truth, is, dt);
  };
}

// ---- In the page, for scripts/finds.mjs
interface Gulp { readonly rules: Rules; readonly finds: { near(depth: number): Promise<unknown>; readonly kept: Finds; readonly watch: { readonly now: Now | null } }; step(dt: number, wish: Wish | null): readonly GameEvent[]; draw(dt: number, events?: readonly GameEvent[]): void }
let hand: ReturnType<typeof finder>, time = 0;
export async function begin({ rules, finds }: Gulp, id: string): Promise<void> {
  const { truth } = rules;
  await finds.near(truth.depth);
  finds.kept.visit = { of: visitOf(truth.sea.seed, truth.depth), ids: [id] }, time = 0, hand = finder("good", 5, () => finds.watch.now, undefined, true);
}
/** Plays on until it is in the picture, until it is found, or until so many seconds after that. */
export function until({ rules, finds, step, draw }: Gulp, what: "seen" | "found" | "since", seconds: number): { time: number; since: number; part: number; is: string; shown: number } {
  const at = (): Now | null => finds.watch.now, isDone = (): boolean => { const is = at(); return what === "seen" ? !!is && is.shown > 0.9 : what === "found" ? !!is && is.since >= 0 : !is || is.since >= seconds; };
  for (let i = 0; i < 60 * (what === "seen" ? 60 : what === "found" ? seconds : 8) && !isDone(); i++) { const events = step(1 / 60, hand(rules, 1 / 60)); time += 1 / 60; if (i % (what === "seen" ? 20 : 4) === 0) draw(1 / 60, events); }
  draw(1e-3);
  const is = at();
  return { time, since: is?.since ?? -1, part: is?.play.part ?? 0, is: is?.entry.id ?? "", shown: is?.shown ?? 0 };
}
