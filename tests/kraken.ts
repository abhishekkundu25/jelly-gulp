// The last fight, played by the hands of code: node tests/kraken.ts [hands,...] [runs] [--log]. From where it begins until the kraken is swallowed.
import type { GameEvent, Kept, Rules } from "../src/contract.ts";
import { createRules } from "../src/rules/index.ts";
import { SEAS } from "../src/seas/index.ts";
import { smooth } from "../src/core.ts";
import { HANDS, PAGE, type HandOf } from "./hands.ts";

export const DEPTH = SEAS.length - 1;
export const keptAt = (seed: number, width = 1.38): Kept => ({ seed, depth: DEPTH, unit: 40, time: 0, size: 40 * width, width, y: 9, pearls: 3, colour: 1, row: 0, hand: 0 });
export interface Fight {
  /** Seconds until the first arm comes in, the last one is bitten off, and the kraken is swallowed. Infinity: never. */ readonly first: number; readonly fought: number; readonly won: number;
  readonly bites: number; readonly misses: number; readonly caught: number; readonly spat: number; readonly lost: number;
  /** Each grab: seconds for which its tip had been rolled up, and for which one had seen it. And the least that a root was away from the picture. */ readonly grabs: readonly { readonly rolled: number; readonly shown: number }[]; readonly root: number; readonly gulps: number;
  /** The least part of the curl that was in the picture while an arm had rolled it up, for each time. */ readonly curls: readonly number[]; /** Seconds from when an arm comes until it reaches, and how many went without having reached. */ readonly comes: readonly number[]; readonly gone: number;
}
/** How much of the rolled up tip of an arm one sees, 0 to 1. The same line as in `rolls` of swims.glsl, with the numbers of looks/deep/arm.ts. */
export function curlOf({ x, y, width, half, heading, part = 0 }: { x: number; y: number; width: number; half: number; heading: number; part?: number }, { x: vx, y: vy, wide, tall }: Rules["truth"]["view"]): number {
  const much = 0.3 + 0.7 * smooth(0, 0.7, part), from = 0.523 * half, long = half - from, N = 40;
  let px = from, py = 0, all = 0, seen = 0;
  for (let i = 0; i < N; i++) {
    const a = much * 8.2 * ((i + 0.5) / N) ** 1.6;
    px += (long / N) * Math.cos(a), py += (long / N) * Math.sin(a);
    if (a < 0.6) continue;
    const sx = x + width * (px * Math.cos(heading) - py * Math.sin(heading)) - vx, sy = y + width * (px * Math.sin(heading) + py * Math.cos(heading)) - vy;
    all++, Math.abs(sx) < 0.5 * wide && Math.abs(sy) < 0.5 * tall && seen++;
  }
  return seen / all;
}
export function fight(by: HandOf, seed: number, seconds = 300, tells: (time: number, event: GameEvent, rules: Rules) => void = () => {}, aspect = PAGE.width / PAGE.height, width?: number): Fight {
  const rules = createRules({ seed, aspect, runs: 9, kept: keptAt(seed, width) }), { truth } = rules, dt = 1 / 60, told = { first: Infinity, fought: Infinity, won: Infinity, bites: 0, misses: 0, caught: 0, spat: 0, lost: 0, grabs: [] as { rolled: number; shown: number }[], root: Infinity, gulps: 0, curls: [] as number[], comes: [] as number[], gone: 0 };
  let rolled = 0, shown = 0, curl = 1, came = -1;
  rules.press();
  for (let time = 0; time < seconds; time += dt) {
    const events = rules.step(dt, by(rules, dt)), arm = truth.creatures.find(({ kind }) => kind === "arm") as { x: number; y: number; width: number; half: number; heading: number; mood: string; shown: number; part: number } | undefined, { view } = truth;
    if (arm) {
      const x = arm.x - arm.half * arm.width * Math.cos(arm.heading) - view.x, y = arm.y - arm.half * arm.width * Math.sin(arm.heading) - view.y;
      told.root = Math.min(told.root, Math.max(Math.abs(x) - 0.5 * view.wide, Math.abs(y) - 0.5 * view.tall)), (rolled = arm.mood === "winds" ? rolled + dt : arm.mood === "swims" ? 0 : rolled), (shown = arm.shown);
    }
    if (arm?.mood === "winds" && arm.part > 0.45) curl = Math.min(curl, curlOf(arm, view));
    for (const event of events) {
      tells(time, event, rules);
      if (event.kind === "arm") {
        if (event.state === "comes") came >= 0 && told.gone++, (came = time), (curl = 1);
        else if (event.state === "reaches") told.comes.push(time - came), told.curls.push(curl), (came = -1);
        if (event.state === "comes") told.first = Math.min(told.first, time);
        else if (event.state === "misses") told.misses++;
        else if (event.state === "holds") told.grabs.push({ rolled, shown });
        else if (event.state === "bitten") told.bites++, event.left || (told.fought = Math.min(told.fought, time));
      } else if (event.kind === "swallowed") told.caught++; else if (event.kind === "spat") told.spat++; else if (event.kind === "over") told.lost++; else if (event.kind === "gulp") told.gulps++;
      else if (event.kind === "won") return { ...told, won: time };
    }
  }
  return told;
}
if (import.meta.filename === process.argv[1]) {
  const [names = "fresh,beginner,middle,good,clumsy", runs = "10"] = process.argv.slice(2).filter((one) => !one.startsWith("--")), at = (list: number[], part: number): string => { const v = list.toSorted((a, b) => a - b)[Math.floor(part * (list.length - 1))]!; return v === Infinity ? "  -" : v.toFixed(0).padStart(3); };
  for (const name of names.split(",")) {
    const all = Array.from({ length: Number(runs) }, (_, i) => fight(HANDS[name]!(50 + i), 50 + i, 300, process.argv.includes("--log") ? (time, event, { truth }) => { if (!["gulp", "sip", "press", "dash", "bump", "takes"].includes(event.kind)) console.log(time.toFixed(1).padStart(6), truth.you.width.toFixed(2), JSON.stringify(event).slice(0, 110)); } : undefined, Number(process.env["ASPECT"] ?? PAGE.width / PAGE.height))), sum = (pick: (one: Fight) => number): string => (all.reduce((a, one) => a + pick(one), 0) / all.length).toFixed(1);
    console.log(`${name.padEnd(9)} first arm ${at(all.map(({ first }) => first), 0.5)} s, last bite ${at(all.map((one) => one.fought), 0.1)} ${at(all.map((one) => one.fought), 0.5)} ${at(all.map((one) => one.fought), 0.9)} s, won ${all.filter(({ won }) => won < Infinity).length}/${runs} at ${at(all.map(({ won }) => won), 0.5)} s; bites ${sum((one) => one.bites)} of ${sum((one) => one.misses)} misses, caught ${sum((one) => one.caught)}, spat ${sum((one) => one.spat)}, lost all ${sum((one) => one.lost)}, gulps ${sum((one) => one.gulps)}; root at least ${Math.min(...all.map(({ root }) => root)).toFixed(1)} outside; rolled at least ${Math.min(9, ...all.flatMap(({ grabs }) => grabs.map(({ rolled }) => rolled))).toFixed(2)}, seen ${Math.min(9, ...all.flatMap(({ grabs }) => grabs.map(({ shown }) => shown))).toFixed(2)} s; curl seen at least ${Math.min(...all.flatMap(({ curls }) => curls)).toFixed(2)}, usually ${all.flatMap(({ curls }) => curls).toSorted((a, b) => a - b)[Math.floor(0.1 * all.flatMap(({ curls }) => curls).length)]!.toFixed(2)}; reaches after ${Math.max(...all.flatMap(({ comes }) => comes)).toFixed(1)} s at most, ${sum((one) => one.gone)} gone without`);
  }
}
