// What the picture of each land costs the graphics chip, with and without all that stands there: node scripts/lands-cost.mjs [land ...]. In turns, the quicker part of many pictures.
import { chromium } from "./silent.mjs";
const only = process.argv.slice(2), browser = await chromium.launch(), out = [];
for (const [name, viewport, deviceScaleFactor] of [["1440x900, double", { width: 1440, height: 900 }, 2], ["390x844, triple", { width: 390, height: 844 }, 3]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor });
  await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
  out.push(...(await page.evaluate(([only, name]) => {
    const { draw, finish, LANDS, standing } = window.bench, tall = innerWidth > innerHeight ? 14.3 : 14.3 * (innerHeight / innerWidth), wide = (tall * innerWidth) / innerHeight, took = {}, script = {}, lands = Object.keys(LANDS).filter((id) => (only.length ? only.includes(id) : true));
    const cases = lands.flatMap((id) => [[id, { land: id }], [`${id}, bare`, { land: id, bare: true }]]);
    for (let round = 0; round < 14; round++) for (const [id, more] of cases) { finish(); const from = performance.now(); for (let k = 0; k < 4; k++) draw({ x: 40 + 17 * round, y: 0.44 * tall, tall, high: 30, all: [], ...more, time: 7 + 0.01 * k }); const sent = performance.now(); finish(), (took[id] ??= []).push((performance.now() - from) / 4), (script[id] ??= []).push((sent - from) / 4); }
    const low = (all) => all.sort((a, b) => a - b)[Math.floor(all.length / 4)];
    return lands.map((id) => { let most = 0; for (let x = 0; x < 300; x += 9) { const { far, near } = standing(LANDS[id], { x, y: 6, wide, tall }, 30, 7); most = Math.max(most, far.length + near.length); } const bare = low(took[`${id}, bare`]); return `${name}  ${id.padEnd(9)} ${low(took[id]).toFixed(2)} ms, of that ${(low(took[id]) - bare).toFixed(2)} for what stands there (at most ${most}); script ${low(script[id]).toFixed(2)}`; });
  }, [only, name])), "");
  await page.close();
}
console.log(out.join("\n")), await browser.close();
