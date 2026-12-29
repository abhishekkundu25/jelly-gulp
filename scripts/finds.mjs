// The finds as one sees them, against a running game (GAME, usually http://127.0.0.1:5311/):
//   node scripts/finds.mjs shelf [desk|phone|low] [--found 7 | --found golden-shrimp,twin] [--deep 1] [--new 2] → .shots/shelf-<shape>.jpg
//   node scripts/finds.mjs <id> [desk|phone] [--at 0.5,2,4] [--sharp 1] → .shots/find-<id>-<shape>.jpg: how it comes, how a hand of code finds it (tests/finders.ts), and its moment
import { mkdirSync, writeFileSync } from "node:fs";
import { rolldown } from "rolldown";
import { chromium } from "./silent.mjs";
const [what = "shelf", shape = "desk"] = process.argv.slice(2), args = process.argv, text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), SIZES = { desk: [1440, 900], phone: [390, 844], low: [844, 390] }, [width, height] = SIZES[shape], url = process.env.GAME ?? "http://127.0.0.1:5311/";
mkdirSync(".shots", { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(text("sharp", shape === "desk" ? 1 : 2)) });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 500))), page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.text().slice(0, 500)));
const { LIST } = await import("../src/finds/list.ts");
if (what === "shelf") {
  const asked = text("found", "7"), found = /^\d+$/.test(asked) ? LIST.slice(0, Number(asked)).map(({ id }) => id) : asked.split(","), many = Number(text("new", 0));
  await page.addInitScript((kept) => localStorage.setItem("jelly-gulp.finds", JSON.stringify(kept)), { found, fresh: found.slice(found.length - many), waits: {}, deep: Number(text("deep", 11)), visit: { of: -1, ids: [] } });
  await page.goto(url), await page.waitForFunction(() => window.gulp?.finds, null, { timeout: 12000 }), await page.waitForTimeout(700);
  await page.screenshot({ path: `.shots/title-${shape}.jpg`, type: "jpeg", quality: 88 });
  await page.keyboard.press("f"), await page.waitForTimeout(Number(text("wait", 2500))), await page.screenshot({ path: `.shots/shelf-${shape}.jpg`, type: "jpeg", quality: 90 });
} else {
  const { output: [{ code }] } = await (await rolldown({ input: "tests/finders.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "finders" }), { level } = LIST.find(({ id }) => id === what);
  await page.addInitScript((found) => (localStorage.setItem("jelly-gulp", JSON.stringify({ runs: 9, scale: 2, knows: ["sock", "dash", "sea"] })), localStorage.setItem("jelly-gulp.finds", JSON.stringify({ found, deep: 11 }))), args.includes("--first") ? [] : LIST.filter(({ id }) => id !== what).slice(0, 8).map(({ id }) => id));
  const shots = [], ats = text("at", "0.6,1.4,2.2").split(",").map(Number), shoot = async (label) => shots.push([label, (await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64")]);
  let told;
  // A run in which it comes soon.
  for (let seed = Number(text("seed", 5)), n = 0; n < 8; n++, seed++) {
    await page.goto(`${url}?still&seed=${seed}&depth=${level}&width=${text("width", 1.1)}`), await page.waitForFunction(() => window.gulp?.finds, null, { timeout: 30000 }), await page.addScriptTag({ content: code }), await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" });
    await page.evaluate(([id]) => window.finders.begin(window.gulp, id), [what]), (told = await page.evaluate(() => window.finders.until(window.gulp, "seen", 60)));
    if (told.shown > 0.9) { console.log(`seed ${seed}`); break; }
  }
  // As it is first seen, then on the way to it, and then its moment.
  await shoot(`seen after ${told.time.toFixed(1)} s`);
  for (let i = 0; i < 40 && told.since < 0 && told.is; i++) { told = await page.evaluate((s) => window.finders.until(window.gulp, "found", s), Number(text("every", 1.5))); if (told.since < 0 && i < 3) await shoot(`on the way, ${told.time.toFixed(1)} s, ${Math.round(100 * told.part)}%`); }
  console.log(JSON.stringify(told));
  for (const at of ats) { told = await page.evaluate((s) => window.finders.until(window.gulp, "since", s), at); await shoot(`${told.since.toFixed(1)} s after`); }
  const sheet = await browser.newPage({ viewport: { width: shape === "desk" ? 1920 : 1560, height: 400 } });
  await sheet.setContent(`<style>body{margin:0;background:#0c1420;color:#fff;font:15px system-ui;display:grid;grid-template-columns:repeat(${shape === "desk" ? 3 : 6},1fr);gap:4px}img{width:100%;display:block}</style>${shots.map(([label, data]) => `<div><img src="data:image/jpeg;base64,${data}">${label}</div>`).join("")}`), await sheet.waitForTimeout(200);
  await sheet.screenshot({ path: `.shots/find-${what}-${shape}.jpg`, type: "jpeg", quality: 90, fullPage: true });
}
await browser.close();
