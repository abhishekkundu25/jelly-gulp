// Whether one gets through a level without knowing its caves, windows and hatches, nor that the great fish has to be bitten from behind: node tests/blind.ts [levels, as in 5,6,8,11] [runs] [names]. A hand that knows them hid for a long time that one does not.
import { pathToFileURL } from "node:url";
import { createRules } from "../src/rules/index.ts";
import type { Solid } from "../src/seas/stands.ts";
import { solidsIn } from "../src/seas/stands.ts";
import { learner, PAGE, player, plays, SKILLS } from "./hands.ts";

export interface Blind { /** Seconds until the great fish was swallowed, or Infinity. */ readonly over: number; /** The longest time in which one swam against something solid without getting anywhere, and where. */ readonly against: number; readonly at: string }
/** One run through a level by somebody who makes straight for what they want. `isTall`: on a phone held upright. */
export function blind(level: number, name: "first" | "clumsy", isTall: boolean, seed: number, seconds = 1800): Blind {
  const { width, height } = PAGE;
  isTall ? plays(390, 844) : plays(1440, 900);
  const depth = level - 1, step = 1 / 60, rules = createRules({ seed, runs: name === "first" ? 0 : 9, aspect: PAGE.width / PAGE.height, kept: { seed, depth, unit: 0.1, time: 0, size: 0.1, width: 1, y: 6, pearls: 3, colour: 1, row: 0, hand: 0 } }), { truth } = rules, handOf = (tries: number) => player(name === "first" ? learner(tries) : SKILLS.clumsy, seed + tries, false, false);
  /** Where one was in the last half of a second. */
  const past = Array.from({ length: 30 }, (): [number, number] => [1e9, 0]);
  let against = 0, now = 0, at = "", near: Solid[] = [], over = Infinity, tries = 0, by = handOf(0), was = truth.phase;
  rules.press();
  for (let i = 0; i < seconds / step; i++) {
    // Whoever has lost begins the level anew, and has learnt a little.
    if (was === "over" && truth.phase !== "over") by = handOf(++tries);
    was = truth.phase;
    const wish = by(rules, step), events = rules.step(step, wish), { you } = truth;
    if (events.some(({ kind }) => kind === "pull")) { over = i * step; break; }
    if (truth.phase !== "running" || truth.inside || you.sockOf) { now = 0; continue; }
    if (i % 15 === 0) near = solidsIn(truth, you.x - 14, you.x + 14);
    const [x, y] = past[i % 30]!, far = wish ? Math.hypot(wish.x, wish.y) : 0;
    past[i % 30] = [you.x, you.y];
    const holds = far > 0.3 && Math.hypot(you.x - x, you.y - y) < 0.25 * you.width && near.find((one) => {
      const dx = Math.max(one.x - one.long, Math.min(one.x + one.long, you.x)) - you.x, dy = Math.max(one.under, Math.min(one.under + one.thick, you.y)) - you.y, off = Math.hypot(dx, dy);
      return off < 0.6 * you.width && (off < 1e-3 || (dx * wish!.x + dy * wish!.y) / (off * far) > 0.3);
    });
    now = holds ? now + step : Math.max(0, now - 3 * step);
    if (holds && now > against) against = now, at = `${holds.kind} at ${you.x.toFixed(1)}, ${you.y.toFixed(1)}`;
  }
  plays(width, height);
  return { over, against, at };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await import("./setup.ts");
  const [levels = "5,6,8,11", runs = "8", names = "first,clumsy"] = process.argv.slice(2);
  for (const level of levels.split(",").map(Number)) for (const name of names.split(",") as ("first" | "clumsy")[]) for (const isTall of [false, true]) {
    const all = Array.from({ length: Number(runs) }, (_, i) => blind(level, name, isTall, i + 1)), worst = all.reduce((a, b) => (b.against > a.against ? b : a));
    console.log(`level ${level} ${name.padEnd(6)} ${isTall ? "phone" : "desk "} through ${all.filter(({ over }) => over < Infinity).length} of ${runs}, against something for ${worst.against.toFixed(1)} s at most (${worst.at || "nothing"}), more than 3 s in ${all.filter(({ against }) => against > 3).length}`);
  }
}
