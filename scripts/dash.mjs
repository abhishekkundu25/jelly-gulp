// A dash, picture by picture: node scripts/dash.mjs [url] [--width 2] [--webkit] [--every 4] [--large]. It swims, dashes, turns meanwhile, glides out and comes back for what it has lost.
// Into .shots/dash-<width>.jpg, with how fast it goes on the screen: heights of the picture a second.
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), url = args.find((one) => one.startsWith("http")), width = text("width", "2"), every = Number(text("every", 4)), kind = args.includes("--webkit") ? "webkit" : "chromium";
const isLarge = args.includes("--large"), across = isLarge ? 3 : 8, one = isLarge ? 660 : 248;
const server = url ? null : await serve(), browser = await browsers[kind].launch();
try {
  mkdirSync(".shots", { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), shots = [];
  page.on("console", (m) => m.type() === "error" && console.log("BAD ", m.text().slice(0, 300))), page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 300)), (process.exitCode = 1)));
  await page.routeWebSocket(/.*/, () => {}), await page.goto(`${url ?? server.url}?still&seed=7&runs=9&width=${width}`), await page.waitForFunction(() => window.gulp);
  await page.evaluate(() => {
    const { rules, step, draw } = window.gulp, { truth } = rules, dt = 1 / 60;
    rules.press(), document.getElementById("page").remove(), document.getElementById("wake")?.remove();
    const alone = () => { for (const one of truth.creatures) if (!one.heldBy) one.x = truth.you.x + 1e4; };
    for (let i = 0; i < 80; i++) truth.you.y += (8.5 - truth.you.y) * 0.2, alone(), step(dt, { x: 0.6, y: 0 });
    let time = 0, lastX = truth.you.x, lastY = truth.you.y;
    window.told = [];
    window.more = (count) => {
      for (let n = 0; n < count; n++) {
        const way = time < 0.25 ? { x: 1, y: 0 } : time < 0.95 ? { x: 1, y: 0, dash: true } : time < 1.45 ? { x: 0.8, y: 0.45, dash: true } : time < 2.0 ? { x: 1, y: 0 } : time < 3.6 ? { x: -1, y: -0.12 } : null, { you, view } = truth;
        alone();
        const events = step(dt, way);
        window.told.push([time, Math.hypot(you.x - lastX, you.y - lastY) / view.tall / dt, you.width, truth.trail.length, you.breath, you.dash]), (lastX = you.x), (lastY = you.y), (time += dt);
        if (n === count - 1) draw(dt * count, events);
      }
      const { you, view } = truth;
      return { x: (0.5 + (you.x - view.x) / view.wide) * innerWidth, y: (0.5 - (you.y - view.y) / view.tall) * innerHeight };
    };
  });
  for (let i = 0; i < (isLarge ? 12 : 48); i++) {
    const { x, y } = await page.evaluate((count) => window.more(count), every), wide = isLarge ? 720 : 480, tall = isLarge ? 465 : 310, clip = { x: Math.max(0, Math.min(1440 - wide, x - 0.62 * wide)), y: Math.max(0, Math.min(900 - tall, y - 0.5 * tall)), width: wide, height: tall };
    shots.push((await page.screenshot({ type: "jpeg", quality: 85, clip })).toString("base64"));
  }
  const told = await page.evaluate(() => window.told), sheet = await browser.newPage({ viewport: { width: 1984, height: isLarge ? 1704 : 1280 } });
  await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${across},${one}px);align-content:start}img{width:${one}px;display:block}</style>${shots.map((data) => `<img src="data:image/jpeg;base64,${data}">`).join("")}`), await sheet.waitForTimeout(300);
  await sheet.screenshot({ path: `.shots/dash-${width}${isLarge ? "-large" : ""}${kind === "webkit" ? "-webkit" : ""}.jpg`, type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: one * across, height: Math.round(one / 1.55) * Math.ceil(shots.length / across) } });
  for (const at of [0.2, 0.35, 0.45, 0.6, 0.9, 1.4, 1.7, 2]) { const [time, speed, wide, drops, breath, dash] = told[Math.min(told.length - 1, Math.round(at * 60))]; console.log(`${time.toFixed(2)} s  ${speed.toFixed(2)} heights a second  width ${wide.toFixed(3)}  drops ${drops}  breath ${breath.toFixed(2)}  dash ${dash.toFixed(2)}`); }
} finally { await browser.close(), server?.close(); }
