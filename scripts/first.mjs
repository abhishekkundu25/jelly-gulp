// Cuts you and a bean out of the real first picture, and takes the colours of the water behind them, for the loading screen: node scripts/first.mjs
// Run it again whenever you, a bean or the water look different. Writes src/page/loading/first.ts, and .shots/first.png to look at.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const RATIO = 1.05, browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: RATIO });
page.on("pageerror", (error) => console.log(String(error)));
await page.goto(`${process.env.URL ?? "http://localhost:5291/"}?still&seed=7`), await page.waitForFunction(() => window.gulp);
const told = await page.evaluate(async () => {
  const { rules, step, draw, picture, bodies } = window.gulp, canvas = document.querySelector("#scene"), gl = canvas.getContext("webgl2"), { truth } = rules;
  while (picture.prepare() < 1) await new Promise((next) => setTimeout(next, 4));
  for (let i = 0; i < 60; i++) draw(1 / 60, step(1 / 60, null));
  const { width, height } = canvas, unit = height / truth.view.tall;
  const take = () => { draw(0); const all = new Uint8Array(4 * width * height); gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, all); return all; };
  // With both, and without them, on the same water: where the two differ there is something.
  const { you, view } = truth, bean = truth.creatures[0], places = [[you, 1.75, 1.25], [bean, 1.0, 0.72]].map(([one, wide, tall]) => ({ x: width / 2 + (one.x - view.x) * unit, y: height / 2 + (one.y - view.y) * unit, wide: wide * unit * one.width / (one === you ? 1 : 0.55), tall: tall * unit * one.width / (one === you ? 1 : 0.55) }));
  // On two different waters, with both and without them: from that one knows how much of the water comes through at each point, and what is left is their own.
  const { SEAS } = await import("/src/seas/index.ts"), looks = SEAS.slice(0, 2).map((sea) => sea(1).look), onto = (look) => ((truth.sea = { ...truth.sea, look }), take()), full = looks.map(onto);
  for (const one of [you, bean]) bodies.solved.delete(one.id), (one.x += 1e4);
  const empty = looks.map(onto), cuts = places.map(({ x, y, wide, tall }) => {
    const w = Math.round(2 * wide), h = Math.round(2 * tall), left = Math.round(x - wide), low = Math.round(y - tall), sheet = Object.assign(document.createElement("canvas"), { width: w, height: h }), pen = sheet.getContext("2d"), image = pen.createImageData(w, h);
    const glow = [0, 0, 0, 0], faint = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const from = 4 * ((low + h - 1 - j) * width + left + i), to = 4 * (j * w + i);
      let along = 0, all = 0;
      for (let c = 0; c < 3; c++) { const water = empty[0][from + c] - empty[1][from + c]; (along += (full[0][from + c] - full[1][from + c]) * water), (all += water * water); }
      // Softly out towards the edge of the cut, so that the light around it does not end in a line.
      const edge = Math.max(0, Math.min(1, 2.2 * (1 - Math.hypot((i / w - 0.5) * 2, (j / h - 0.5) * 2)))), own = Math.max(0, Math.min(1, 1 - along / (all || 1)));
      // What is its own is never darker than it is seen on the first water.
      for (let c = 0; c < 3; c++) image.data[to + c] = own > 0.02 ? Math.max(0, Math.min(255, (full[0][from + c] - (1 - own) * empty[0][from + c]) / own)) : 255;
      image.data[to + 3] = Math.round((edge * own * 255) / 6) * 6;
      // The faint light around it has one colour: worked out point by point it would be nothing but noise, and that is what weighs.
      if (own < 0.3) { faint.push(to); for (let c = 0; c < 3; c++) glow[c] += own * image.data[to + c]; glow[3] += own; }
    }
    for (const to of faint) { const part = Math.min(1, Math.max(0, (image.data[to + 3] / 255 - 0.2) / 0.1)); for (let c = 0; c < 3; c++) image.data[to + c] = part * image.data[to + c] + (1 - part) * (glow[c] / glow[3]); }
    pen.putImageData(image, 0, 0);
    return { url: sheet.toDataURL("image/webp", 0.5), wide: wide / unit, tall: tall / unit };
  });
  /** The water at some heights: of a whole row what lies in the middle, so that weed and light do not count. */
  const water = () => { const all = take(); return Array.from({ length: 7 }, (_, k) => { const row = Math.min(height - 1, Math.round((1 - k / 6) * (height - 1))), points = Array.from({ length: width }, (_, i) => [...all.subarray(4 * (row * width + i), 4 * (row * width + i) + 3)]).sort((a, b) => a[2] - a[1] - (b[2] - b[1])), some = points.slice(0.5 * width, 0.8 * width); return `#${[0, 1, 2].map((c) => Math.round(some.reduce((sum, v) => sum + v[c], 0) / some.length).toString(16).padStart(2, "0")).join("")}`; }); };
  // Each sea has its own water. One that was left there waits in it.
  const waters = SEAS.map((sea) => ((truth.sea = { ...truth.sea, look: sea(1).look }), water()));
  return { cuts, waters, bean: [bean.x - you.x, bean.y - you.y] };
});
writeFileSync("src/page/loading/first.ts", `// Made by scripts/first.mjs out of the first picture of the game. Not to be changed by hand.
/** A picture, and how far it reaches from its middle, in widths of you. */
export interface Cut { readonly url: string; readonly wide: number; readonly tall: number }
export const YOU: Cut = ${JSON.stringify(told.cuts[0])};
export const BEAN: Cut = ${JSON.stringify(told.cuts[1])};
/** Where the first bean lies beside you, in your widths. */
export const FIRST: readonly [number, number] = ${JSON.stringify(told.bean.map((v) => +v.toFixed(2)))};
/** The water of each sea, from above to below. */
export const WATER: readonly (readonly string[])[] = ${JSON.stringify(told.waters)};
`);
mkdirSync(".shots", { recursive: true });
const show = await browser.newPage({ viewport: { width: 1200, height: 500 } });
await show.setContent(`<body style="margin:0">${told.waters.map((water) => `<div style="height:250px;background:linear-gradient(${water.join()})">${told.cuts.map(({ url }) => `<img src="${url}">`).join("")}</div>`).join("")}`), await show.waitForTimeout(100), await show.screenshot({ path: ".shots/first.png" });
await browser.close(), console.log(told.cuts.map(({ url, wide, tall }) => `${(url.length / 1000).toFixed(1)} kB ${wide.toFixed(2)}x${tall.toFixed(2)}`), told.waters, told.bean);
