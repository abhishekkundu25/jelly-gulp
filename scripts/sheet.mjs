// What somebody sees, picture after picture: node scripts/sheet.mjs <name> [--size 1440x900] [--from 0] [--to 6] [--every 500] [--columns 4] [--query seed=7] [--skill middle] [--browser webkit] [--find burst --lead 1.5 (--from and --to count from there)] [--url ...]
// The time stands still between two pictures. A hand of tests/hands.ts steers, seconds and milliseconds. In .shots/<name>.jpg.
import { mkdirSync } from "node:fs";
import { rolldown } from "rolldown";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), option = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), [width, height] = option("size", "1440x900").split("x").map(Number);
let from = Number(option("from", 0)), to = Number(option("to", 6));
const every = Number(option("every", 500)) / 1000, columns = Number(option("columns", 4)), each = Math.floor(2000 / columns);
mkdirSync(".shots", { recursive: true });
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const browser = await browsers[option("browser", "chromium")].launch(), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(option("ratio", 1)) });
page.on("pageerror", (error) => console.log(String(error))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1500)));
async function begin() {
  await page.goto(`${option("url", process.env.URL ?? "http://localhost:5291/")}?still&${option("query", "seed=7")}`);
  await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code }), await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" });
  await page.evaluate((skill) => {
    const { rules, step, draw } = window.gulp, by = window.hands.HANDS[skill](Number(new URLSearchParams(location.search).get("seed")));
    let time = 0;
    window.go = (until, from) => { let events = []; while (time < until) { events = step(1 / 60, by(rules, 1 / 60)), (time > from - 1.5 && draw(1 / 60, events)), (time += 1 / 60); } const { truth } = rules; return `${time.toFixed(1)} ${truth.phase} ${truth.you.width.toFixed(2)} ${(truth.size * 1000).toFixed(1)} mm`; };
  }, option("skill", "middle"));
}
await begin();
if (args.includes("--find")) {
  // Once through without drawing, to see when it happens.
  const at = await page.evaluate(([skill, kind]) => { const { rules, step } = window.gulp, by = window.hands.HANDS[skill](Number(new URLSearchParams(location.search).get("seed"))); for (let time = 0; time < 1500; time += 1 / 60) if (step(1 / 60, by(rules, 1 / 60)).some((event) => event.kind === kind || `${event.kind}-${event.state}` === kind)) return time; return 0; }, [option("skill", "middle"), option("find", "over")]);
  console.log(option("find", ""), at.toFixed(2)), (from += at - Number(option("lead", 1))), (to += at - Number(option("lead", 1)));
  await begin();
}
const shots = [];
for (let at = from; at <= to + 1e-6; at += every) shots.push([await page.evaluate(([at, from]) => window.go(at, from), [at, from]), (await page.screenshot({ type: "jpeg", quality: 86 })).toString("base64")]);
const sheet = await browser.newPage({ viewport: { width: columns * each, height: 100 } });
await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${columns},${each}px)}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;right:6px;top:4px;font:12px system-ui;color:#fff;text-shadow:0 0 4px #000}</style>${shots.map(([label, data]) => `<figure><img src="data:image/jpeg;base64,${data}"><figcaption>${label}</figcaption></figure>`).join("")}`);
await sheet.waitForFunction(() => [...document.images].every((image) => image.complete));
await sheet.screenshot({ path: `.shots/${option("out", args[0])}.jpg`, type: "jpeg", quality: 88, fullPage: true });
await browser.close(), console.log(shots.at(-1)[0]);
