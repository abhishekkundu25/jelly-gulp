// What each of the later kinds costs the graphics chip, beside the same sea without it: node scripts/giants-cost.mjs. In turns, the quicker tenth of many pictures. At 1440x900, double.
import { chromium } from "./silent.mjs";
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
console.log((await page.evaluate(() => {
  const { draw, finish, shapeOf } = window.bench, tall = 14.3, sea = { sea: "deep", x: 100, y: 60, tall, high: 115 }, of = (kind, width, many, sign = "food") => Array.from({ length: many }, (_, i) => ({ kind, x: 100 + (many === 1 ? 0 : 20 * (((i * 0.618) % 1) - 0.5)), y: 60 + (many === 1 ? 0 : 11 * (((i * 0.382) % 1) - 0.5)), width, sign, juice: "sky", beat: i }));
  const cases = { "nobody": [], "the old whale, 5 wide": of("whale", 5, 1, "large"), "whale, 3 wide": of("blue", 3, 1, "large"), "serpent, 3.6": of("serpent", 3.6, 1, "large"), "squid, 3.6": of("squid", 3.6, 1, "large"), "kraken, 5": of("kraken", 5, 1, "large"), "9 young whales, 0.9": of("calf", 0.9, 9), "5 whales, 1.5": of("blue", 1.5, 5, "sock"), "6 ships, 0.8": of("ship", 0.8, 6), "6 submarines, 1.2": of("submarine", 1.2, 6), "9 gummies, 0.9": of("gummy", 0.9, 9) }, took = {}, script = {};
  for (let round = 0; round < 24; round++) for (const [name, all] of Object.entries(cases)) { finish(); const from = performance.now(); for (let k = 0; k < 6; k++) draw({ ...sea, all, time: 7 + 0.01 * k }); const sent = performance.now(); finish(), (took[name] ??= []).push((performance.now() - from) / 6), (script[name] ??= []).push((sent - from) / 6); }
  const low = (all) => all.sort((a, b) => a - b)[Math.floor(all.length / 8)], none = low(took.nobody);
  return Object.entries(took).map(([name, all]) => `${name.padEnd(24)} ${low(all).toFixed(2)} ms, ${(low(all) - none).toFixed(2)} of its own; script ${low(script[name]).toFixed(2)}; points ${cases[name].reduce((sum, { kind }) => sum + shapeOf(kind).position.length / 3, 0)}`);
})).join("\n"));
await browser.close();
