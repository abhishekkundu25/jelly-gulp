// Whether one gets hold of the great fish without knowing of its tail: node tests/middle.ts [levels, as in 4,6] [runs]. The hand aims at the middle of its body, from wherever it comes, and nothing else.
import { pathToFileURL } from "node:url";
import type { Wish } from "../src/contract.ts";
import { dice, noseX, noseY } from "../src/core.ts";
import { createRules } from "../src/rules/index.ts";
import type { Swimmer } from "../src/rules/world.ts";
import { HANDS, PAGE, plays } from "./hands.ts";

export interface Met { /** Seconds from the first touch until it is in, or Infinity. */ readonly takes: number; /** From where one came: 1 straight from behind, -1 straight at its face. */ readonly from: number }
/** `turns`: whether it draws back after some seconds without anything happening, and tries again, as somebody who is not a machine does. */
export function middle(level: number, seed: number, turns: boolean, isTall = false, longest = 60): Met | null {
  const { width, height } = PAGE;
  isTall ? plays(390, 844) : plays(1440, 900);
  const depth = level - 1, step = 1 / 60, rules = createRules({ seed, runs: 9, aspect: PAGE.width / PAGE.height, kept: { seed, depth, unit: 0.1, time: 0, size: 0.1, width: 1.3, y: 7, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, you = truth.you as unknown as Swimmer & { full: number; sockOf: number; safe: number }, by = HANDS.good!(seed), random = dice(seed + 5);
  plays(width, height);
  rules.press();
  let great: Swimmer | undefined, isPut = false, touched = -1, from = 0, offX = 0, offY = 0, next = 0, away = 0, wish: Wish | null = null;
  for (let time = 0, begun = 0; time < 300; time += step) {
    great = (truth.creatures as Swimmer[]).find(({ id }) => id === truth.giant.id);
    const rests = !!great && truth.giant.state === "rests" && truth.giant.since > 4 && Math.hypot(great.vx, great.vy) < 0.6;
    if (truth.phase === "running" && !truth.inside) you.full = Math.max(you.full, Math.min(truth.sea.giant.width / 1.62, 1.002 * you.full)), Object.assign(you, { pearls: 3 });
    // From any side, as far away as one sees it for the first time: where there is water. It is in the picture before, or it would turn round.
    if (rests && !isPut && !you.sockOf && !truth.inside && Math.abs(great!.x - truth.view.x) < 0.5 * truth.view.wide + 0.5 * great!.width && Math.abs(great!.y - truth.view.y) < 0.5 * truth.view.tall) {
      isPut = true, begun = time;
      for (let i = 0; i < 40; i++) { const angle = 2 * Math.PI * random(), x = great!.x + 7 * Math.cos(angle), y = great!.y + 7 * Math.sin(angle); if (y < 1.5 || y > truth.tall - 1.5) continue; Object.assign(you, { x, y, vx: 0, vy: 0 }), from = (-Math.cos(angle) * noseX(great!) - Math.sin(angle) * noseY(great!)); break; }
    }
    if (isPut && great) {
      you.safe = Math.max(you.safe, 1);
      if ((next -= step) <= 0) {
        // Twice a second and more the hand looks again, and hits it only roughly.
        next = 0.25 + 0.3 * random(), offX = (random() - 0.5) * 0.35 * great.width, offY = (random() - 0.5) * 0.35 * great.width;
        if (turns && touched >= 0 && time - touched - away > 5) away = time - touched, next = 0.9, offX = 5 * (random() - 0.5), offY = 6 * (great.y > 0.6 * truth.tall ? -1 : 1);
      }
      const x = great.x + offX - you.x, y = great.y + offY - you.y, far = Math.hypot(x, y) || 1e-6, much = Math.min(1, far / 1.2);
      wish = { x: (x / far) * much, y: (y / far) * much };
      const along = Math.max(-great.half * great.width, Math.min(0.5 * great.width, (you.x - great.x) * noseX(great) + (you.y - great.y) * noseY(great)));
      if (touched < 0 && Math.hypot(you.x - great.x - along * noseX(great), you.y - great.y - along * noseY(great)) < 0.5 * you.width + 0.42 * great.width) touched = time;
      if (time - begun > longest + 20 || (touched >= 0 && time - touched > longest)) return { takes: Infinity, from };
    } else if (rests && Math.hypot(great!.x - you.x, great!.y - you.y) < 40) {
      const x = great!.x - you.x, y = great!.y - you.y, far = Math.hypot(x, y);
      wish = far > 8 ? { x: x / far, y: y / far } : null, you.safe = Math.max(you.safe, 1);
    } else wish = by(rules, step);
    if (truth.inside && Math.round(time * 60) % 9 === 0) rules.press();
    if (rules.step(step, wish).some(({ kind }) => kind === "pull")) return isPut ? { takes: touched < 0 ? 0 : time - touched, from } : null;
  }
  return null;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await import("./setup.ts");
  const [levels = "1,2,3,4,5,6,7,8,9,10,11,12", runs = "24"] = process.argv.slice(2);
  for (const level of levels.split(",").map(Number)) for (const turns of [false, true]) {
    const all = Array.from({ length: Number(runs) }, (_, i) => middle(level, i + 1, turns, i % 2 === 1)).filter((one) => one !== null), told = (some: readonly Met[]): string => { const took = some.map(({ takes }) => takes).sort((a, b) => a - b), at = (part: number): string => (took[Math.floor(part * (took.length - 1))] ?? NaN).toFixed(1); return `${String(took.filter((one) => one < Infinity).length).padStart(2)} of ${String(took.length).padStart(2)}, middle ${at(0.5).padStart(8)}, 9 of 10 ${at(0.9).padStart(8)}`; };
    console.log(`level ${String(level).padStart(2)} ${turns ? "tries again" : "stubborn   "} from behind or beside: ${told(all.filter(({ from }) => from > -0.3))} | from its face: ${told(all.filter(({ from }) => from <= -0.3))}`);
  }
}
