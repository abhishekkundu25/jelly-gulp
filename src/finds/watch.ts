import type { GameEvent, Rules, Truth } from "../contract.ts";
import { dice } from "../core.ts";
import { FEAST, isSeen, type Does, type Find, type Play } from "./find.ts";
import { meets, visitOf, type Finds } from "./keep.ts";
import { LEVELS, LIST, type Entry } from "./list.ts";

/** Seconds from the beginning of a level until the first one may come, the very first time in a life, and between two of them. */
const FIRST = [11, 24] as const, TAUGHT = 25, BETWEEN = [9, 18] as const;
/** Seconds after which one that has never been in the picture, or has long gone out of it, comes again somewhere else, and how often one comes at most. */
const LOST = 6, TIMES = 3;
/** The ground is in the picture when its lower edge is below this. */
const LOW = 0.6;

/** The one that is about just now. */
export interface Now { readonly entry: Entry; readonly find: Find; readonly play: Play; /** Seconds since it was found, below 0 before that. */ since: number; /** Seconds in the picture, and out of it since then. */ shown: number; away: number }

/** Sees to it that finds come into a level, one at a time, and tells when one is found. It knows nothing of pictures and runs in Node. */
export function createWatch({ kept, rules, get, isFirst = false, changed = () => {} }: { readonly kept: Finds; readonly rules: Pick<Rules, "find">; /** Those that have been fetched. */ readonly get: (id: string) => Find | undefined; /** The first run of a life teaches how to play: finds come later. */ readonly isFirst?: boolean; readonly changed?: () => void }) {
  let now: Now | null = null, waiting: Entry[] = [], next = 0, random = dice(1), level = -1, runs = isFirst ? 0 : 1, times = new Map<string, number>(), met = new Set<string>();
  const does: Does = { calm: (seconds) => rules.find({ calm: seconds }), push: (x, y) => rules.find({ push: [x, y] }) }, between = ([low, high]: readonly [number, number]): number => low + (high - low) * random();
  function begin({ depth, sea }: Truth): void {
    level = depth, now = null, times = new Map(), met = new Set(), random = dice(sea.seed + 97 * depth + 3);
    const here = LIST.filter((one) => one.level === depth % LEVELS && one.load), ids = meets(kept, visitOf(sea.seed, depth), here, random);
    kept.deep = Math.max(kept.deep, Math.min(LEVELS - 1, depth));
    // Not always the same one first.
    waiting = here.filter(({ id }) => ids.includes(id)).sort(() => random() - 0.5), next = between(FIRST) + (runs++ ? 0 : TAUGHT), changed();
  }
  /** Not while somebody hunts you, nor at the bed of the great fish: that is the moment of something else. */
  const isQuiet = ({ inside, you, giant, creatures }: Truth): boolean => !inside && !you.sockOf && giant.state !== "rests" && !creatures.some(({ mood }) => mood === "winds" || mood === "rushes");
  function comes(truth: Truth): void {
    const { view, you, place } = truth, isLow = view.y - 0.5 * view.tall < LOW, at = waiting.findIndex((one) => get(one.id) && (!one.isLow || isLow) && place >= (one.from ?? 0));
    if (at < 0) return void (next = 1);
    const [entry] = waiting.splice(at, 1) as [Entry], find = get(entry.id)!, ahead = you.vx < -1 ? -1 : 1;
    // Rather where you swim to, or nobody would ever pass by.
    now = { entry, find, play: find.begins({ truth, random, side: random() < 0.75 ? ahead : ahead > 0 ? -1 : 1 }), since: -1, shown: 0, away: 0 }, times.set(entry.id, (times.get(entry.id) ?? 0) + 1);
  }
  function ends(isFound: boolean): void {
    if (!isFound && (times.get(now!.entry.id) ?? 0) < TIMES) waiting.push(now!.entry);
    now = null, next = between(BETWEEN);
  }
  return {
    get now() { return now; },
    /** Who comes in this level, and who has been in the picture. */
    get coming(): readonly string[] { return kept.visit.ids; }, get met(): ReadonlySet<string> { return met; },
    step(dt: number, truth: Truth, events: readonly GameEvent[]): readonly GameEvent[] {
      const { phase, pace } = truth, told: GameEvent[] = [], step = dt * pace;
      if (events.some(({ kind }) => kind === "start" || kind === "arrived") || (phase === "running" && level < 0)) begin(truth);
      // On the way to the next sea all numbers change, and one looks at something else.
      if (phase !== "running") return phase === "pulling" && (now = null), told;
      if (!now) { if ((next -= step) < 0 && waiting.length && isQuiet(truth)) comes(truth); return told; }
      const { play, entry } = now;
      if (now.since >= 0) now.since += step;
      play.step(step, truth, events, does, now.since);
      if (now.since >= 0) return now.since > FEAST && ends(true), told;
      const tell = (state: "comes" | "found"): void => void told.push({ kind: "find", state, id: entry.id, name: entry.name, many: kept.found.length, x: play.x, y: play.y });
      if (isSeen(truth, play.x, play.y)) { const was = now.shown; now.shown += step, now.away = 0; if (was < 0.4 && now.shown >= 0.4) met.add(entry.id), tell("comes"); } else now.away += step;
      if (play.part >= 1) {
        now.since = 0, rules.find({ calm: FEAST + 1, isFound: true });
        if (!kept.found.includes(entry.id)) kept.found.push(entry.id), kept.fresh.push(entry.id);
        delete kept.waits[entry.id], met.add(entry.id), changed(), tell("found");
      } else if (play.isGone || (now.away > LOST && !isSeen(truth, play.x, play.y, 5))) ends(false);
      return told;
    },
  };
}
export type Watch = ReturnType<typeof createWatch>;
