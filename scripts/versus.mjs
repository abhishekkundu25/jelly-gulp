// What a picture costs the chip in two versions, in turns, so that it holds on a busy machine too: node scripts/versus.mjs <url old> <url new> [seconds] [query].
// Both play the same hand. Every ten seconds the picture there is drawn again and again, now of one, now of the other, each waited for: the quickest fifth.
import { rolldown } from "rolldown";
import { chromium } from "./silent.mjs";
const [old, now, seconds = "120", query = "seed=7"] = process.argv.slice(2), browser = await chromium.launch();
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
try {
  const pages = await Promise.all([old, now].map(async (url) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await page.goto(`${url}?still&runs=9&${query}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code });
    await page.evaluate(() => {
      const { rules, step, draw } = window.gulp, by = window.hands.HANDS.good(7), gl = document.querySelector("canvas").getContext("webgl2"), one = new Uint8Array(4);
      let time = 0;
      window.play = (until) => { for (; time < until; time += 1 / 60) { const events = step(1 / 60, by(rules, 1 / 60)); time > until - 1 && draw(1 / 60, events); } const { truth } = rules; return `sea ${truth.depth + 1}${truth.place === undefined ? "" : ` place ${truth.place + 1}`}, ${truth.creatures.length} there`; };
      window.costs = () => { const all = []; for (let i = 0; i < 20; i++) { const from = performance.now(); draw(1e-6), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one), all.push(performance.now() - from); } return all; };
    });
    return page;
  }));
  const sums = [[], []];
  for (let at = 10; at <= Number(seconds); at += 10) {
    const told = await Promise.all(pages.map((page) => page.evaluate((at) => window.play(at), at))), costs = [[], []];
    for (let turn = 0; turn < 4; turn++) for (const i of [0, 1]) costs[i].push(...(await pages[i].evaluate(() => window.costs())));
    const best = costs.map((all) => all.sort((a, b) => a - b)[Math.floor(0.2 * all.length)]);
    best.forEach((ms, i) => sums[i].push(ms)), console.log(`${String(at).padStart(4)} s  old ${best[0].toFixed(2)}  new ${best[1].toFixed(2)} ms   (${told.join(" | ")})`);
  }
  console.log(`mean old ${(sums[0].reduce((a, b) => a + b) / sums[0].length).toFixed(2)}, new ${(sums[1].reduce((a, b) => a + b) / sums[1].length).toFixed(2)}; dearest old ${Math.max(...sums[0]).toFixed(2)}, new ${Math.max(...sums[1]).toFixed(2)} ms`);
} finally { await browser.close(); }
