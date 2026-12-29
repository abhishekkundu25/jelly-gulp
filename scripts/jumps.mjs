// How far the outline jumps from one picture to the next, in hundredths of the width, beside how the whole body moves and turns:
// node scripts/jumps.mjs <play> [seconds] [jelly]. All of it, and what the flesh alone adds. No picture should go over 4.
import { chromium } from "./silent.mjs";
const [play = "turn", seconds = "4", jelly = "0.5"] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 600, height: 400 } });
page.on("pageerror", (error) => console.log("ERROR", String(error))), await page.routeWebSocket(/.*/, () => {});
await page.goto(`${process.env.URL ?? "http://localhost:5292/bench/"}?still&jelly=${jelly}&play=${play}`), await page.waitForFunction(() => window.bench, null, { timeout: 20000 });
const found = await page.evaluate((seconds) => {
  const { flesh, solved, rows } = bench.bodies, { you } = bench.truth, all = [], alone = [], old = [];
  let was = null, wasAlone = null, wasOld = null;
  for (let n = 0; n < seconds * 60; n++) {
    bench.step(1 / 60);
    const row = solved.get(you.id)?.row ?? 0, w = you.width, now = [], only = [], before = [], wide = 4 * 32, first = row * 16 * wide, at = 4 * 32 * 13 * row;
    // Places on the skin in the frame of its middle: how high they stand over the spine there, with what the flesh does.
    for (let i = 1; i < 20; i++) for (let k = 0; k < 12; k++) { const a = first + 4 * i + (4 + k) * wide, p = at + 4 * (32 * (k + 1) + i), c = at + 4 * i; now.push(rows[a] + Math.hypot(flesh.out[p] - flesh.out[c], flesh.out[p + 1] - flesh.out[c + 1]) / w); before.push(rows[a]), only.push([flesh.out[p] / w, flesh.out[p + 1] / w]); }
    if (was) old.push(100 * Math.max(...before.map((v, i) => Math.abs(v - wasOld[i])))), all.push(100 * Math.max(...now.map((v, i) => Math.abs(v - was[i])))), alone.push(100 * Math.max(...only.map((v, i) => Math.hypot(v[0] - wasAlone[i][0], v[1] - wasAlone[i][1]))));
    was = now, wasAlone = only, wasOld = before;
  }
  return { all, alone, old };
}, Number(seconds));
const tell = (name, list) => { const sorted = [...list].sort((a, b) => a - b); console.log(play, name, "middle", sorted[sorted.length >> 1].toFixed(1), "95 of 100", sorted[Math.floor(0.95 * sorted.length)].toFixed(1), "most", sorted.at(-1).toFixed(1), "over 4:", list.filter((v) => v > 4).length, "of", list.length, "at", list.map((v, i) => [v, i]).filter(([v]) => v > 4).slice(0, 14).map(([v, i]) => `${(i / 60).toFixed(2)}:${v.toFixed(0)}`).join(" ")); };
tell("skin", found.all), tell("spine's own skin", found.old), tell("flesh", found.alone);
await browser.close();
