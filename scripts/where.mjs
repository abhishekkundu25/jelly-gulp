// Where the rules say that you are, and where the solver has you: node scripts/where.mjs [hand] [seed] [from] [to]
import { rolldown } from "rolldown";
import { chromium } from "./silent.mjs";
const [skill = "good", seed = "7", from = "94", to = "101"] = process.argv.slice(2);
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${process.env.URL ?? "http://localhost:5291/"}?still&seed=${seed}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code });
console.log(await page.evaluate(([skill, seed, from, to]) => {
  const { rules, step, bodies } = window.gulp, by = window.hands.HANDS[skill](seed), lines = [], wide = 128;
  for (let time = 0, i = 0; time < to; time += 1 / 60) {
    const events = step(1 / 60, by(rules, 1 / 60)), { you, view, phase } = rules.truth;
    if (time < from || (i++ % 15 && !events.some(({ kind }) => ["pull", "arrived", "sock"].includes(kind)))) continue;
    const { row } = bodies.solved.get(you.id), first = row * wide * (bodies.rows.length / 8 / wide), x = [], y = [];
    for (let k = 0; k < 32; k++) x.push(bodies.rows[first + 4 * k]), y.push(bodies.rows[first + 4 * k + 1]);
    lines.push(`${time.toFixed(2)} ${phase} ${events.map(({ kind }) => kind).join()} view ${view.wide.toFixed(0)}x${view.tall.toFixed(0)}  you ${you.width.toFixed(1)} at ${(you.x - view.x).toFixed(1)},${(you.y - view.y).toFixed(1)}  body ${bodies.rows[first + 3].toFixed(1)} from ${x[0].toFixed(1)},${y[0].toFixed(1)} to ${x[31].toFixed(1)},${y[31].toFixed(1)}`);
  }
  return lines.join("\n");
}, [skill, Number(seed), Number(from), Number(to)])), await browser.close();
