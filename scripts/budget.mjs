// What docs/speed.md allows, held: node scripts/budget.mjs [--seconds 150] [--seed 7] [--size desk|phone] [--depth 1]. Ends with an error when something is over.
// It plays the same run with the good hand on a built page, headless, through a whole sea and into the next, and says which moments are the dearest.
// Script: the rules, bodies, water and all calls that draw, once at full speed and once on a processor four times slower. Graphics: one and the same picture
// again and again, each waited for: the quickest fifth, since whoever else uses this machine only makes it longer. Late: every single picture whose script
// takes longer than half of a picture, with what was new in it. A shape that is made only when it is needed shows up there. New player: the same first
// seconds with shaders that no machine has ever seen, since ours remembers them and shows nothing of it.
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), seconds = Number(text("seconds", 150)), seed = Number(text("seed", 7)), only = text("size", ""), depth = Number(text("depth", 0)), dashes = args.includes("--dashes");
/** `kB`: 145 until the freeze on a phone in 0.1.1. Since then every part of the game catches its own faults (src/guard.ts), and that is worth more than the last kilobytes. */
const MOST = { kB: 147, script: 4, slow: 16, late: 8, ready: 1500, first: 50, desk: 5, phone: 4 }, SIZES = { desk: [1440, 900, 2], phone: [390, 844, 3] };
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const server = await serve(), browser = await browsers.chromium.launch();
let isOver = false;
const tell = (what, much, most, unit) => { const bad = much > most; isOver ||= bad; console.log(`${bad ? "OVER " : "ok   "}${what.padEnd(46)}${much.toFixed(2).padStart(8)} of ${most} ${unit}`); };

/** Before the page: a number in each shader that nobody has compiled yet. It changes nothing that one sees. */
const strange = () => {
  const real = WebGL2RenderingContext.prototype.shaderSource;
  WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
    const own = (Math.random() * 1e6).toFixed(4), out = /out vec4 (\w+);/.exec(text)?.[1], end = text.lastIndexOf("}");
    real.call(this, shader, text.slice(0, end) + (text.includes("gl_Position") ? ` gl_Position.x += float(gl_VertexID == -7) * ${own}; }` : ` if (gl_FragCoord.x < -${own}) ${out} = vec4(${own}); }`));
  };
};
/** When all is there, and the longest of the first five seconds of pictures, each waited for. */
const begin = async (seed) => {
  const { rules, step, draw, prepare } = window.gulp, by = window.hands.HANDS.good(seed), gl = document.querySelector("canvas").getContext("webgl2"), one = new Uint8Array(4);
  while (prepare() < 1) await new Promise((next) => requestAnimationFrame(next));
  const ready = performance.now();
  let most = 0, when = 0;
  for (let i = 0; i < 300; i++) { const from = performance.now(), events = step(1 / 60, by(rules, 1 / 60)); draw(1 / 60, events), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (performance.now() - from > most) (most = performance.now() - from), (when = i / 60); }
  return { ready, most, when };
};

/** Plays the run. With `chip` it stops at the moments and weighs the picture. */
const play = async ([seconds, seed, chip, dashes]) => {
  const { rules, step, draw, bodies, water } = window.gulp, by = window.hands.HANDS.good(seed), gl = document.querySelector("canvas").getContext("webgl2"), one = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
  const at = (list, part) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(part * list.length))], script = [], parts = { rules: [], draws: [] }, late = [], moments = [], known = new Set();
  let arrived = -1, waits = 0;
  // As on the real page: all is made before the first picture, and nobody moves within the first half second.
  while (window.gulp.prepare() < 1) await new Promise((next) => setTimeout(next, 4));
  for (let i = 0; i < 30; i++) draw(1 / 60, step(1 / 60, null)), wait();
  for (let i = 0; i < 60 * seconds; i++) {
    if (dashes) rules.truth.you.full = Math.max(2, rules.truth.you.full);
    // With `--dashes`: its jet is there almost all the time, and as many drops behind it as there ever are.
    const own = by(rules, 1 / 60), wish = dashes ? { x: own?.x ?? 0, y: own?.y ?? 0, dash: i % 200 < 110 } : own, from = performance.now(), events = step(1 / 60, wish), middle = performance.now();
    draw(1 / 60, events);
    const took = performance.now() - from, { truth } = rules, time = i / 60;
    script.push(took), parts.rules.push(middle - from), parts.draws.push(took - middle + from), wait();
    if (events.some(({ kind }) => kind === "arrived")) arrived = i;
    // Nothing that is seen for the first time may cost anything.
    const fresh = [...truth.creatures, ...truth.inside ? [{ kind: "a belly" }] : [], ...bodies.torn.length ? [{ kind: "somebody torn" }] : [], ...events].map(({ kind }) => kind).filter((kind) => !known.has(kind) && known.add(kind));
    if (took > 5) late.push([took, time, middle - from, [...new Set(fresh)].join(", ")]);
    const told = events.map(({ kind }) => kind).filter((kind) => ["burst", "pull", "swallowed", "rush", "ready", "arrived", "current", "giant"].includes(kind));
    if (told.length) waits = 12;
    if (chip && (i % 240 === 120 || told.length || (waits > 0 && --waits === 0) || i === arrived + 60)) {
      const times = [];
      for (let k = 0; k < 40; k++) { const start = performance.now(); draw(1e-6), wait(), times.push(performance.now() - start); }
      const count = (name) => water[name]?.count ?? 0;
      moments.push([at(times, 0.2), time, `${truth.phase}${truth.inside ? ", in a belly" : ""}${told.length ? `, ${told}` : ""}, giant ${truth.giant.state}, ${truth.creatures.length} creatures, ${bodies.solved.size} solved, ${count("clouds")} clouds, ${count("drops")} drops, view ${truth.view.tall.toFixed(0)} high`]);
    }
    if (i % 60 === 0) await new Promise((next) => setTimeout(next));
  }
  return { middle: at(script, 0.5), often: at(script, 0.99), rules: at(parts.rules, 0.99), draws: at(parts.draws, 0.99), late: late.sort((a, b) => b[0] - a[0]), moments: moments.sort((a, b) => b[0] - a[0]), depth: rules.truth.depth };
};

try {
  for (const [name, [width, height, ratio]] of Object.entries(SIZES)) {
    if (only && only !== name) continue;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
    server.sent = 0;
    await page.addInitScript(strange), await page.goto(`${server.url}?still&first&seed=${seed}`), await page.waitForFunction(() => window.gulp);
    tell(`${name}: first load, packed`, server.sent / 1000, MOST.kB, "kB"), await page.addScriptTag({ content: code });
    const { ready, most, when } = await page.evaluate(begin, seed);
    tell(`${name}, new player: all is there after`, ready, MOST.ready, "ms"), tell(`${name}, new player: longest picture, at ${when.toFixed(1)} s`, most, MOST.first, "ms");
    await page.close();
  }
  for (const [name, [width, height, ratio]] of Object.entries(SIZES)) for (const slow of [1, 4]) {
    if (only && only !== name) continue;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
    page.on("pageerror", (error) => (console.log(String(error)), (isOver = true)));
    server.sent = 0;
    await page.goto(`${server.url}?still&seed=${seed}${depth ? `&depth=${depth}` : ""}`), await page.waitForFunction(() => window.gulp);
    if (slow === 1) console.log(`     with all that comes while one plays: ${(server.sent / 1000).toFixed(1)} kB`);
    await page.addScriptTag({ content: code });
    if (slow > 1) await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: slow });
    const told = await page.evaluate(play, [seconds, seed, slow === 1, dashes]), most = slow > 1 ? MOST.slow : MOST.late, whose = slow > 1 ? `${name}, ${slow} times slower` : name, [worst] = told.late;
    tell(`${whose}: script, 99 of 100`, told.often, slow > 1 ? MOST.slow : MOST.script, "ms"), tell(`${whose}: longest script of one picture`, worst?.[0] ?? 0, most, "ms");
    if (told.moments.length) tell(`${name}: graphics, dearest`, told.moments[0][0], MOST[name], "ms");
    console.log(`     middle: script ${told.middle.toFixed(2)}; 99 of 100: rules, bodies and water ${told.rules.toFixed(2)}, drawing ${told.draws.toFixed(2)} ms; got to sea ${told.depth + 1}`);
    for (const [ms, time, before, fresh] of told.late.slice(0, 6)) if (ms > most / 2) console.log(`     late: ${ms.toFixed(1)} ms at ${time.toFixed(1)} s, ${before.toFixed(1)} before drawing${fresh && `; for the first time: ${fresh}`}`);
    for (const [ms, time, what] of told.moments.slice(0, 5)) console.log(`     dear: ${ms.toFixed(2)} ms at ${time.toFixed(1)} s: ${what}`);
    if (told.moments.length) console.log(`     middle of ${told.moments.length} moments: ${told.moments[told.moments.length >> 1][0].toFixed(2)} ms`);
    await page.close();
  }
} finally { await browser.close(), server.close(); }
process.exitCode = isOver ? 1 : 0;
