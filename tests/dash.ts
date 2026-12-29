// Is a dash worth what it costs, and only when it is meant? node tests/dash.ts [seeds] [habits,...] [skill] [seconds]
import type { Rules, Wish } from "../src/contract.ts";
import { play, type Run } from "./arena.ts";
import { HANDS, type HandOf } from "./hands.ts";

/** When somebody holds, and where to if that is not where they swim anyway. What they do besides is the same. */
export type Habit = (rules: Rules, dt: number, wish: Wish | null) => boolean | Wish;
const far = (a: { readonly x: number; readonly y: number }, b: { readonly x: number; readonly y: number }): number => Math.hypot(a.x - b.x, a.y - b.y) || 1e-6;
/** So near a drop has to be that they fetch it. */
const NEAR = 3.5;
const every = (on: number, off: number) => (): Habit => { let time = 0; return (_, dt) => (time += dt) % (on + off) < on; };
export const HABITS: Readonly<Record<string, () => Habit>> = {
  never: () => () => false,
  /** Has the button down all the time, as some do, and takes a new hold now and then. */
  always: every(6, 0.15),
  /** As much as the breath gives, all the time. */
  pumps: every(1.7, 2.2),
  mashes: every(0.12, 0.13),
  /** Aside out of the way of a rush, and to the place behind a golden tail: short, and only when that is worth it. They need a moment to see it. */
  wisely: () => {
    let late = 0, left = 0, goal = 0, way = 0;
    return ({ truth: { you, creatures, inside, trail } }, dt, wish) => {
      if (inside || you.sockOf) return (left = late = 0), false;
      let best = 9, now = 0, isRushed = false;
      for (const one of creatures) {
        if (one.heldBy) continue;
        const dx = you.x - one.x, dy = you.y - one.y, far = Math.hypot(dx, dy), cos = Math.cos(one.heading), sin = Math.sin(one.heading), aside = dy * cos - dx * sin;
        if ((one.mood === "rushes" || (one.mood === "winds" && one.part > 0.7)) && far < 5 + one.width && dx * cos + dy * sin > 0) {
          // Across its way, to the side on which one is.
          if (!isRushed) isRushed = true, now = one.id, late < 0.2 && (way = one.heading + (aside >= 0 ? 1 : -1) * 1.45);
        } else if (!isRushed && one.fit === "sock" && one.mood !== "winds" && one.mood !== "rushes" && you.breath > 0.4) {
          const x = -dx - 1.25 * one.width * cos, y = -dy - 1.25 * one.width * sin, off = Math.hypot(x, y);
          if (off < best && off > 1.4 && off < 5.5 && (x * cos + y * sin) / off > 0.3) best = off, now = one.id, way = Math.atan2(y, x);
        }
      }
      late = now && now === goal ? late + dt : 0, goal = now;
      if (late > 0.2 && left <= 0) left = isRushed ? 0.4 : 0.1 + best / 12;
      left -= dt;
      if (left > 0) return { x: Math.cos(way), y: Math.sin(way), dash: true };
      // What they have lost they fetch when nobody is after them.
      const [drop] = isRushed ? [] : trail.filter((one) => one.left < 0.88 && one.left > 0.15 && far(one, you) < NEAR).sort((a, b) => far(a, you) - far(b, you));
      return drop ? { x: (drop.x - you.x) / far(drop, you), y: (drop.y - you.y) / far(drop, you) } : wish ?? false;
    };
  },
};
/** Any hand of tests/hands.ts with such a habit. */
export const dashing = (skill: string, habit: string, seed: number): HandOf => {
  const by = HANDS[skill]!(seed), holds = HABITS[habit]!();
  return (rules, dt) => { const wish: Wish | null = by(rules, dt); const held = holds(rules, dt, wish); return typeof held === "object" ? held : held ? { x: wish?.x ?? 0, y: wish?.y ?? 0, dash: true } : wish; };
};
export interface Dashed { readonly run: Run; /** How much of its width it has given away, and seconds that a jet drove it. */ readonly lost: number; readonly drove: number }
export function dash(skill: string, habit: string, seed: number, seconds: number): Dashed {
  const by = dashing(skill, habit, seed);
  let lost = 0, drove = 0, was = 1;
  const run = play((rules, dt) => { const { dash, full = 1 } = rules.truth.you as unknown as { dash: number; full: number }, wish = by(rules, dt); (lost += dash > 0.01 && full < was ? 1 - full / was : 0), (was = full), (drove += dash > 0.5 ? dt : 0); return wish; }, seed, seconds);
  return { run, lost, drove };
}
/** Some runs of a hand with a habit: how wide it is after a minute in the middle, how often it is caught a minute, and how many runs end. */
export function dashes(skill: string, habit: string, runs: number, seconds: number): { readonly width: number; readonly caught: number; readonly ended: number } {
  const all = Array.from({ length: runs }, (_, i) => dash(skill, habit, 300 + i, seconds).run);
  return { width: all.map(({ width }) => width[4] ?? 0).sort((a, b) => a - b)[runs >> 1]!, caught: (60 * all.reduce((sum, { caught }) => sum + caught, 0)) / all.reduce((sum, { long }) => sum + long, 0), ended: all.filter(({ ended }) => ended).length };
}
if (import.meta.filename === process.argv[1]) {
  const [seeds = "24", habits = Object.keys(HABITS).join(), skill = "middle", seconds = "300"] = process.argv.slice(2), mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length, at = (list: number[], part: number): number => list.toSorted((a, b) => a - b)[Math.floor(part * (list.length - 1))]!;
  for (const habit of habits.split(",")) {
    const all = Array.from({ length: Number(seeds) }, (_, i) => dash(skill, habit, 300 + i, Number(seconds))), runs = all.map(({ run }) => run), minutes = runs.reduce((sum, { long }) => sum + long, 0) / 60, giants = runs.map(({ giant }) => giant), ready = runs.map(({ ready }) => ready), sum = (pick: (run: Run) => number): string => (runs.reduce((a, run) => a + pick(run), 0) / minutes).toFixed(2);
    console.log(`${skill.padEnd(9)}${habit.padEnd(8)} giant ${at(giants, 0.25).toFixed(0).padStart(4)} ${at(giants, 0.5).toFixed(0).padStart(4)} ${at(giants, 0.75).toFixed(0).padStart(8)} s, ${giants.filter((time) => time < Infinity).length}/${seeds}  large enough ${at(ready, 0.25).toFixed(0)} ${at(ready, 0.5).toFixed(0)} ${at(ready, 0.75).toFixed(0)}   width at 60 s ${at(runs.map(({ width }) => width[4] ?? 0), 0.5).toFixed(2)}  /min: caught ${sum((run) => run.caught)}, spat ${sum((run) => run.spat)}, gulps ${sum((run) => run.gulps)}, socks ${sum((run) => run.socks)}  ended ${runs.filter(({ ended }) => ended).length}  gave away ${(100 * mean(all.map(({ lost }) => lost)) / (minutes / Number(seeds))).toFixed(0)} % a minute, drove ${(100 * mean(all.map(({ drove }) => drove)) * Number(seeds) / 60 / minutes).toFixed(0)} %`);
  }
}
