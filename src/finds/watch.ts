import type { GameEvent, Rules, Truth } from "../contract.ts";
import { dice } from "../core.ts";
import { far, FEAST, isSeen, type Does, type Find, type Play } from "./find.ts";
import { easeOf, meets, visitOf, type Finds } from "./keep.ts";
import { LEVELS, LIST, type Entry } from "./list.ts";

/** Seconds from the beginning of a level until the first one may come, the very first time in a life, and between two of them. */
const FIRST = [11, 24] as const, TAUGHT = 25, BETWEEN = [9, 18] as const;
/**
 * Whoever swims away from one that is out of the picture, so many units farther than he has been, or leaves it for so many seconds at all, finds it again somewhere else.
 * One that has been seen comes so often at most.
 */
const LOST = 4, FARTHER = 6, LONG = 34, TIMES = 3;
/** Whoever has found only a few yet needs only so much less of what it asks for, or he touches it for so many seconds in all, from so near: in your widths and in units. */
const EASED = { part: 0.55, touches: 0.30, near: [0.50, 0.85] } as const;
/** The ground is in the picture when its lower edge is below this. */
const LOW = 0.6;

/** The one that is about just now. */
export interface Now { readonly entry: Entry; readonly find: Find; readonly play: Play; /** Seconds since it was found, below 0 before that. */ since: number; /** Seconds in the picture, and out of it since then. */ shown: number; away: number; /** The nearest that you have been since then. */ nearest: number; /** Seconds in which you have touched it. */ touched: number }

/** Sees to it that finds come into a level, one at a time, and tells when one is found. It knows nothing of pictures and runs in Node. */
export function createWatch({ kept, rules, get, isFirst = false, changed = () => {} }: { readonly kept: Finds; readonly rules: Pick<Rules, "find">; /** Those that have been fetched. */ readonly get: (id: string) => Find | undefined; /** The first run of a life teaches how to play: finds come later. */ readonly isFirst?: boolean; readonly changed?: () => void }) {
  let now: Now | null = null, waiting: Entry[] = [], next = 0, random = dice(1), level = -1, runs = isFirst ? 0 : 1, times = new Map<string, number>(), met = new Set<string>();
  const does: Does = { calm: (seconds) => rules.find({ calm: seconds }), push: (x, y) => rules.find({ push: [x, y] }), looks: (y) => rules.find({ looks: y }) }, between = ([low, high]: readonly [number, number]): number => low + (high - low) * random();
  function begin({ depth, sea }: Truth): void {
    level = depth, now = null, times = new Map(), met = new Set(), random = dice(sea.seed + 97 * depth + 3);
    const here = LIST.filter((one) => one.level === depth % LEVELS && one.load), ids = meets(kept, visitOf(sea.seed, depth), here, random);
    kept.deep = Math.max(kept.deep, Math.min(LEVELS - 1, depth));
    // Not always the same one first.
    waiting = here.filter(({ id }) => ids.includes(id)).sort(() => random() - 0.5), next = between(FIRST) + (runs++ ? 0 : TAUGHT), changed();
  }
  /** Not while somebody hunts you, nor at the bed of the great fish: that is the moment of something else. */
  const isQuiet = ({ inside, you, creatures }: Truth): boolean => !inside && !you.sockOf && !creatures.some(({ mood }) => mood === "winds" || mood === "rushes");
  function comes(truth: Truth): void {
    const { view, you, place } = truth, isLow = view.y - 0.5 * view.tall < LOW, isHigh = view.y + 0.5 * view.tall > truth.tall - 2, at = waiting.findIndex((one) => get(one.id) && (truth.giant.state !== "rests" || one.isAtBed) && (!one.isLow || isLow) && (!one.isHigh || isHigh) && place >= (one.from ?? 0));
    if (at < 0) return void (next = 1);
    const [entry] = waiting.splice(at, 1) as [Entry], find = get(entry.id)!, ahead = you.vx < -1 ? -1 : 1, side = random() < 0.75 ? ahead : ahead > 0 ? -1 : 1;
    const play = find.begins({ truth, random, side }) ?? find.begins({ truth, random, side: side > 0 ? -1 : 1 });
    // No room for it here: the other one may be sooner.
    if (!play) return waiting.push(entry), void (next = 1.5);
    // Rather where you swim to, or nobody would ever pass by.
    now = { entry, find, play, since: -1, shown: 0, away: 0, nearest: Infinity, touched: 0 };
  }
  function ends(isFound: boolean): void {
    const { entry, shown } = now!, often = (times.get(entry.id) ?? 0) + Number(shown > 0.4);
    times.set(entry.id, often);
    if (!isFound && often < TIMES) waiting.push(entry);
    // Nobody has seen it: then it is there again at once.
    now = null, next = shown > 0.4 ? between(BETWEEN) : 0.5;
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
      // What lies at the bed of the great fish has only as long as that lies there.
      if (!now && truth.giant.state === "rests" && waiting.some(({ isAtBed }) => isAtBed)) next = Math.min(next, 0.2);
      if (!now) { if ((next -= step) < 0 && waiting.length && isQuiet(truth)) comes(truth); return told; }
      const { play, entry } = now;
      if (now.since >= 0) now.since += step;
      play.step(step, truth, events, does, now.since);
      if (now.since >= 0) return now.since > FEAST && ends(true), told;
      const tell = (state: "comes" | "found"): void => void told.push({ kind: "find", state, id: entry.id, name: entry.name, many: kept.found.length, x: play.x, y: play.y });
      if (isSeen(truth, play.x, play.y)) { const was = now.shown; now.shown += step, now.away = 0, now.nearest = Infinity; if (was < 0.4 && now.shown >= 0.4) met.add(entry.id), entry.id in kept.waits && ((kept.waits[entry.id] = 0), changed()), tell("comes"); } else now.away += step, now.nearest = Math.min(now.nearest, far(truth, play.x, play.y));
      const ease = easeOf(kept), [touchX, touchY] = play.touch ?? [play.x, play.y];
      if (ease && play.touch !== null && now.shown > 0.8 && !truth.inside && far(truth, touchX, touchY) < EASED.near[0] * truth.you.width + EASED.near[1]) now.touched += step;
      if (play.part >= 1 || (ease && now.shown > 0.4 && (play.part >= 1 - EASED.part * ease || now.touched > EASED.touches / ease))) {
        now.since = 0, rules.find({ calm: FEAST + 1, isFound: true });
        if (!kept.found.includes(entry.id)) kept.found.push(entry.id), kept.fresh.push(entry.id);
        delete kept.waits[entry.id], met.add(entry.id), changed(), tell("found");
      } else if (play.isGone || (now.away > LOST && !isSeen(truth, play.x, play.y, 3) && (now.away > LONG || far(truth, play.x, play.y) > now.nearest + FARTHER))) ends(false);
      return told;
    },
  };
}
export type Watch = ReturnType<typeof createWatch>;
