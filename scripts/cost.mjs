// What the solver costs: node scripts/cost.mjs. Eight bodies, and once with a processor that is four times slower.
import * as browsers from "./silent.mjs";
for (const [kind, slow] of [["chromium", 1], ["chromium", 4], ["webkit", 1]]) {
  const browser = await browsers[kind].launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.routeWebSocket(/.*/, () => {}), await page.goto(`${process.env.URL ?? "http://localhost:5292"}/bench/?still&play=many`), await page.waitForFunction(() => window.bench);
  if (slow > 1) await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: slow });
  const [solved, times] = await page.evaluate(async () => {
    const times = [];
    for (let i = 0; i < 900; i++) { const time = bench.step(1 / 60); if (i > 300) times.push(time); if (i % 30 === 0) await new Promise((done) => setTimeout(done, 0)); }
    // The clock of a page is coarse: the sum over many is right.
    const from = performance.now();
    for (let i = 0; i < 600; i++) bench.bodies.step(1 / 60, bench.truth, []);
    return [bench.bodies.solved.size, [(performance.now() - from) / 600, times.sort((a, b) => a - b)[Math.floor(0.99 * times.length)]]];
  });
  console.log(kind, `${slow} times slower:`, `${solved} bodies, ${times[0].toFixed(2)} ms a picture, one in a hundred over ${times[1].toFixed(2)} ms`);
  await browser.close();
}
