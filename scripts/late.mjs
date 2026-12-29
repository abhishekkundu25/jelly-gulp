// Pictures that come late, in real time: node scripts/late.mjs [webkit|chromium] [--size phone] [--seconds 60] [--seed 7] [--depth 7] [--new] [--commit main]
// The built page at the rhythm of the screen, played by the good hand. Tells each gap of more than 25 ms, how long the script before it took, and what happened there.
// Also each picture that the chip had done only after 40 ms.
// `--new`: with shaders that no machine has ever seen. Whoever else uses this machine makes gaps too: only what comes again at the same place is ours.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, symlinkSync } from "node:fs";
import { resolve } from "node:path";
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), kind = ["webkit", "firefox"].find((one) => args.includes(one)) ?? "chromium", [width, height, ratio] = { desk: [1440, 900, 2], phone: [390, 844, 3] }[text("size", "phone")], seconds = Number(text("seconds", 60)), seed = Number(text("seed", 7)), commit = text("commit", "");
if (commit) {
  const folder = resolve(".builds/late");
  rmSync(folder, { recursive: true, force: true }), mkdirSync(folder, { recursive: true }), execFileSync("sh", ["-c", `git archive ${JSON.stringify(commit)} | tar -x -C ${JSON.stringify(folder)}`]), symlinkSync(resolve("node_modules"), `${folder}/node_modules`), process.chdir(folder);
}
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const server = await serve(), browser = await browsers[kind].launch();
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
  page.on("pageerror", (error) => (console.log(String(error)), (process.exitCode = 1)));
  if (args.includes("--new")) await page.addInitScript(() => {
    const real = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, text) { const own = (Math.random() * 1e6).toFixed(4), out = /out vec4 (\w+);/.exec(text)?.[1], end = text.lastIndexOf("}"); real.call(this, shader, text.slice(0, end) + (text.includes("gl_Position") ? ` gl_Position.x += float(gl_VertexID == -7) * ${own}; }` : ` if (gl_FragCoord.x < -${own}) ${out} = vec4(${own}); }`)); };
  });
  await page.goto(`${server.url}?still&seed=${seed}${args.includes("--depth") ? `&depth=${text("depth", "0")}` : ""}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code });
  const told = await page.evaluate(({ seconds, seed }) => new Promise((done) => {
    const { rules, step, draw, prepare } = window.gulp, by = window.hands.HANDS.good(seed), late = [], took = [], slow = [], waits = [], gl = document.querySelector("canvas").getContext("webgl2");
    let last = 0, time = 0, before = 0, what = "", count = 0;
    const frame = (now) => {
      if (time >= seconds) return done({ late, slow, count, took: took.sort((a, b) => a - b), end: rules.truth.depth });
      requestAnimationFrame(frame);
      if (prepare && prepare() < 1) return;
      const gap = last ? now - last : 16.7, dt = Math.min(0.05, gap / 1000), from = performance.now();
      if (gap > 25) late.push([time, gap, before, what]);
      // A browser goes on counting pictures while the chip stands still, so each one is asked whether it is done.
      while (waits.length && gl.clientWaitSync(waits[0].fence, 0, 0) !== gl.TIMEOUT_EXPIRED) { const { fence, at, time, what } = waits.shift(); gl.deleteSync(fence), now - at > 40 && slow.push([time, now - at, what]); }
      const events = step(dt, by(rules, dt));
      draw(dt, events), waits.push({ fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), at: now, time, what }), gl.flush(), (before = performance.now() - from), took.push(before), (last = now), (time += dt), count++;
      what = `${rules.truth.phase}${rules.truth.inside ? ", in a belly" : ""} ${events.map(({ kind }) => kind).join(" ")}`;
    };
    requestAnimationFrame(frame);
  }), { seconds, seed });
  console.log(`${kind}, ${width} x ${height} at ${ratio}: ${told.late.length} of ${told.count} pictures late, longest ${Math.max(0, ...told.late.map(([, gap]) => gap)).toFixed(0)} ms; script middle ${told.took[told.took.length >> 1].toFixed(1)}, 99 of 100 ${told.took[Math.floor(0.99 * told.took.length)].toFixed(1)}, most ${told.took.at(-1).toFixed(1)} ms; sea ${told.end + 1}`);
  console.log(`  the chip: ${told.slow.length} pictures done later than the next but one, longest ${Math.max(0, ...told.slow.map(([, age]) => age)).toFixed(0)} ms`);
  for (const [time, age, what] of told.slow.slice(0, 10)) console.log(`  ${time.toFixed(2).padStart(6)} s: the chip needed ${age.toFixed(0)} ms, ${what}`);
  for (const [time, gap, script, what] of told.late.slice(0, 30)) console.log(`  ${time.toFixed(2).padStart(6)} s: ${gap.toFixed(0)} ms, script before it ${script.toFixed(1)} ms, ${what}`);
} finally { await browser.close(), server.close(); }
