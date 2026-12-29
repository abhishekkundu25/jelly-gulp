// Pictures of the bench: node scripts/bench.mjs <play> [--size 1200x720] [--from 0] [--to 3] [--every 50] [--columns 6] [--ratio 1] [--browser webkit] [--name x] [--jelly 1]
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), option = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), play = args[0], name = option("name", play), [width, height] = option("size", "1200x720").split("x").map(Number), folder = `.shots/${name}`;
rmSync(folder, { recursive: true, force: true }), mkdirSync(folder, { recursive: true });
const browser = await browsers[option("browser", "chromium")].launch(), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(option("ratio", 1)) });
page.on("pageerror", (error) => console.log("ERROR", String(error))), page.on("console", (one) => one.type() === "error" && console.log("ERROR", one.text()));
// A change in the files must not load the page anew in the middle.
await page.routeWebSocket(/.*/, () => {}), await page.goto(`${process.env.URL ?? "http://localhost:5292/bench/"}?still&play=${play}&jelly=${option("jelly", 0.5)}`), await page.waitForFunction(() => window.bench, null, { timeout: 20000 });
const from = Number(option("from", 0)), to = Number(option("to", 3)), every = Math.round(Number(option("every", 50)) * 0.06), shots = [];
await page.evaluate((count) => { for (let i = 0; i < count; i++) bench.step(1 / 60); bench.draw(); }, Math.round(from * 60));
for (let time = from; time < to; time += every / 60) {
  shots.push(`${folder}/${String(shots.length).padStart(3, "0")}.jpg`), await page.evaluate((count) => { for (let i = 0; i < count; i++) bench.step(1 / 60); bench.draw(); }, every), await page.screenshot({ path: shots.at(-1), type: "jpeg", quality: 88 });
}
await browser.close();
const columns = Number(option("columns", 6));
execFileSync("node", ["scripts/side.mjs", `.shots/${name}.jpg`, String(columns), String(Math.round(1980 / columns)), ...shots]);
