// Was every catch seen coming, and was there a way out? node tests/fair.ts [runs] [names,...] [seconds]
// A run is played again up to the moment at which somebody who has seen the hunter draw back can act, and then goes one of eight ways.
import type { Rules, Wish } from "../src/contract.ts";
import { createRules } from "../src/rules/index.ts";
import { HANDS, PAGE } from "./hands.ts";

/** Seconds that somebody needs who sees it. */
export const ACTS = 0.45, STEP = 1 / 60;
export interface Catch { readonly time: number; /** Seconds on the screen before, seconds since it began to draw back, and how many of eight ways led out. */ readonly seen: number; readonly drew: number; readonly ways: number; readonly ratio: number }
type Said = readonly [wish: Wish | null, presses: number];

export function catches(name: string, seed: number, seconds: number, options: { readonly runs?: number } = {}): { caught: Catch[]; long: number } {
  const start = (): Rules => createRules({ seed, aspect: PAGE.width / PAGE.height, ...options }), rules = start(), by = HANDS[name]!(seed), said: Said[] = [], caught: Catch[] = [], since = new Map<number, number>(), drew = new Map<number, number>();
  let presses = 0;
  const heard: Rules = { ...rules, press: () => (presses++, rules.press()) }, { truth } = rules;
  for (let i = 0; i < seconds / STEP && truth.phase !== "over"; i++) {
    presses = 0;
    const wish = by(heard, STEP);
    said.push([wish, presses]);
    const events = rules.step(STEP, wish), { view } = truth;
    for (const one of truth.creatures) {
      const isOn = Math.abs(one.x - view.x) < 0.5 * view.wide + 0.3 * one.width && Math.abs(one.y - view.y) < 0.5 * view.tall + 0.3 * one.width;
      if (!isOn) since.delete(one.id); else if (!since.has(one.id)) since.set(one.id, i);
    }
    for (const event of events) if (event.kind === "seen") drew.set(event.id, i);
    else if (event.kind === "swallowed") {
      const from = drew.get(event.by) ?? i, acts = Math.min(i, from + Math.round(ACTS / STEP));
      let ways = 0;
      for (let k = 0; k < 8; k++) {
        const again = start(), goes = { x: Math.cos((k * Math.PI) / 4), y: Math.sin((k * Math.PI) / 4) };
        for (let n = 0; n < acts; n++) { for (let p = said[n]![1]; p > 0; p--) again.press(); again.step(STEP, said[n]![0]); }
        let isOut = true;
        for (let n = acts; n < i + 45 && isOut; n++) isOut = !again.step(STEP, goes).some(({ kind }) => kind === "swallowed");
        ways += isOut ? 1 : 0;
      }
      caught.push({ time: i * STEP, seen: (i - (since.get(event.by) ?? i)) * STEP, drew: (i - from) * STEP, ways, ratio: truth.creatures.find(({ id }) => id === event.by)!.width / truth.you.width });
    }
  }
  return { caught, long: said.length * STEP };
}
if (import.meta.filename === process.argv[1]) {
  const [runs = "8", names = "fresh,beginner,middle,good,greedy,clumsy", seconds = "240"] = process.argv.slice(2);
  for (const name of names.split(",")) {
    const all = Array.from({ length: Number(runs) }, (_, i) => catches(name, 100 + i, Number(seconds))), list = all.flatMap(({ caught }) => caught), minutes = all.reduce((sum, { long }) => sum + long, 0) / 60, at = (pick: (one: Catch) => number, part: number): string => (list.map(pick).sort((a, b) => a - b)[Math.floor(part * list.length)] ?? 0).toFixed(1);
    console.log(name.padEnd(9), `${(list.length / minutes).toFixed(1)} a minute, ${list.length} in all;`, `on the screen before: least ${at((c) => c.seen, 0)}, a tenth under ${at((c) => c.seen, 0.1)}, half under ${at((c) => c.seen, 0.5)} s; under 0.8 s: ${list.filter((c) => c.seen < 0.8).length};`, `drew back ${at((c) => c.drew, 0)} to ${at((c) => c.drew, 0.99)} s before;`, `no way out ${list.filter((c) => !c.ways).length}, one or two ${list.filter((c) => c.ways > 0 && c.ways < 3).length}, middle ${at((c) => c.ways, 0.5)} of 8`);
  }
}
