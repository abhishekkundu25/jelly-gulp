// The places of a sea by hands of code: node tests/places.ts [runs] [names,...], and DEPTH=1 for the second sea. Who is on the screen in each, how long one is there, what one finds to eat, how often one is caught.
import { createRules } from "../src/rules/index.ts";
import { HANDS, learner, PAGE, player, plays } from "./hands.ts";

export interface Stay { readonly id: string; seconds: number; caught: number; early: number; gap: number; snaps: number; rushes: number; /** How much of what you have grown came from behind, and in all, by area. */ behind: number; grown: number; socks: number; chases: number; food: number; kinds: Map<string, number>; past: number; reached: number }
/** One run through the first sea: how long somebody was at each place and what was there. */
export function stays(name: string, seed: number, seconds = 400, depth = 0): { readonly places: Stay[]; readonly giant: number; /** Seconds from the moment at which the great fish fits until it is swallowed. */ readonly finds: number; readonly ended: boolean } {
  const rules = createRules({ seed, runs: name === "first" ? 0 : 9, aspect: PAGE.width / PAGE.height, ...(depth && { kept: { seed, depth, unit: 0.1, time: 0, size: 0.1, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }) }), by = name === "first" ? player(learner(0), seed) : HANDS[name]!(seed), { truth } = rules, step = 1 / 60;
  const places = truth.sea.places.map(({ id }): Stay => ({ id, seconds: 0, caught: 0, early: 0, gap: 0, snaps: 0, rushes: 0, behind: 0, grown: 0, socks: 0, chases: 0, food: 0, kinds: new Map(), past: 0, reached: Infinity }));
  let hungry = 0, ready = Infinity, giant = Infinity, isOver = false;
  places[0]!.reached = 0;
  const chased = new Set<string>();
  for (let time = 0; time < seconds && giant === Infinity && !isOver; time += step) {
    const full = () => (truth.you as unknown as { full: number }).full, before = full() ** 2, events = rules.step(step, by(rules, step)), { view, creatures, you } = truth, at = places[truth.place]!, seen = creatures.filter((one) => !one.heldBy && Math.abs(one.x - view.x) < 0.5 * view.wide && Math.abs(one.y - view.y) < 0.5 * view.tall);
    if (truth.phase === "running" && !truth.inside) {
      at.seconds += step;
      const food = seen.filter((one) => one.fit === "food" && one.width > 0.2 * you.width).length;
      at.food += food * step, hungry = food ? 0 : hungry + step, at.gap = Math.max(at.gap, hungry);
      for (const kind of new Set(seen.map(({ kind }) => kind))) at.kinds.set(kind, (at.kinds.get(kind) ?? 0) + step);
      const own = new Set(truth.sea.places[truth.place]!.lives.map(({ kind }) => kind));
      if (seen.some(({ id, kind }) => !own.has(kind) && id !== truth.giant.id)) at.past += step;
      for (const one of creatures as readonly (typeof creatures[number] & { prey?: number })[]) if (one.prey && seen.includes(one) && !chased.has(`${one.id} ${one.prey}`)) chased.add(`${one.id} ${one.prey}`), at.chases++;
    }
    const more = Math.max(0, full() ** 2 - before), isSock = events.some((event) => event.kind === "sock" && event.state === "done");
    if (more < 1) at.grown += more, isSock && (at.socks++, (at.behind += more));
    for (const event of events) {
      if (event.kind === "cross") places[event.to]!.reached = truth.time;
      else if (event.kind === "swallowed") at.caught++, truth.time < 120 && truth.place === 0 && at.early++;
      else if (event.kind === "takes") at.snaps++;
      else if (event.kind === "seen") at.rushes++;
      else if (event.kind === "ready") ready = truth.time;
      else if (event.kind === "pull") giant = truth.time;
      else if (event.kind === "over") isOver = true;
    }
  }
  return { places, giant, finds: giant - ready, ended: isOver };
}
if (import.meta.filename === process.argv[1]) {
  await import("./setup.ts");
  // SIZE=390x844 is a phone.
  const [wide, high] = (process.env["SIZE"] ?? "1440x900").split("x").map(Number);
  plays(wide!, high!);
  const [runs = "12", names = "good,middle,beginner,first"] = process.argv.slice(2), middle = (all: number[]): number => all.toSorted((a, b) => a - b)[all.length >> 1]!;
  for (const name of names.split(",")) {
    const all = Array.from({ length: Number(runs) }, (_, i) => stays(name, 100 + i, 400, Number(process.env["DEPTH"] ?? 0)));
    console.log(`\n${name}: giant after ${middle(all.map(({ giant }) => giant)).toFixed(0)} s (from "it fits" ${middle(all.map(({ finds }) => finds)).toFixed(0)}, at most ${Math.max(...all.filter(({ giant }) => giant < Infinity).map(({ finds }) => finds)).toFixed(0)}), ${all.filter(({ giant }) => giant < Infinity).length} of ${runs}, ${all.filter(({ ended }) => ended).length} over before`);
    for (const [n, { id }] of all[0]!.places.entries()) {
      const list = all.map(({ places }) => places[n]!).filter(({ seconds }) => seconds > 0), sum = (pick: (one: Stay) => number): number => list.reduce((s, one) => s + pick(one), 0), seconds = sum((one) => one.seconds), kinds = new Map<string, number>();
      for (const one of list) for (const [kind, much] of one.kinds) kinds.set(kind, (kinds.get(kind) ?? 0) + much);
      console.log(`  ${id.padEnd(7)} from ${middle(list.map(({ reached }) => reached)).toFixed(0).padStart(3)} s, ${middle(list.map((one) => one.seconds)).toFixed(0).padStart(3)} s long; caught ${((60 * sum((one) => one.caught)) / seconds).toFixed(2)}/min${n ? "" : ` (most in the first two minutes ${Math.max(...list.map(({ early }) => early))})`}; food ${(sum((one) => one.food) / seconds).toFixed(1)}, never longer without than ${Math.max(...list.map(({ gap }) => gap)).toFixed(1)} s; from behind ${((60 * sum((one) => one.socks)) / seconds).toFixed(1)}/min, ${((100 * sum((one) => one.behind)) / sum((one) => one.grown)).toFixed(0)}% of the growth; others hunt ${((60 * sum((one) => one.chases)) / seconds).toFixed(1)}/min, rushes at you ${((60 * sum((one) => one.rushes)) / seconds).toFixed(1)}/min, get one ${((60 * sum((one) => one.snaps)) / seconds).toFixed(1)}/min; on the screen: ${[...kinds].sort((a, b) => b[1] - a[1]).map(([kind, much]) => `${kind} ${((100 * much) / seconds).toFixed(0)}%`).join(", ")}; of an earlier place ${((100 * sum((one) => one.past)) / seconds).toFixed(0)}%`);
    }
  }
}
