// From the version that is online to this one, as it goes for somebody who plays: node scripts/changeover.mjs <build of the old version> <its number> [webkit] [--to <build of the new one>, otherwise this source is built]. To be run before each publishing.
// With each run that the old version has kept (tests/kept): the old page with its worker, then the new version online, a second page that gets it, and the old one that still plays and finds
// all of its files; at last the server is gone altogether, and the new version still begins with that run.
import { readFileSync } from "node:fs";
import * as browsers from "./silent.mjs";
import { serve, serveBuilt } from "./serve.mjs";
const args = process.argv.slice(2), to = args.indexOf("--to"), [built] = to < 0 ? [] : args.splice(to, 2).slice(1), [folder, number, kind = "chromium"] = args, runs = JSON.parse(readFileSync(`tests/kept/${number}.json`, "utf8")), fresh = built ? { ...(await serveBuilt(built)), folder: built } : await serve(), browser = await browsers[kind].launch();
let isBad = false;
const open = (page) => page.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 30000 }), of = (page) => page.evaluate(() => document.querySelector("script[src]").src.split("/").pop());
const run = (page) => page.evaluate(() => { const { depth, place, form, size } = window.gulp.rules.truth; return { depth, place, form, size }; });
/** The same run, or farther: it goes on as soon as somebody swims. */
const isSame = (now, was) => now.depth === was.depth && now.form === was.form && now.place >= was.place && now.size >= 0.999 * was.size;
const next = await (await fetch(fresh.url)).text(), main = /index-[^"]+\.js/.exec(next)[0];
for (const { name, was, storage } of runs) {
  const online = await serveBuilt(folder), context = await browser.newContext({ viewport: { width: 1200, height: 750 } }), errors = [];
  const page = async (what) => { const one = await context.newPage(); one.on("pageerror", (error) => errors.push(`${what}: ${String(error).slice(0, 200)}`)); return one; };
  const old = await page("old");
  await old.addInitScript((storage) => { if (!localStorage.getItem("jelly-gulp")) for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value); }, storage);
  await old.goto(online.url), await open(old), await old.evaluate(() => navigator.serviceWorker.ready), await old.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }), await old.waitForTimeout(1500);
  const first = await of(old), files = await old.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).map(({ url }) => url));
  await old.mouse.click(700, 300), await old.waitForTimeout(1000), online.shows(fresh.folder);
  const later = await page("new");
  await later.goto(online.url), await open(later), await later.waitForFunction(() => window.gulp.finds, null, { timeout: 15000 });
  const second = await of(later), found = await later.evaluate(() => window.gulp.finds.kept.found);
  await later.waitForTimeout(6000);
  const there = await old.evaluate((files) => Promise.all(files.map((url) => fetch(url).then(({ ok }) => ok, () => false))), files);
  await old.close();
  const now = await run(later);
  await later.close();
  const alone = await page("alone");
  await alone.goto(online.url), await open(alone), await alone.waitForTimeout(1500), await online.ends(), await alone.reload();
  const begins = await open(alone).then(() => true, () => false), third = begins && (await of(alone)), again = begins && (await run(alone));
  const isGood = first !== main && second === main && third === main && isSame(now, was) && begins && isSame(again, was) && (was.found ?? []).every((id) => found.includes(id)) && there.every(Boolean) && !errors.length;
  isBad ||= !isGood;
  console.log(`${isGood ? "ok  " : "BAD "} from ${number}, ${name}: ${JSON.stringify({ now, begins, again, found })}, ${there.filter(Boolean).length} of ${there.length} old files ${errors.join(" | ")}`), await context.close();
}
await browser.close(), fresh.close(), process.exit(isBad ? 1 : 0);
