// A whole first run of somebody who has never seen the game: node tests/newcomer.ts [seeds] [blind|curious] [from]. How many finds came, how many were in the picture, for how long, how near he got,
// and how many he found. `blind` knows nothing of finds and only plays. `curious` swims to six of ten things that look unlike all else, for a few seconds, as to anything new, and knows no trick.
import { LIST } from "../src/finds/list.ts";
import { read } from "../src/finds/keep.ts";
import { createWatch } from "../src/finds/watch.ts";
import { createRules } from "../src/rules/index.ts";
import { fetchAll, finds } from "./finds.ts";
import { learner, PAGE, player } from "./hands.ts";

const LOOKS = 5, NOTICES = 0.6;
export interface Newcomer { readonly came: number; readonly met: readonly string[]; readonly found: readonly string[]; readonly levels: number; readonly minutes: number; readonly lost: number; readonly seen: number }
export function newcomer(seed: number, isCurious: boolean, seconds = 2700): Newcomer {
  const rules = createRules({ seed, runs: 0, aspect: PAGE.width / PAGE.height, open: 12 }), { truth } = rules, kept = read(null), watch = createWatch({ kept, rules, get: (id) => finds.get(id), isFirst: true });
  let lost = 0, by = player(learner(0), seed), was: unknown = null, looks = 0, notices = false, n = 0, time = 0, wasPhase = "", seen = 0;
  const came = new Set<string>(), met = new Set<string>();
  for (; time < seconds; time += 1 / 60) {
    const usual = by(rules, 1 / 60), now = watch.now, { you } = truth;
    if (now && now.play !== was) was = now.play, looks = LOOKS, notices = ((seed * 0.618 + 0.377 * n++) % 1) < NOTICES;
    let wish = usual;
    // To where it glints, slower when one is there, as with anything that one does not know. Not while somebody hunts one.
    if (isCurious && notices && now && now.shown > 0.8 && now.since < 0 && looks > 0 && !truth.inside && truth.phase === "running" && !truth.creatures.some(({ mood, x, y }) => (mood === "winds" || mood === "rushes") && Math.hypot(x - you.x, y - you.y) < 6)) {
      looks -= (1 / 60) * (now.play.part > 0.02 ? 0.4 : 1);
      const dx = now.play.x - you.x, dy = now.play.y - you.y, far = Math.hypot(dx, dy) || 1, much = Math.min(1, Math.max(0, (far - 0.3 * you.width) / 1.5));
      wish = { x: (dx / far) * much, y: (dy / far) * much };
    }
    if (now && now.shown > 0) seen += 1 / 60;
    const events = rules.step(1 / 60, wish);
    for (const event of watch.step(1 / 60, truth, events)) if (event.kind === "find" && event.state === "comes") met.add(event.id);
    for (const id of watch.coming) came.add(id);
    if (truth.phase !== wasPhase) { if (wasPhase === "over") lost++, by = player(learner(lost), seed + lost); wasPhase = truth.phase; }
    if (events.some(({ kind }) => kind === "won") || truth.depth >= 12 || truth.phase === "rests") break;
  }
  return { came: came.size, met: [...met], found: [...kept.found], levels: truth.depth + 1, minutes: time / 60, lost, seen };
}
if (import.meta.filename === process.argv[1]) {
  const [many = "3", how = "blind", from = "1"] = process.argv.slice(2);
  await fetchAll();
  for (let seed = Number(from); seed < Number(from) + Number(many); seed++) { const run = newcomer(seed, how === "curious"); console.log(`${how} ${seed}: came ${run.came}, met ${run.met.length}, found ${run.found.length} of ${LIST.filter(({ load }) => load).length}; level ${run.levels} after ${run.minutes.toFixed(0)} min, ${run.lost} lost; in the picture ${run.seen.toFixed(0)} s; found ${run.found.join(", ") || "none"}; missed ${run.met.filter((id) => !run.found.includes(id)).join(", ")}`); }
}
