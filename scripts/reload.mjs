// A run that is left in the middle of the first level and goes on when the page is loaded again: node scripts/reload.mjs. Part of `npm run check`.
// Its place, its size and its pearls are as they were, also when the next sea never came, and it begins with those who live there, however late their file is.
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
mkdirSync(".shots", { recursive: true });
const game = await serve(), browser = await chromium.launch();
let isBad = false;
const open = (page) => page.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 60000 });
const told = (page) => page.evaluate(() => { const { truth } = gulp.rules, { you } = truth; return { phase: truth.phase, depth: truth.depth, place: truth.place, full: you.full, size: truth.size, pearls: you.pearls, colour: you.colour }; });
for (const [name, place, wide, lost] of [["reef", 1, 1.75, false], ["blue", 2, 2.6, false], ["blue, next sea lost", 2, 2.6, true]]) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, serviceWorkers: "block" }), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
  if (lost) await page.route(/assets\/later-/, (route) => route.fulfill({ status: 503 }));
  await page.goto(game.url), await open(page), await page.keyboard.press("Space"), await page.waitForTimeout(6000);
  // Grown by hand until one is in that place, and one pearl is gone.
  await page.evaluate(async ([place, wide]) => { const { truth } = gulp.rules, { you } = truth; while (truth.place < place || you.full < wide) (you.full = Math.max(you.full, Math.min(wide, you.full + 0.02))), (you.pearls = 3), await new Promise(requestAnimationFrame); you.pearls = 2; }, [place, wide]);
  const before = await told(page);
  // Who lives there comes late: the start has to wait for it.
  let isSent = false; await page.route(/assets\/pool-/, async (route) => { await new Promise((done) => setTimeout(done, 4000)); isSent = true; await route.continue().catch(() => {}); });
  await page.reload(), await open(page);
  const hasWaited = isSent, after = await told(page), words = await page.evaluate(() => document.querySelector("#page .first").innerText.replace(/\s+/g, " "));
  await page.keyboard.press("Space"), await page.waitForTimeout(6000);
  const goes = await told(page), kinds = await page.evaluate(() => [...new Set(gulp.rules.truth.creatures.map(({ kind }) => kind))].join()), same = after.depth === before.depth && after.place === before.place && Math.abs(after.full / before.full - 1) < 0.03 && after.size >= 0.97 * before.size && after.pearls === before.pearls;
  await page.screenshot({ path: `.shots/reload-${name.replace(/\W+/g, "-")}.png` });
  if (!same || errors.length || !hasWaited) isBad = true;
  console.log(same && hasWaited && !errors.length ? "ok  " : "BAD ", `${name}:`, same ? "kept," : "not kept,", hasWaited ? "waited for who lives there" : "began without who lives there", JSON.stringify({ before, after, goes: goes.phase, kinds, words, errors })), await context.close();
}
await browser.close(), game.close(), process.exit(isBad ? 1 : 0);
