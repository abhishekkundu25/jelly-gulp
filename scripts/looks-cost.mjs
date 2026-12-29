// What the picture costs the graphics chip: node scripts/looks-cost.mjs [still|soda|leap]. Many pictures in a row until all are done, in turns, and the quicker tenth of them.
import { chromium } from "./silent.mjs";
import * as scenes from "./scenes.mjs";
const browser = await chromium.launch(), pages = [];
for (const [name, viewport, deviceScaleFactor] of [["1440x900, double", { width: 1440, height: 900 }, 2], ["390x844, triple", { width: 390, height: 844 }, 3], ["390x844, double", { width: 390, height: 844 }, 2]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor });
  await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
  const scene = scenes[process.argv[2] ?? "still"](name.startsWith("390") ? "phone" : "desk"), crowd = { ...scene, all: [...Array.from({ length: 120 }, (_, i) => ({ ...scene.all[4], x: scene.x + scene.tall * (((i * 0.618) % 1) - 0.5) * (viewport.width / viewport.height), y: scene.y + scene.tall * (((i * 0.382) % 1) - 0.5) })), ...scene.all] };
  pages.push({ name, page, scenes: { "the still": scene, "with 120 beans more": crowd }, took: {} });
}
for (let round = 0; round < 8; round++) for (const { page, scenes, took } of pages) for (const [name, scene] of Object.entries(scenes)) {
  // Ten pictures and one wait, so that the wait itself hardly counts. Then the same without a picture.
  const times = await page.evaluate((scene) => { const { draw, finish } = window.bench, all = []; for (let i = 0; i < 12; i++) { finish(); const from = performance.now(); for (let k = 0; k < 10; k++) draw({ ...scene, time: 7 + 0.01 * k }); const sent = performance.now(); finish(), all.push([(performance.now() - from) / 10, (sent - from) / 10]); } return all; }, scene);
  (took[name] ??= []).push(...times);
}
for (const { name, took } of pages) for (const [scene, times] of Object.entries(took)) { const of = (k) => times.map((t) => t[k]).sort((a, b) => a - b), all = of(0), sent = of(1); console.log(`${name.padEnd(18)} ${scene.padEnd(20)} ${all[Math.floor(all.length / 10)].toFixed(2)} ms, median ${all[all.length >> 1].toFixed(2)}; of that the script ${sent[sent.length >> 1].toFixed(2)}`); }
await browser.close();
