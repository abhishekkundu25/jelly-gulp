// Writes down what a version of the game keeps in the browser, as it does that itself: node scripts/keeps.mjs 0.1.0 [folder] → tests/kept/0.1.0.json.
// The folder is that of the version as source, or better the very build that is online.
// Run it once for each version that is published, in the folder of just that version, and never change such a file again: real players have runs like these (tests/kept.test.ts, scripts/live.mjs).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { rolldown } from "rolldown";
import { serveBuilt } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const [version, folder = "."] = process.argv.slice(2), root = resolve(import.meta.dirname, "..");
const from = resolve(folder), isBuilt = existsSync(resolve(from, "index.html")) && existsSync(resolve(from, "assets"));
isBuilt || process.chdir(from);
const { serve } = isBuilt ? { serve: () => serveBuilt(from) } : await import(resolve("scripts/serve.mjs")), bundle = async (name) => (await (await rolldown({ input: resolve(`tests/${name}.ts`), platform: "browser", logLevel: "silent" })).generate({ format: "iife", name })).output[0].code, codes = [await bundle("hands"), await bundle("finders")];
const server = await serve(), browser = await chromium.launch(), runs = [];
/** Where somebody leaves: from where on one plays, until what is so, and for so many seconds more. */
const LEAVES = [
  { name: "level 1, second place", query: "runs=2", until: "truth.place === 1", more: 6 },
  { name: "level 7, with a find", query: "depth=6", find: "rainbow-flyer", until: "truth.time > 20", more: 6 },
  { name: "level 12, in the fight", query: "depth=11&width=1.4", until: "told.some(({ kind, state }) => kind === 'arm' && state === 'bitten')", more: 1 },
];
for (const { name, query, find, until, more } of LEAVES) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  await page.goto(`${server.url}?still&seed=11&${query}`), await page.waitForFunction(() => window.gulp?.finds), await page.waitForFunction(() => window.gulp.finds);
  for (const content of codes) await page.addScriptTag({ content });
  const was = await page.evaluate(async ([until, more, find]) => {
    const { rules, step, draw } = window.gulp, { truth } = rules, by = window.hands.HANDS.good(11), isThere = new Function("truth", "told", `return ${until}`), told = [];
    let since = -1;
    rules.press();
    if (find) { await window.finders.begin(window.gulp, find); if (!(window.finders.until(window.gulp, "found", 90).since >= 0)) throw new Error(`${find} was not found`); window.finders.until(window.gulp, "since", 3); }
    for (let i = 0; i < 60 * 200 && !(since >= 60 * more && truth.phase === "running" && !truth.inside && !truth.you.sockOf); i++) { const events = step(1 / 60, by(rules, 1 / 60)); told.push(...events), i % 30 || draw(1 / 60, events); if (since >= 0 || isThere(truth, told)) since++; }
    dispatchEvent(new Event("pagehide"));
    return { depth: truth.depth, place: truth.place, form: truth.form, size: truth.size, width: truth.you.full, pearls: truth.you.pearls, time: truth.time, isThere: since >= 0 };
  }, [until, more, find]);
  const storage = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  if (!was.isThere || !storage["jelly-gulp"]) throw new Error(`${name}: did not get there`);
  was.found = JSON.parse(storage["jelly-gulp.finds"]).found;
  runs.push({ name, was, storage }), await page.close();
}
await browser.close(), server.close(), mkdirSync(resolve(root, "tests/kept"), { recursive: true });
writeFileSync(resolve(root, `tests/kept/${version}.json`), `${JSON.stringify(runs, null, 1)}\n`);
for (const { name, was } of runs) console.log(name, JSON.stringify(was));
