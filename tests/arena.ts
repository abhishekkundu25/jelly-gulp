// Many runs by hands of code: node tests/arena.ts [runs] [names,...|all] [seconds]
import type { GameEvent } from "../src/contract.ts";
import { noseX, noseY } from "../src/core.ts";
import { createRules } from "../src/rules/index.ts";
import { HANDS, learner, PAGE, player, type HandOf } from "./hands.ts";

export interface Run {
  /** Seconds that it lasted, until the first of each, and until the first giant was swallowed. */
  long: number; /** Until the first shadow. */ shadow: number; gulp: number; rush: number; sock: number; seen: number; giant: number; ready: number; first: number;
  gulps: number; rushes: number; socks: number; lost: number; caught: number; burst: number; spat: number; bumps: number; depth: number; size: number;
  /** Caught by somebody who was not on the screen for a second, or did not draw back before. */
  unfair: number;
  /** Mean of mouthfuls, dim ones and large ones on the screen, and the longest time without anything to eat there. */
  food: number; even: number; large: number; hunters: number; gap: number; empty: number;
  /** Turns by more than a right angle within 0.35 s, for each 10 s: what a trembling hand did not mean. */
  turns: number;
  /** The longest time that something to eat touched you, or was as good as in the mouth, without going in. */
  orbit: number; width: number[]; ended: boolean;
}
export function play(name: string | HandOf, seed: number, seconds = 300, runs = 9, step = 1 / 60, /** Only until the great fish is swallowed. */ isShort = false): Run {
  const rules = createRules({ seed, runs, aspect: PAGE.width / PAGE.height }), by = typeof name === "string" ? HANDS[name]!(seed) : name, never = Infinity, { truth } = rules;
  const run: Run = { long: 0, shadow: never, gulp: never, rush: never, sock: never, seen: never, giant: never, ready: never, first: never, gulps: 0, rushes: 0, socks: 0, lost: 0, caught: 0, burst: 0, spat: 0, bumps: 0, depth: 0, size: 0, unfair: 0, food: 0, even: 0, large: 0, hunters: 0, gap: 0, empty: 0, turns: 0, orbit: 0, width: [], ended: false };
  const touches = new Map<number, number>(), since = new Map<number, number>(), drew = new Map<number, number>();
  let hungry = 0, count = 0, before = 0, turned = 0, past: number[] = [];
  for (let time = 0; time < seconds && !(isShort && run.giant < never); time += step) {
    const events: readonly GameEvent[] = rules.step(step, by(rules, step)), { view, you, creatures } = truth, t = truth.time;
    let food = 0, even = 0, large = 0, hunters = 0;
    for (const one of creatures) {
      if (one.heldBy || Math.abs(one.x - view.x) > 0.5 * view.wide || Math.abs(one.y - view.y) > 0.5 * view.tall) continue;
      if (!since.has(one.id)) since.set(one.id, t);
      if (one.mood === "winds") drew.set(one.id, t);
      if (one.id !== truth.giant.id) one.fit === "food" ? food++ : one.fit === "even" ? even++ : (one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes" ? hunters++ : large++);
    }
    for (const one of creatures) {
      const dx = one.x - you.x, dy = one.y - you.y, along = dx * noseX(you) + dy * noseY(you), aside = dy * noseX(you) - dx * noseY(you), rod = Math.max(-1.1 * you.width, Math.min(0.5 * you.width, along));
      if (one.heldBy || one.fit !== "food" || truth.inside || you.sockOf || (truth.phase !== "running" && truth.phase !== "waiting") || Math.hypot(along - rod, aside) > 0.6 * you.width + 0.5 * one.width) { touches.delete(one.id); continue; }
      touches.set(one.id, (touches.get(one.id) ?? 0) + step * truth.pace), (run.orbit = Math.max(run.orbit, touches.get(one.id)!));
    }
    if (truth.phase === "running" && !truth.inside) {
      count++, (run.food += food), (run.even += even), (run.large += large), (run.hunters += hunters), (hungry = food ? 0 : hungry + step), (run.gap = Math.max(run.gap, hungry)), (run.empty += food ? 0 : 1);
      past.push(you.heading), past.length > 21 && past.shift();
      const off = Math.abs(Math.atan2(Math.sin(you.heading - past[0]!), Math.cos(you.heading - past[0]!)));
      if (off > 1.6 && t - turned > 0.35) run.turns++, (turned = t);
    }
    if (t >= 15 * run.width.length) run.width.push(you.width * 10 ** truth.depth);
    for (const event of events) {
      if (event.kind === "gulp") run.gulps++, (run.gulp = Math.min(run.gulp, t));
      else if (event.kind === "rush") run.rushes++, (run.rush = Math.min(run.rush, t));
      else if (event.kind === "sock") event.state === "done" ? (run.socks++, (run.sock = Math.min(run.sock, t))) : event.state === "lost" && run.lost++;
      else if (event.kind === "giant" && event.state === "shadow") run.shadow = Math.min(run.shadow, t);
      else if (event.kind === "giant" && event.state === "body") run.seen = Math.min(run.seen, t);
      else if (event.kind === "ready") run.ready = Math.min(run.ready, t);
      else if (event.kind === "pull") run.giant = Math.min(run.giant, t);
      else if (event.kind === "swallowed") { run.caught++, (run.first = Math.min(run.first, t)); if (t - (since.get(event.by) ?? t) < 1 || t - (drew.get(event.by) ?? -9) > 2) run.unfair++; }
      else if (event.kind === "burst") run.burst++;
      else if (event.kind === "spat") run.spat++;
      else if (event.kind === "bump") run.bumps++;
      else if (event.kind === "over") run.ended = true;
    }
    if (run.ended) break;
    before = t;
  }
  for (const key of ["food", "even", "large", "hunters", "empty"] as const) run[key] /= Math.max(1, count);
  return Object.assign(run, { long: before, depth: truth.depth, size: truth.size, turns: (10 * run.turns) / Math.max(1, before) });
}

/** The first runs of somebody who learns. */
export const life = (seed: number, runs: number, seconds = 600): Run[] => Array.from({ length: runs }, (_, run) => play(player(learner(run), seed + 100 * run), seed + 1000 * run, seconds, run));

if (import.meta.filename === process.argv[1] && process.argv[2] === "life") {
  // node tests/arena.ts life [lives]: run after run of people who have never seen it.
  const lives = Array.from({ length: Number(process.argv[3] ?? 16) }, (_, i) => life(100 + i, 6)), show = (list: number[]): string => { const all = list.toSorted((a, b) => a - b), at = (part: number): string => (all[Math.floor(part * (all.length - 1))] === Infinity ? "-" : all[Math.floor(part * (all.length - 1))]!.toFixed(0)); return `${at(0.5)} (${at(0.1)}..${at(0.9)})`.padEnd(17); };
  for (let run = 0; run < 6; run++) { const list = lives.map((one) => one[run]!); console.log(`run ${run + 1}: long ${show(list.map((r) => r.long))} first gulp ${show(list.map((r) => r.gulp))} rush ${show(list.map((r) => r.rush))} sock ${show(list.map((r) => r.sock))} caught ${show(list.map((r) => r.first))} giant ${show(list.map((r) => r.giant))} ${list.filter((r) => r.giant < Infinity).length}/${list.length}  had one by now ${lives.filter((one) => one.slice(0, run + 1).some((r) => r.giant < Infinity)).length}  bursts ${(list.reduce((a, r) => a + r.burst, 0) / list.length).toFixed(1)} width ${show(list.map((r) => r.width.at(-1)!))}`); }
} else if (import.meta.filename === process.argv[1]) {
  const [runs = "12", names = "all", seconds = "300"] = process.argv.slice(2);
  const middle = (list: number[]): number => list.toSorted((a, b) => a - b)[list.length >> 1]!, mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length, show = (x: number, digits = 0): string => (x === Infinity ? "-" : x.toFixed(digits));
  const rows: Record<string, Record<string, string>> = {}, widths: Record<string, string> = {};
  for (const name of names === "all" ? Object.keys(HANDS) : names.split(",")) {
    const list = Array.from({ length: Number(runs) }, (_, i) => play(name, 100 + i, Number(seconds))), of = (pick: (run: Run) => number): number => mean(list.map(pick)), at = (pick: (run: Run) => number): number => middle(list.map(pick)), got = (pick: (run: Run) => number): string => `${show(at(pick))}`, minutes = of((run) => run.long) / 60;
    rows[name] = {
      long: show(at((r) => r.long)), ended: `${list.filter((r) => r.ended).length}/${runs}`, "gulp1 (max)": `${show(at((r) => r.gulp), 1)} (${show(Math.max(...list.map((r) => r.gulp)), 1)})`, rush1: got((r) => r.rush), sock1: got((r) => r.sock), "rush|sock (max)": `${show(at((r) => Math.min(r.rush, r.sock)))} (${show(Math.max(...list.map((r) => Math.min(r.rush, r.sock))))})`,
      sees: got((r) => r.seen), caught1: got((r) => r.first), ready: got((r) => r.ready), giant: `${got((r) => r.giant)} ${list.filter((r) => r.giant < Infinity).length}x`,
      "gulps/min": show(of((r) => r.gulps) / minutes), "rush/min": show(of((r) => r.rushes) / minutes, 1), "sock/min": show(of((r) => r.socks) / minutes, 1), "caught/min": show(of((r) => r.caught) / minutes, 1), "burst:spat": `${show(of((r) => r.burst), 1)}:${show(of((r) => r.spat), 1)}`, unfair: show(of((r) => r.unfair), 2), "bumps/min": show(of((r) => r.bumps) / minutes, 1), "turns/10s": show(of((r) => r.turns), 1),
      "food/even/large/hunt": [of((r) => r.food), of((r) => r.even), of((r) => r.large), of((r) => r.hunters)].map((x) => show(x, 1)).join("/"), "touches": show(Math.max(...list.map((r) => r.orbit)), 2), "nothing %": show(100 * of((r) => r.empty)), gap: show(Math.max(...list.map((r) => r.gap)), 1),
    };
    widths[name] = Array.from({ length: 13 }, (_, i) => list.filter((r) => r.width.length > i).map((r) => r.width[i]!)).map((all) => (all.length ? show(middle(all), 1) : "-")).join("  ");
  }
  const keys = Object.keys(Object.values(rows)[0]!), wide = 10;
  console.log(" ".repeat(22) + Object.keys(rows).map((name) => name.padStart(wide)).join(""));
  for (const key of keys) console.log(key.padEnd(22) + Object.values(rows).map((row) => row[key]!.padStart(wide).slice(0, 16)).join(""));
  console.log("\nwidth every 15 s, ten times as much after each giant"), Object.entries(widths).forEach(([name, line]) => console.log(name.padEnd(10) + line));
}
