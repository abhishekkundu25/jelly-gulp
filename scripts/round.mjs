// Plays whole rounds with a hand of code without drawing: what the bodies and the water cost, and whether a number ever breaks. node scripts/round.mjs [hand] [seconds]
import { rolldown } from "rolldown";
import * as browsers from "./silent.mjs";
const [skill = "good", seconds = "150"] = process.argv.slice(2);
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
for (const kind of ["chromium", "webkit"]) for (const seed of [7, 11]) {
  const browser = await browsers[kind].launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.routeWebSocket(/.*/, () => {}), await page.goto(`${process.env.URL ?? "http://localhost:5292/"}?still&seed=${seed}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code });
  console.log(kind, seed, await page.evaluate(([skill, seed, seconds]) => {
    const { rules, bodies, water, hand, picture } = window.gulp, by = window.hands.HANDS[skill](seed), happened = {}, dt = 1 / 60;
    void hand, void picture;
    let spent = 0, count = 0, broken = "", most = 0;
    for (let time = 0; time < seconds; time += dt) {
      const events = rules.step(dt, by(rules, dt)), from = performance.now();
      water.step(dt, rules.truth, events), bodies.step(dt, rules.truth, events);
      spent += performance.now() - from, count++, most = Math.max(most, bodies.solved.size + bodies.torn.length);
      for (const { kind, state } of events) happened[state ? `${kind} ${state}` : kind] = (happened[state ? `${kind} ${state}` : kind] ?? 0) + 1;
      if (!broken && bodies.rows.some((v) => !Number.isFinite(v))) broken = `a number broke at ${time.toFixed(2)} s after ${JSON.stringify(events)}`;
    }
    return `${(spent / count).toFixed(3)} ms a picture for bodies and water, at most ${most} bodies; ${broken || "all numbers whole"}; ${JSON.stringify(happened)}`;
  }, [skill, seed, Number(seconds)]), errors.length ? errors[0] : "no errors");
  await browser.close();
}
