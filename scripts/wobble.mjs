// How far the flesh is off its spine, in hundredths of the width: node scripts/wobble.mjs <play> [seconds] [every ms]. Largest place on the skin, and the middle over all.
import { chromium } from "./silent.mjs";
const [play = "turn", seconds = "3", every = "100"] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 600, height: 400 } });
page.on("pageerror", (error) => console.log("ERROR", String(error))), await page.routeWebSocket(/.*/, () => {});
await page.goto(`${process.env.URL ?? "http://localhost:5292/bench/"}?still&jelly=1&play=${play}`), await page.waitForFunction(() => window.bench, null, { timeout: 20000 });
const rows = await page.evaluate(([seconds, every]) => {
  const all = [], { flesh, solved } = bench.bodies, { you } = bench.truth;
  let most = 0, cost = 0, count = 0;
  for (let n = 0; n < seconds * 60; n++) {
    cost += bench.step(1 / 60), count++;
    const at = 4 * 32 * 13 * (solved.get(you.id)?.row ?? 0);
    let sum = 0, far = 0;
    for (let i = 0; i < 24; i++) for (let k = 1; k < 13; k++) { const a = at + 4 * (32 * k + i), d = Math.hypot(flesh.out[a], flesh.out[a + 1]); sum += d, far = Math.max(far, d); }
    most = Math.max(most, far);
    if ((n + 1) % Math.round(every * 0.06) === 0) all.push([((n + 1) / 60).toFixed(2), (100 * most / you.width).toFixed(1), (100 * sum / 288 / you.width).toFixed(1)]), most = 0;
  }
  return { all, cost: cost / count };
}, [Number(seconds), Number(every)]);
console.log(play, rows.cost.toFixed(3), "ms", rows.all.map((r) => r.join(" ")).join(" | "));
await browser.close();
