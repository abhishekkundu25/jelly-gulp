// One kind in the game, as it swims, hunts or is eaten: node scripts/kind.mjs <kind> <width> [hunts|swims|giant] [--seconds 4 --every 100 --columns 8 --from 0 --you 1 --nose 0: how far before its middle one looks, in its widths --sets {"arms":4}] → .shots/kind-<kind>-<what>.jpg
import { mkdirSync } from "node:fs";
import { acts } from "./acts.mjs";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), sets = args.includes("--sets") ? JSON.parse(args[args.indexOf("--sets") + 1]) : {}, text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), [kind, width = "1.3", what = "hunts"] = args, columns = Number(text("columns", 8)), every = Number(text("every", 100)) / 1000, from = Number(text("from", 0)), seconds = Number(text("seconds", 4)), half = Number(text("half", 1)), close = Number(text("close", 3.2)), blows = Number(text("blows", 1)), nose = Number(text("nose", 0));
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(text("sharp", 1)) });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 600))), page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 600))), await page.routeWebSocket(/.*/, () => {});
await page.goto(`${process.env.GAME ?? "http://localhost:5297/"}?still&seed=${text("seed", 7)}&runs=9&width=${text("you", 1)}`), await page.waitForFunction(() => window.gulp), await page.evaluate(acts);
const shots = [], told = [];
await page.exposeFunction("shoot_", () => {});
// The scene is played once, and each picture that is wanted is kept as it comes.
const all = await page.evaluate(async ({ kind, width, what, every, from, seconds, half, close, blows, nose, sets }) => {
  await window.gulp.ready.meets([kind]);
  const canvas = document.querySelector("canvas"), out = [], told = []; let time = 0, next = from;
  window.sees = (one) => { Object.assign(one, sets);
    const { draw, rules: { truth }, bodies } = window.gulp;
    draw(1 / 60), (time += 1 / 60);
    if (time < next || time > from + seconds) return;
    next += every;
    const { view } = truth, headX = one.x + nose * one.width * one.roll * Math.cos(one.pitch), headY = one.y + nose * one.width * Math.sin(one.pitch), px = canvas.height / view.tall, wide = Math.min(canvas.width, canvas.height / 0.75, close * one.width * px * Math.max(1, half)), high = 0.75 * wide, x = Math.max(0, Math.min(canvas.width - wide, canvas.width / 2 + (headX - view.x) * px - wide / 2)), y = Math.max(0, Math.min(canvas.height - high, canvas.height / 2 - (headY - view.y) * px - high / 2));
    const copy = Object.assign(document.createElement("canvas"), { width: 480, height: 360 }), pen = copy.getContext("2d"), body = bodies.solved.get(one.id);
    pen.drawImage(canvas, x, y, wide, high, 0, 0, 480, 360), (pen.fillStyle = "#fff"), (pen.font = "18px system-ui"), pen.fillText(`${time.toFixed(2)} ${one.mood} ${body ? "" : "free"}`, 8, 22), out.push(copy.toDataURL("image/jpeg", 0.9));
  };
  const moods = window.past({ kind, width, hunts: what === "hunts", half, seconds: from + seconds, giant: what === "giant", blows }, 7);
  return { out, moods: Object.entries(moods).map(([mood, m]) => `${mood} ${m.time.toFixed(1)} s, body ${m.body.toFixed(1)}`) };
}, { kind, width: Number(width), what, every, from, seconds, half, close, blows, nose, sets });
void shots, void told;
console.log(all.moods.join("; "));
const sheet = await browser.newPage({ viewport: { width: 2000, height: 300 } });
await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${columns},1fr);gap:1px}img{width:100%;display:block}</style>${all.out.map((url) => `<img src="${url}">`).join("")}`), await sheet.waitForTimeout(200);
mkdirSync(".shots", { recursive: true }), await sheet.screenshot({ path: `.shots/kind-${kind}-${what}.jpg`, type: "jpeg", quality: 90, fullPage: true }), await browser.close();
