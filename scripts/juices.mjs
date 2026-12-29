// A burst in each of the twelve seas on one sheet, two at a time so that all six colours are seen: node scripts/juices.mjs [name] [1,8,10: only those] → .shots/<name>.jpg. Needs `npx vite --port 5377 --strictPort`, or GAME.
import { mkdirSync } from "node:fs";
import { chromium } from "./silent.mjs";
const name = process.argv[2] ?? "juices", browser = await chromium.launch(), WHEN = [0.1, 0.8, 1.6, 2.4], all = [];
const sea = async (depth) => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 625 } });
  page.on("pageerror", (e) => console.log("ERROR", depth, String(e).slice(0, 300))), await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${process.env.GAME ?? "http://localhost:5377/"}?still&seed=7&runs=9&depth=${depth}`), await page.waitForFunction(() => window.gulp, null, { timeout: 60000 });
  all[depth] = await page.evaluate(async (WHEN) => {
    const { rules, step, draw, water, prepare } = window.gulp, { truth } = rules, canvas = document.querySelector("canvas"), out = [];
    for (let i = 0; i < 3000 && prepare() < 1; i++) await new Promise((r) => setTimeout(r, 4));
    rules.press(), document.getElementById("wake")?.remove();
    for (let i = 0; i < 40; i++) draw(1 / 60, step(1 / 60, null));
    // Beside you to the left and to the right, and those who are there only watch.
    const { view } = truth;
    water.step(1 / 60, truth, [[-0.27, 1], [0.27, 4]].map(([at, colour], i) => ({ kind: "burst", id: 9000 + i, x: view.x + at * view.wide, y: view.y - 0.02 * view.tall, width: 1.7 * truth.you.width, colour, of: "barracuda" })));
    let time = 0;
    for (const when of WHEN) { for (; time < when; time += 1 / 60) draw(1 / 60, step(1 / 60, null)); const copy = Object.assign(document.createElement("canvas"), { width: 800, height: 500 }), pen = copy.getContext("2d"); pen.drawImage(canvas, 0, 0, 800, 500), (pen.font = "600 24px system-ui"), (pen.fillStyle = "#fff"), pen.fillText(`${truth.depth + 1}  ${truth.sea.name}  ${when} s`, 14, 484), out.push(copy.toDataURL("image/jpeg", 0.9)); }
    return out;
  }, WHEN), await page.close();
};
// Three at a time: each has a page with all of the game in it.
const left = process.argv[3]?.split(",").map((one) => one - 1) ?? Array.from({ length: 12 }, (_, i) => i);
await Promise.all([0, 1, 2].map(async () => { while (left.length) await sea(left.shift()); }));
const sheet = await browser.newPage({ viewport: { width: 2400, height: 300 } });
await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${process.argv[3] ? 4 : 8},1fr);gap:2px}img{width:100%;display:block}</style>${all.filter(Boolean).flat().map((url) => `<img src="${url}">`).join("")}`), await sheet.waitForTimeout(300);
mkdirSync(".shots", { recursive: true }), await sheet.screenshot({ path: `.shots/${name}.jpg`, type: "jpeg", quality: 90, fullPage: true }), await browser.close();
