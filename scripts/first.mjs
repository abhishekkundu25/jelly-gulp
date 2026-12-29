// Cuts you and a bean out of the real first picture, and takes the colours of the water behind them, for the loading screen: node scripts/first.mjs
// Run it again whenever you, a bean or the water look different. Writes src/page/loading/first.ts, and .shots/first.png to look at.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const RATIO = 1.3, browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: RATIO });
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
  const full = take();
  for (const one of [you, bean]) bodies.solved.delete(one.id), (one.x += 1e4);
  const empty = take(), cuts = places.map(({ x, y, wide, tall }) => {
    const w = Math.round(2 * wide), h = Math.round(2 * tall), left = Math.round(x - wide), low = Math.round(y - tall), sheet = Object.assign(document.createElement("canvas"), { width: w, height: h }), pen = sheet.getContext("2d"), image = pen.createImageData(w, h);
    // How much of something is there. Where it has the colour of the water by chance its neighbours tell, and then it is made soft.
    let much = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const from = 4 * ((low + j) * width + left + i); much[(h - 1 - j) * w + i] = Math.min(1, Math.max(...[0, 1, 2].map((c) => Math.abs(full[from + c] - empty[from + c]))) / 14); }
    const over = (list, reach, how) => { for (const [a, b, step, next] of [[h, w, 1, w], [w, h, w, 1]]) { const out = new Float32Array(w * h); for (let k = 0; k < a; k++) for (let n = 0; n < b; n++) { const near = []; for (let d = -reach; d <= reach; d++) near.push(list[k * next + Math.min(b - 1, Math.max(0, n + d)) * step]); out[k * next + n * step] = how(near); } list = out; } return list; };
    much = over(over(over(much, 4, (near) => Math.max(...near)), 4, (near) => Math.min(...near)), 2, (near) => near.reduce((sum, v) => sum + v, 0) / near.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const from = 4 * ((low + h - 1 - j) * width + left + i), to = 4 * (j * w + i);
      // Softly out towards the edge of the cut, so that the light around it does not end in a line.
      const edge = Math.max(0, Math.min(1, 2.2 * (1 - Math.hypot((i / w - 0.5) * 2, (j / h - 0.5) * 2))));
      for (let c = 0; c < 3; c++) image.data[to + c] = full[from + c];
      image.data[to + 3] = Math.round((edge * much[j * w + i] * 255) / 5) * 5;
    }
    pen.putImageData(image, 0, 0);
    return { url: sheet.toDataURL("image/webp", 0.6), wide: wide / unit, tall: tall / unit };
  });
  /** The water at some heights, the middle of a whole row. */
  const water = () => { const all = take(); return Array.from({ length: 7 }, (_, k) => { const row = Math.min(height - 1, Math.round((1 - k / 6) * (height - 1))), sum = [0, 0, 0]; for (let i = 0; i < width; i++) for (let c = 0; c < 3; c++) sum[c] += all[4 * (row * width + i) + c]; return `#${sum.map((v) => Math.round(v / width).toString(16).padStart(2, "0")).join("")}`; }); };
  // Each sea has its own water. One that was left there waits in it.
  const { SEAS } = await import("/src/seas/index.ts"), waters = SEAS.map((sea) => ((truth.sea = { ...truth.sea, look: sea(1).look }), water()));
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
await show.setContent(`<body style="margin:0;background:linear-gradient(${told.waters[0].join()})">${told.cuts.map(({ url }) => `<img src="${url}">`).join("")}`), await show.waitForTimeout(100), await show.screenshot({ path: ".shots/first.png" });
await browser.close(), console.log(told.cuts.map(({ url, wide, tall }) => `${(url.length / 1000).toFixed(1)} kB ${wide.toFixed(2)}x${tall.toFixed(2)}`), told.waters, told.bean);
