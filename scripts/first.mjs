// Cuts you and a bean out of the real first picture, and takes the colours of the water behind them, for the loading screen: node scripts/first.mjs
// Run it again whenever you, a bean or the water look different: `node scripts/first.mjs --check` says when, and is part of `npm run check`. Writes src/page/loading/first.ts, and .shots/first.png to look at.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const isCheck = process.argv.includes("--check"), server = process.env.URL ? null : await serveSource();
const RATIO = 1.05, browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: RATIO });
page.on("pageerror", (error) => console.log(String(error)));
await page.goto(`${process.env.URL ?? server.url}?still&seed=7`), await page.waitForFunction(() => window.gulp);
/** Goes into the page: cuts you out, and with `isFirst` the first bean and the waters of all seas too. */
const cutsOut = async ({ isFirst, wide: farX, tall: farY }) => {
  const { rules, step, draw, picture, bodies } = window.gulp, canvas = document.querySelector("#scene"), gl = canvas.getContext("webgl2"), { truth } = rules;
  while (picture.prepare() < 1) await new Promise((next) => setTimeout(next, 4));
  for (let i = 0; i < 60; i++) draw(1 / 60, step(1 / 60, null));
  const { width, height } = canvas, unit = height / truth.view.tall;
  const take = () => { draw(0); const all = new Uint8Array(4 * width * height); gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, all); return all; };
  // Of a form only you are wanted, as you look by day, and nobody beside you.
  if (!isFirst) { for (const one of truth.creatures) one.x += 1e4; truth.dark = undefined, draw(0); }
  // With both, and without them, on the same water: where the two differ there is something.
  const { you, view } = truth, bean = truth.creatures[0], places = [[you, farX, farY], ...(isFirst ? [[bean, 1.0, 0.72]] : [])].map(([one, wide, tall]) => ({ x: width / 2 + (one.x - view.x) * unit, y: height / 2 + (one.y - view.y) * unit, wide: wide * unit * one.width / (one === you ? 1 : 0.55), tall: tall * unit * one.width / (one === you ? 1 : 0.55) }));
  // On two different waters, with both and without them: from that one knows how much of the water comes through at each point, and what is left is their own.
  const { SEAS } = await import("/src/seas/index.ts"), { lookIn } = await import("/src/seas/ground.ts"), wears = (look) => (truth.sea = { ...truth.sea, places: truth.sea.places.map((place) => ({ ...place, look })) }), looks = SEAS.slice(0, 2).map((sea) => lookIn(sea(1), 0)), onto = (look) => (wears(look), take()), full = looks.map(onto);
  for (const one of isFirst ? [you, bean] : [you]) bodies.solved.delete(one.id), (one.x += 1e4);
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
    return { url: sheet.toDataURL("image/webp", isFirst ? 0.42 : 0.35), wide: wide / unit / you.width, tall: tall / unit / you.width };
  });
  /** The water at some heights: of a whole row what lies in the middle, so that weed and light do not count. */
  const water = () => { const all = take(); return Array.from({ length: 7 }, (_, k) => { const row = Math.min(height - 1, Math.round((1 - k / 6) * (height - 1))), points = Array.from({ length: width }, (_, i) => [...all.subarray(4 * (row * width + i), 4 * (row * width + i) + 3)]).sort((a, b) => a[2] - a[1] - (b[2] - b[1])), some = points.slice(0.75 * width, 0.95 * width); return `#${[0, 1, 2].map((c) => Math.round(some.reduce((sum, v) => sum + v[c], 0) / some.length).toString(16).padStart(2, "0")).join("")}`; }); };
  if (!isFirst) return { cuts };
  // Each place of each sea has its own water. One that was left there waits in it.
  const { evening } = await import("/src/seas/rounds.ts"), seas = [...SEAS, evening].map((sea) => sea(1)), waters = Object.fromEntries(seas.map((sea) => [sea.id, sea.places.map((_, i) => (wears(lookIn(sea, i)), water()))]));
  return { cuts, waters, seas: SEAS.map((sea) => sea(1).id), bean: [bean.x - you.x, bean.y - you.y] };
};
const told = await page.evaluate(cutsOut, { isFirst: true, wide: 1.45, tall: 1.05 });
/** Without the colour profile, which every browser takes for granted: a picture of a few kB would carry another half of one. */
function bare(url) {
  const all = Buffer.from(url.split(",")[1], "base64"), parts = [];
  for (let at = 12; at < all.length; ) { const long = 8 + all.readUInt32LE(at + 4) + (all.readUInt32LE(at + 4) & 1), part = Buffer.from(all.subarray(at, at + long)), name = part.toString("latin1", 0, 4); if (name === "VP8X") part[8] &= ~0x20; if (name !== "ICCP") parts.push(part); at += long; }
  const body = Buffer.concat([Buffer.from("WEBP"), ...parts]), head = Buffer.from("RIFF    "); head.writeUInt32LE(body.length, 4);
  return `data:image/webp;base64,${Buffer.concat([head, body]).toString("base64")}`;
}
for (const cut of told.cuts) cut.url = bare(cut.url);
if (isCheck) {
  // The kept pictures beside what the game looks like now. The same page gives the same to the last bit; a little is let through for another chip.
  const kept = readFileSync("src/page/loading/first.ts", "utf8"), read = (name) => JSON.parse(new RegExp(`export const ${name}[^=]*= (.*);`).exec(kept)[1]), was = [read("YOU"), read("BEAN")], waters = JSON.parse(/WATERS[^=]*= (.*);/.exec(readFileSync("src/page/loading/waters.ts", "utf8"))[1]);
  const off = await page.evaluate(async ([was, now]) => {
    const points = async ({ url }) => { const image = await createImageBitmap(await (await fetch(url)).blob()), pen = new OffscreenCanvas(200, 140).getContext("2d"); pen.fillStyle = "#4eabbb", pen.fillRect(0, 0, 200, 140), pen.drawImage(image, 0, 0, 200, 140); return pen.getImageData(0, 0, 200, 140).data; };
    const out = [];
    for (let k = 0; k < was.length; k++) { const a = await points(was[k]), b = await points(now[k]); let sum = 0; for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]); out.push(sum / (0.75 * a.length)); }
    return out;
  }, [was, told.cuts]);
  const place = Math.hypot(read("FIRST")[0] - told.bean[0], read("FIRST")[1] - told.bean[1]), water = Math.max(...Object.values(waters).flat(2).map((colour, i) => { const now = Object.values(told.waters).flat(2)[i]; return now ? Math.max(...[1, 3, 5].map((k) => Math.abs(parseInt(colour.slice(k, k + 2), 16) - parseInt(now.slice(k, k + 2), 16)))) : 255; }));
  const wrong = [off[0] > 3 && "you look different", off[1] > 3 && "the bean looks different", place > 0.1 && "the first bean lies elsewhere", (water > 6 || Object.keys(waters).join() !== Object.keys(told.waters).join()) && "the water has other colours"].filter(Boolean);
  console.log(`${wrong.length ? "BAD " : "ok  "} the loading fish beside the first picture: you ${off[0].toFixed(1)}, bean ${off[1].toFixed(1)}, its place ${place.toFixed(2)}, water ${water} of 255${wrong.length ? `. ${wrong.join(", ")}: run node scripts/first.mjs` : ""}`);
  await browser.close(), await server?.close(), process.exit(wrong.length ? 1 : 0);
}
// What you become, each as a picture of its own: only whoever goes on as that needs it.
mkdirSync("public/you", { recursive: true });
const forms = [];
for (let i = 1; i <= 12; i += 4) forms.push(...await Promise.all([i, i + 1, i + 2, i + 3].map(async (form) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: RATIO });
  page.on("pageerror", (error) => console.log(String(error)));
  await page.goto(`${process.env.URL ?? server.url}?still&seed=7&depth=${form}&width=1.3`), await page.waitForFunction(() => window.gulp);
  const { cuts: [{ url, wide, tall }] } = await page.evaluate(cutsOut, { isFirst: false, wide: 3.2, tall: 1.6 });
  writeFileSync(`public/you/${form}.webp`, Buffer.from(bare(url).split(",")[1], "base64")), await page.close();
  return [+wide.toFixed(2), +tall.toFixed(2)];
})));
writeFileSync("src/page/loading/first.ts", `// Made by scripts/first.mjs out of the first picture of the game. Not to be changed by hand.
/** A picture, and how far it reaches from its middle, in widths of you. */
export interface Cut { readonly url: string; readonly wide: number; readonly tall: number }
export const YOU: Cut = ${JSON.stringify(told.cuts[0])};
export const BEAN: Cut = ${JSON.stringify(told.cuts[1])};
/** Where the first bean lies beside you, in your widths. */
export const FIRST: readonly [number, number] = ${JSON.stringify(told.bean.map((v) => +v.toFixed(2)))};
/** The water of the first place, from above to below. */
export const WATER: readonly string[] = ${JSON.stringify(told.waters[told.seas[0]][0])};
/** How far the pictures of what you become reach from their middle, in widths of you: public/you/1.webp and so on. */
export const FORMS: readonly (readonly [wide: number, tall: number])[] = ${JSON.stringify(forms)};
`);
writeFileSync("src/page/loading/waters.ts", `// Made by scripts/first.mjs too. The water of each place of each sea, from above to below.
export const WATERS: Readonly<Record<string, readonly (readonly string[])[]>> = ${JSON.stringify(told.waters)};
`);
// The style sheet has the first one already, before any script.
const sheet = "src/page/loading/loading.css";
writeFileSync(sheet, readFileSync(sheet, "utf8").replace(/background: linear-gradient\([^)]*\)/, `background: linear-gradient(${told.waters[told.seas[0]][0].join(", ")})`));
mkdirSync(".shots", { recursive: true });
const show = await browser.newPage({ viewport: { width: 1200, height: 500 } });
await show.setContent(`<body style="margin:0">${Object.values(told.waters).map(([water]) => `<div style="height:250px;background:linear-gradient(${water.join()})">${told.cuts.map(({ url }) => `<img src="${url}">`).join("")}</div>`).join("")}`), await show.waitForTimeout(100), await show.screenshot({ path: ".shots/first.png" });
await browser.close(), await server?.close(), console.log(told.cuts.map(({ url, wide, tall }) => `${(url.length / 1000).toFixed(1)} kB ${wide.toFixed(2)}x${tall.toFixed(2)}`), told.waters, told.bean);
