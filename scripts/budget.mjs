// What docs/design.md allows, held: node scripts/budget.mjs [--seconds 110] [--seed 7]. Ends with an error when something is over.
// It plays a whole sea with the good hand on a built page, headless. Script is the time of the rules, bodies, water and all calls that draw.
// Graphics is one and the same picture again and again, waited for: the quicker fifth, since whoever else uses this machine only makes it longer.
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), option = (key, usual) => Number(args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), seconds = option("seconds", 110), seed = option("seed", 7);
const MOST = { kB: 150, script: 4, desk: 5, phone: 4 }, SIZES = { desk: [1440, 900, 2], phone: [390, 844, 3] };
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const server = await serve(), browser = await browsers.chromium.launch();
let isOver = false;
const tell = (what, much, most, unit) => { const bad = much > most; isOver ||= bad; console.log(`${bad ? "OVER " : "ok   "}${what.padEnd(34)}${much.toFixed(2).padStart(8)} of ${most} ${unit}`); };
try {
  for (const [name, [width, height, ratio]] of Object.entries(SIZES)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
    page.on("pageerror", (error) => (console.log(String(error)), (isOver = true)));
    server.sent = 0;
    await page.goto(`${server.url}?still&seed=${seed}`), await page.waitForFunction(() => window.gulp);
    if (name === "desk") tell("first load, packed", server.sent / 1000, MOST.kB, "kB");
    await page.addScriptTag({ content: code });
    const told = await page.evaluate(async ([seconds, seed]) => {
      const { rules, step, draw } = window.gulp, by = window.hands.HANDS.good(seed), gl = document.querySelector("canvas").getContext("webgl2"), one = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      const script = [], chip = [], at = (list, part) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(part * list.length))];
      let dearest = "";
      for (let i = 0; i < 60 * seconds; i++) {
        const wish = by(rules, 1 / 60), from = performance.now(), events = step(1 / 60, wish);
        draw(1 / 60, events), script.push(performance.now() - from), wait();
        const isMoment = events.some(({ kind }) => ["burst", "pull", "swallowed", "rush", "ready"].includes(kind));
        if (i % 300 === 150 || isMoment) {
          const times = [];
          for (let k = 0; k < 40; k++) { const start = performance.now(); draw(1e-6), wait(), times.push(performance.now() - start); }
          chip.push(at(times, 0.2)), chip.at(-1) >= Math.max(...chip) && (dearest = `${(i / 60).toFixed(0)} s, ${rules.truth.phase}${rules.truth.inside ? ", in a belly" : ""}`);
        }
        if (i % 60 === 0) await new Promise((next) => setTimeout(next));
      }
      return { middle: at(script, 0.5), late: at(script, 0.99), most: Math.max(...script), graphics: at(chip, 0.5), dear: Math.max(...chip), dearest, depth: rules.truth.depth };
    }, [seconds, seed]);
    tell(`${name}: script, 99 of 100`, told.late, MOST.script, "ms"), tell(`${name}: graphics, dearest`, told.dear, MOST[name], "ms");
    console.log(`     middle: script ${told.middle.toFixed(2)}, graphics ${told.graphics.toFixed(2)} ms; one script ${told.most.toFixed(1)} ms; dearest at ${told.dearest}; got to sea ${told.depth + 1}`);
    await page.close();
  }
} finally { await browser.close(), server.close(); }
process.exitCode = isOver ? 1 : 0;
