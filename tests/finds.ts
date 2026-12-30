// What hands of code meet and find: node tests/finds.ts [runs] [hand,...]. For each find: how often it is in the picture when it comes, how often it is found by somebody who
// sees every second one, how long that takes, and how often one is swallowed meanwhile. Each level by itself.
import { pathToFileURL } from "node:url";
import { read, visitOf } from "../src/finds/keep.ts";
import { LIST } from "../src/finds/list.ts";
import { createWatch } from "../src/finds/watch.ts";
import type { Find } from "../src/finds/find.ts";
import { createRules } from "../src/rules/index.ts";
import { finder } from "./finders.ts";
import { HANDS, PAGE } from "./hands.ts";

export const finds = new Map<string, Find>();
export const fetchAll = async (): Promise<void> => { for (const { id, load } of LIST) if (load && !finds.has(id)) finds.set(id, (await load()).find); };
export interface Told { readonly comes: number; readonly met: number; readonly found: number; readonly after: number; readonly takes: number; readonly caught: number; readonly long: number }
/** One level with one find in it, until its great fish is swallowed. `sees`: how likely somebody notices it and goes for it, 1 in the tests of what is possible. */
export function visit(id: string, name: string, seed: number, sees = 1, seconds = 260): Told {
  const { level } = LIST.find((one) => one.id === id)!, rules = createRules({ seed, aspect: PAGE.width / PAGE.height, ...(level && { open: 12, kept: { seed, depth: level, unit: 0.1, time: 0, size: 0.1, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }) }), { truth } = rules, kept = read(null);
  kept.visit = { of: visitOf(truth.sea.seed, level), ids: sees < 0 ? [] : [id] };
  // Somebody who has found some already: nothing is made easier for him.
  kept.found.push(...LIST.filter((one) => one.id !== id).slice(0, 8).map((one) => one.id));
  const watch = createWatch({ kept, rules, get: (id) => finds.get(id) }), hand = sees > 0 ? finder(name, seed, () => watch.now, () => (seed * 0.618) % 1 < sees) : HANDS[name]!(seed), told = { comes: 0, met: 0, found: 0, after: 0, takes: 0, caught: 0, long: 0 };
  let was: unknown = null, seen = 0;
  for (let time = 0; time < seconds; time += 1 / 60) {
    const events = rules.step(1 / 60, hand(rules, 1 / 60)), more = watch.step(1 / 60, truth, events);
    if (watch.now && watch.now.play !== was) told.comes++, was = watch.now.play;
    for (const { kind } of events) if (kind === "swallowed") told.caught++; else if (kind === "pull") return { ...told, long: time };
    for (const event of more) if (event.kind === "find") { if (event.state === "comes") told.met = 1, seen = time; else if (!told.found) told.found = 1, told.after = time, told.takes = time - seen; }
  }
  return { ...told, long: seconds };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [runs = "10", name = "middle", ids = LIST.filter(({ load }) => load).map(({ id }) => id).join(",")] = process.argv.slice(2), middle = (all: readonly number[]): number => all.toSorted((a, b) => a - b)[all.length >> 1] ?? NaN, usual = new Map<number, Told[]>();
  await import("./setup.ts"), await fetchAll();
  for (const id of ids.split(",")) {
    const { level } = LIST.find((one) => one.id === id)!, seeds = Array.from({ length: Number(runs) }, (_, i) => 100 + i), all = seeds.map((seed) => visit(id, name, seed));
    if (!usual.has(level)) usual.set(level, seeds.map((seed) => visit(id, name, seed, -1)));
    const none = usual.get(level)!, sum = (list: readonly Told[], key: keyof Told): number => list.reduce((s, one) => s + one[key], 0), found = all.filter((one) => one.found), blind = seeds.map((seed) => visit(id, name, seed, 0));
    console.log(`${id.padEnd(14)} ${name.padEnd(9)} comes ${(sum(all, "comes") / all.length).toFixed(1)} times, met ${sum(all, "met")} of ${runs}, found ${sum(all, "found")}, after ${middle(found.map(({ after }) => after)).toFixed(0)} s, from seen to found ${middle(found.map(({ takes }) => takes)).toFixed(1)} s (most ${Math.max(0, ...found.map(({ takes }) => takes)).toFixed(0)}); caught ${(sum(all, "caught") / all.length).toFixed(2)}, found without looking ${sum(blind, "found")}; without it ${(sum(none, "caught") / none.length).toFixed(2)}; level ${middle(all.map(({ long }) => long)).toFixed(0)} s, without ${middle(none.map(({ long }) => long)).toFixed(0)} s`);
  }
}
