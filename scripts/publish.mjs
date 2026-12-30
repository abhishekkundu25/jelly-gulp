// A new version goes online while somebody plays, and the files of the old one are gone at once: node scripts/publish.mjs [first,worker,kept]. Part of `npm run check`.
// first: on the first visit, before anything that comes late is there. One hears it as soon as one waits, and the page that is loaded again goes on with the run.
// worker: the worker has all files by then, and one plays on into the next sea as if nothing had happened.
// kept: on a slow line the old page comes out of the worker while the new version is fetched, and the old one still finds its files after that.
import { clock } from "./clock.mjs";
import { serve, serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const [names = "first,worker,kept"] = process.argv.slice(2), source = await serveSource(), browser = await chromium.launch();
/** Seconds of waiting at the most until one hears that a page has to be loaded again: at the first calm moment, when no other line stands there. */
const SOON = 10;
let isBad = false;
const told = (name, isGood, text) => { if (!isGood) isBad = true; console.log(isGood ? "ok  " : "BAD ", `${name}:`, text); };
const open = (page) => page.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 60000 });
const version = (page) => page.evaluate(() => (document.querySelector("script[src]").src.includes("-next") ? "new" : "old"));
const run = (page) => page.evaluate(() => { const { truth } = gulp.rules; return { depth: truth.depth, place: truth.place, size: truth.size, full: truth.you.full }; });
/** Plays with a hand of code that grows quicker than anybody could, until one is told to load the page again or has been in the second level for some seconds. */
const plays = (page) => page.evaluate(async (url) => {
  const { rules, hand } = window.gulp, { truth } = rules, { HANDS } = await import(`${url}tests/hands.ts`), by = HANDS.good(3), lines = document.querySelector("#page");
  hand.wish = (dt) => by(rules, dt), rules.press();
  let there = 0; const from = window.at();
  return new Promise((done) => {
    const ends = (says) => { window.after = null, done({ says, waited: truth.waits, depth: truth.depth, time: window.at() - from }); };
    window.breaks = () => ends(false), window.after = () => {
      if (truth.phase === "over") rules.press();
      if (truth.phase === "running" && !truth.inside) truth.you.full = Math.max(truth.you.full, Math.min(3, 1.0004 * truth.you.full)), truth.you.pearls = 3;
      if (truth.depth && !there) there = window.at();
      const says = lines.innerText.includes("Reload the page");
      if (says || (there && window.at() > there + 5) || window.at() > from + 160) ends(says);
    };
  });
}, source.url);
async function visit(isAlone) {
  const game = await serve(), context = await browser.newContext({ viewport: { width: 640, height: 400 }, serviceWorkers: isAlone ? "block" : "allow" }), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
  return { game, context, page, errors, async ends() { await context.close(), game.close(); } };
}
if (names.includes("first")) {
  const { game, context, page, errors, ends } = await visit(true);
  let isOut = false;
  await page.route(/assets\/(?!index-|rules-|looks-|bodies-)/, async (route) => { while (!isOut) await new Promise((done) => setTimeout(done, 50)); await route.continue().catch(() => {}); });
  await page.addInitScript(clock), await page.goto(`${game.url}?new`), await open(page), await game.publish(), isOut = true;
  // It goes on for a moment until it is closed, so what is kept may be a little more.
  const { says, waited, time, depth } = await plays(page), before = await run(page), after = await context.newPage();
  after.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
  await page.close({ runBeforeUnload: false }), await after.goto(game.url), await open(after);
  const goes = await run(after), /* The old page plays on until it is closed, so one may have grown meanwhile. */ isKept = goes.place >= before.place && goes.full >= 0.97 * before.full && goes.size >= 0.97 * before.size;
  told("first", says && waited < SOON && depth === 0 && isKept && (await version(after)) === "new" && !errors.length, `${says ? `says so after ${waited.toFixed(1)} s of waiting, ${time.toFixed(0)} s into the game` : "NEVER SAYS SO"}; then the ${await version(after)} version, run ${isKept ? "kept" : "LOST"} ${JSON.stringify([before, goes])} ${errors}`);
  await ends();
}
if (names.includes("worker")) {
  const { game, page, errors, ends } = await visit(false);
  await page.addInitScript(clock), await page.goto(`${game.url}?new`), await open(page), await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await game.publish();
  const { says, depth } = await plays(page);
  told("worker", !says && depth === 1 && !errors.length, `the ${await version(page)} version goes on into ${depth ? "the second level" : "NOWHERE"} ${errors}`);
  await ends();
}
if (names.includes("kept")) {
  const { game, context, page, errors, ends } = await visit(false);
  await page.goto(game.url), await open(page), await page.waitForFunction(() => !!navigator.serviceWorker.controller), await game.publish();
  const files = await page.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).map(({ url }) => url).filter((url) => /assets\/(narwhal|croc|finds)-/.test(url)));
  // The page itself takes longer than the worker waits for it.
  await context.route(game.url, async (route) => { await new Promise((done) => setTimeout(done, 6000)); await route.continue().catch(() => {}); });
  await page.reload(), await open(page);
  const was = await version(page);
  await page.waitForFunction(async () => (await caches.keys()).length && (await (await navigator.serviceWorker.getRegistration()).active)?.state === "activated" && !(await navigator.serviceWorker.getRegistration()).installing, null, { timeout: 30000 }), await page.waitForTimeout(9000);
  const kept = await page.evaluate(() => caches.keys()), found = await page.evaluate((files) => Promise.all(files.map(async (url) => (await fetch(url)).ok)), files);
  told("kept", was === "old" && found.length === 3 && found.every(Boolean) && !errors.length, `the ${was} page, ${kept.length} versions kept, finds ${found.filter(Boolean).length} of ${found.length} of its files ${errors}`);
  await ends();
}
await browser.close(), await source.close(), process.exit(isBad ? 1 : 0);
