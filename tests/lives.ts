// How often one is caught, and how often a level begins anew, in whole runs from the first level to the end: node tests/lives.ts [hands] [runs] [levels, how many]. `first` learns from run to run as somebody new does, `blind` is the
// same without knowing walls or tails, and `clumsy-blind` as well.
import { pathToFileURL } from "node:url";
import { createRules } from "../src/rules/index.ts";
import { HANDS, learner, PAGE, player, plays, SKILLS, type HandOf } from "./hands.ts";

export interface Lives { /** For each level: how often one was caught, how often it was begun anew, and seconds in it. */ readonly caught: readonly number[]; readonly anew: readonly number[]; readonly seconds: readonly number[]; readonly isOver: boolean }
const LEVELS = 12, STEP = 1 / 60;
const handOf = (name: string, seed: number, tries: number): HandOf => (name === "first" || name === "blind" ? player(learner(tries), seed + tries, name === "first", name === "first") : name === "clumsy-blind" ? player(SKILLS.clumsy, seed, false, false) : HANDS[name]!(seed));
export function lives(name: string, seed: number, isTall: boolean, levels = LEVELS, longest = 4500): Lives {
  const { width, height } = PAGE;
  isTall ? plays(390, 844) : plays(1440, 900);
  const isNew = name === "first" || name === "blind", rules = createRules({ seed, runs: isNew ? 0 : 9, aspect: PAGE.width / PAGE.height }), { truth } = rules, caught = Array<number>(levels).fill(0), anew = Array<number>(levels).fill(0), seconds = Array<number>(levels).fill(0);
  let tries = 0, by = handOf(name, seed, 0), was = truth.phase;
  for (let time = 0; time < longest && truth.depth < levels && truth.phase !== "rests"; time += STEP) {
    seconds[truth.depth]! += STEP;
    for (const { kind } of rules.step(STEP, by(rules, STEP))) if (kind === "spat") caught[truth.depth]!++; else if (kind === "over") anew[truth.depth]!++;
    if (was === "over" && truth.phase !== "over" && isNew) by = handOf(name, seed, ++tries);
    was = truth.phase;
  }
  plays(width, height);
  return { caught, anew, seconds, isOver: truth.depth >= levels || (truth.phase as string) === "rests" };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await import("./setup.ts");
  const [names = "good,middle,first,blind,clumsy,clumsy-blind", runs = "24", levels = "12"] = process.argv.slice(2), many = Number(levels), sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0), at = (list: readonly number[], part: number): number => list.toSorted((a, b) => a - b)[Math.floor(part * (list.length - 1))]!;
  for (const name of names.split(",")) {
    const all = Array.from({ length: Number(runs) }, (_, i) => lives(name, i + 1, i % 2 === 1, many)), anew = all.map((one) => sum(one.anew)), each = (of: "caught" | "anew"): string => Array.from({ length: many }, (_, n) => (sum(all.map((one) => one[of][n]!)) / all.length).toFixed(1)).join(" ");
    console.log(`${name.padEnd(12)} to the end ${all.filter(({ isOver }) => isOver).length}/${all.length} in ${(at(all.map((one) => sum(one.seconds)), 0.5) / 60).toFixed(0)} min | caught ${at(all.map((one) => sum(one.caught)), 0.5)} | begun anew ${at(anew, 0.5)} (${at(anew, 0.1)} to ${at(anew, 0.9)}, most ${Math.max(...anew)}), in one level at most ${Math.max(...all.flatMap((one) => one.anew))}\n  caught ${each("caught")}\n  anew   ${each("anew")}`);
  }
}
