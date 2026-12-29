// Hands of code that know how each find is found: for tests/finds.test.ts and scripts/finds.mjs.
import type { GameEvent, Rules, Truth, Wish } from "../src/contract.ts";
import { clamp } from "../src/core.ts";
import type { Now } from "../src/finds/watch.ts";
import { visitOf, type Finds } from "../src/finds/keep.ts";
import { HANDS } from "./hands.ts";

/** To a place, slower when it is near. */
const to = ({ you }: Truth, x: number, y: number, rests = 0.3): Wish => { const dx = x - you.x, dy = y - you.y, far = Math.hypot(dx, dy) || 1e-6, much = clamp((far - rests) / 1.6); return { x: (dx / far) * much, y: (dy / far) * much }; };
/** What one does for a find that is in the picture. */
export type Way = (truth: Truth, now: Now, dt: number) => Wish | null;
export const WAYS: Readonly<Record<string, () => Way>> = {
  "golden-shrimp": () => (truth, { play }) => { const { you } = truth, dx = play.x - you.x, dy = play.y - you.y, far = Math.hypot(dx, dy) || 1; return { x: dx / far, y: dy / far }; },
  "clams-pearl": () => (truth, { play }) => { const { you } = truth, x = play.x + 1.6 * (Math.sign(you.x - play.x) || 1), y = play.y + 1.1 + 0.4 * you.width; return Math.hypot(you.x - x, you.y - y) < 1 ? null : to(truth, x, y); },
  "bottle-ship": () => { let off = 0; return (truth, { play }, dt) => { const { you } = truth; if (Math.hypot(you.x - play.x, (you.y - play.y) * 1.4) < 1.25 + 0.4 * you.width) off = 0.5; return (off -= dt) > 0 ? { x: 0.15, y: 1 } : to(truth, play.x, play.y, 0); }; },
  twin: () => { let a = 0; return (truth, _, dt) => { a += 2.5 * dt; const low = truth.you.y < 2.5 * truth.you.width; return { x: Math.cos(a), y: Math.sin(a) + (low ? 0.4 : 0) }; }; },
};

/** Plays as `name` does until a find is in the picture, and then goes for it, if `sees` says so. */
export function finder(name: string, seed: number, now: () => Now | null, sees: (id: string) => boolean = () => true): (rules: Rules, dt: number) => Wish | null {
  const plays = HANDS[name]!(seed);
  let way: Way | null = null, of: unknown = null, isWanted = false;
  return (rules, dt) => {
    const is = now(), usual = plays(rules, dt), { truth } = rules;
    if (is?.play !== of) of = is?.play, way = is ? (WAYS[is.entry.id]?.() ?? null) : null, isWanted = !!is && sees(is.entry.id);
    // Somebody who hunts goes before all else.
    if (!is || !way || !isWanted || is.shown < 0.5 || is.since >= 0 || truth.inside || truth.phase !== "running") return usual;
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
  finds.kept.visit = { of: visitOf(truth.sea.seed, truth.depth), ids: [id] }, time = 0, hand = finder("good", 5, () => finds.watch.now);
}
/** Plays on until it is in the picture, until it is found, or until so many seconds after that. */
export function until({ rules, finds, step, draw }: Gulp, what: "seen" | "found" | "since", seconds: number): { time: number; since: number; part: number; is: string } {
  const at = (): Now | null => finds.watch.now, isDone = (): boolean => { const is = at(); return what === "seen" ? !!is && is.shown > 0.9 : what === "found" ? !!is && is.since >= 0 : !is || is.since >= seconds; };
  for (let i = 0; i < 60 * (what === "seen" ? 90 : what === "found" ? seconds : 8) && !isDone(); i++) { const events = step(1 / 60, hand(rules, 1 / 60)); time += 1 / 60; if (i % 4 === 0) draw(1 / 60, events); }
  draw(1e-3);
  const is = at();
  return { time, since: is?.since ?? -1, part: is?.play.part ?? 0, is: is?.entry.id ?? "" };
}
