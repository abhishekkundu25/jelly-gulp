// One sea, one scale: node scripts/scale.mjs [url]. How large you are on the screen at 0, 25, 50, 75 and 100 % of a sea, whether the picture stays as high while one
// plays, how fast you are on the screen small and large, and pictures of start, middle and end side by side in .shots/scale-<shape>.jpg.
import { mkdirSync } from "node:fs";
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const url = process.argv.find((one) => one.startsWith("http")), query = process.argv.find((one) => one.startsWith("query="))?.slice(6) ?? "", server = url ? null : await serve(), browser = await chromium.launch();
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
mkdirSync(".shots", { recursive: true });
let isBad = false;
try {
  for (const [name, width, height] of [["desk", 1440, 900], ["phone", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 300)), (isBad = true)));
    await page.goto(`${url ?? server.url}?still&seed=7&runs=9&${query}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code }), await page.addStyleTag({ content: "* { transition: none !important }" });
    await page.evaluate(() => {
      const { rules, step, draw } = window.gulp, { truth } = rules, by = window.hands.HANDS.middle(7);
      const heights = new Set(), sizes = [];
      let time = 0;
      // On until you are so much of the way to the size at which the giant fits.
      window.until = (part, end) => {
        const fast = [];
        for (; time < 500 && truth.depth === 0 && truth.phase !== "pulling"; time += 1 / 60) {
          const { x, y } = truth.you, events = step(1 / 60, by(rules, 1 / 60));
          if (time > 0) draw(1 / 60, events);
          if (truth.phase === "running" && !truth.inside && !truth.you.sockOf) heights.add(truth.view.tall), fast.push((60 * Math.hypot(truth.you.x - x, truth.you.y - y)) / truth.view.tall);
          if (truth.you.width >= 1 + part * (end - 1) - 1e-3 && !truth.inside && !truth.you.sockOf && time > 2) break;
        }
        sizes.push([part, truth.you.width]), fast.sort((a, b) => a - b);
        return { time, width: truth.you.width, pixels: (truth.you.width / truth.view.tall) * innerHeight, share: truth.you.width / Math.min(truth.view.wide, truth.view.tall), fast: fast[fast.length >> 1] ?? 0, heights: heights.size };
      };
    });
    const end = await page.evaluate(() => window.gulp.rules.truth.sea.giant.width / 1.7), shots = [];
    for (const part of [0, 0.25, 0.5, 0.75, 1]) {
      const told = await page.evaluate(([part, end]) => window.until(part, end), [part, end]);
      console.log(`${name.padEnd(6)} ${String(100 * part).padStart(3)} %  after ${told.time.toFixed(0).padStart(3)} s  ${told.width.toFixed(2)} wide, ${told.pixels.toFixed(0).padStart(3)} points, ${(100 * told.share).toFixed(1)} % of the shorter side; since then ${told.fast.toFixed(2)} heights a second; ${told.heights} height of the picture`);
      if (told.heights > 1) isBad = true, console.log("BAD   the picture changes its height while one plays");
      if (part === 0 && told.pixels < 26) isBad = true, console.log("BAD   too small to begin with");
      shots.push((await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64"));
    }
    const some = name === "desk" ? [shots[0], shots[2], shots[4]] : shots, wide = name === "desk" ? 660 : 390, sheet = await browser.newPage({ viewport: { width: some.length * wide, height: Math.round((wide * height) / width) } });
    await sheet.setContent(`<style>body{margin:0;display:flex}img{width:${wide}px;display:block}</style>${some.map((data) => `<img src="data:image/jpeg;base64,${data}">`).join("")}`), await sheet.waitForTimeout(200), await sheet.screenshot({ path: `.shots/scale-${name}.jpg`, type: "jpeg", quality: 90 });
  }
} finally { await browser.close(), server?.close(); }
process.exitCode = isBad ? 1 : 0;
