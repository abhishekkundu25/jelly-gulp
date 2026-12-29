// What a shoal of each kind costs the graphics chip, beside the same shoal of gummy fish: node scripts/shoals.mjs [many 12] [width 0.8] [kinds]. In turns, each waited for, the quicker fifth.
import { chromium } from "./silent.mjs";
import * as scenes from "./scenes.mjs";
const many = Number(process.argv[2] ?? 12), width = Number(process.argv[3] ?? 0.8), asked = process.argv.slice(4), KINDS = ["gummy", ...(asked.length ? asked : ["silver", "puffer", "carp", "seahorse", "turtle", "narwhal", "manta", "sunfish"])];
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log(String(error))), await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const bare = { ...scenes.beside("desk", "gummy:1:food:lime", 14), all: [] }, sceneOf = (kind) => ({ ...bare, all: Array.from({ length: many }, (_, i) => ({ kind, x: bare.x + 18 * (((i * 0.618) % 1) - 0.5), y: bare.y + 9 * (((i * 0.382) % 1) - 0.5), width, sign: "food", juice: "orange", beat: i })) });
const told = await page.evaluate(({ all, rounds }) => {
  const { draw, finish } = window.bench, took = all.map(() => []);
  for (const scene of all) draw(scene), finish();
  for (let round = 0; round < rounds; round++) all.forEach((_, i) => { const k = (i + round) % all.length, from = performance.now(); for (let n = 0; n < 5; n++) draw(all[k]); finish(), took[k].push((performance.now() - from) / 5); });
  return took.map((list) => list.sort((a, b) => a - b)[Math.floor(list.length / 5)]);
}, { all: [bare, ...KINDS.map(sceneOf)], rounds: 60 });
const [water, gummy] = told;
console.log(`water alone ${water.toFixed(2)} ms; ${many} of each, ${width} wide, beside that:`);
KINDS.forEach((kind, i) => console.log(`  ${kind.padEnd(9)}${(told[i + 1] - water).toFixed(2).padStart(6)} ms, ${((told[i + 1] - water) / (gummy - water)).toFixed(1)} times gummy`));
await browser.close();
