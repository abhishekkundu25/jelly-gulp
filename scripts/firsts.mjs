// Whether the chip meets anything for the first time while one plays: node scripts/firsts.mjs [seas, as in 1,4,9] [seconds]. Ends with an error if so. Part of `npm run check`.
// A phone builds a pipeline for each shader with each blending into each sort of target, and it does that when it is first drawn: a jolt, if that is in the middle of play. So all of it has to
// be drawn once while it is made ready. Here hands that dare too much play, leap and dashes, is caught and bursts out, and each such pair that was not there before is told, with when and what happened.
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const seas = (process.argv[2] ?? "1,4,8,9").split(",").map(Number), seconds = Number(process.argv[3] ?? 60);
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
/** Goes into the page before anything else: follows what the chip is told, and keeps each pair that is drawn. */
function follow() {
  const gl = WebGL2RenderingContext.prototype, texts = new WeakMap(), names = new WeakMap(), sorts = new WeakMap(), probe = (window.probe = { seen: new Set(), found: [], isOn: false, when: "" });
  let program = null, blends = false, how = "", target = null;
  const first = (name, sees) => { const was = gl[name]; gl[name] = function (...all) { sees(...all); return was.apply(this, all); }; };
  first("shaderSource", (shader, text) => texts.set(shader, text));
  first("attachShader", (of, shader) => { const text = texts.get(shader) ?? "", sum = [...text].reduce((a, letter) => (31 * a + letter.charCodeAt(0)) | 0, 0) >>> 0; names.set(of, `${names.get(of) ?? ""}${sum.toString(36)} (${[...text.matchAll(/uniform \w+ (u\w+)/g)].map(([, name]) => name).slice(-2).join(" ")}) `); });
  first("useProgram", (of) => void (program = of));
  first("enable", (what) => void (what === 3042 && (blends = true))), first("disable", (what) => void (what === 3042 && (blends = false)));
  for (const name of ["blendFunc", "blendFuncSeparate"]) first(name, (...all) => void (how = all.join(" ")));
  first("bindFramebuffer", (kind, one) => void (kind !== 36008 && (target = one)));
  first("framebufferTexture2D", () => void (target && sorts.set(target, "a texture"))), first("framebufferRenderbuffer", () => void (target && sorts.set(target, "one with samples")));
  for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) first(name, (mode) => {
    const pair = `${names.get(program)}into ${target ? sorts.get(target) : "the page"}, ${blends ? `blending ${how}` : "no blending"}, ${mode === 5 ? "strips" : "triangles"}`;
    if (probe.seen.has(pair)) return;
    probe.seen.add(pair), probe.isOn && probe.found.push(`${probe.when}: ${pair}`);
  });
}
const server = await serve(), browser = await chromium.launch();
const all = await Promise.all(seas.map(async (sea) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.addInitScript(follow), await page.goto(`${server.url}?still&seed=${6 + sea}&depth=${sea - 1}&width=1.2`), await page.waitForFunction(() => window.gulp, null, { timeout: 60000 }), await page.addScriptTag({ content: code });
  const told = await page.evaluate(async ([sea, seconds]) => {
    const { rules, step, draw, prepare } = window.gulp, by = window.hands.HANDS[sea === 4 ? "clumsy" : "greedy"](6 + sea), { probe } = window, met = new Set();
    for (let i = 0, rests = 0; i < 6000 && rests < 60; i++) prepare() < 1 ? (rests = 0) : rests++, i % 4 || (await new Promise((done) => setTimeout(done, 0)));
    const before = probe.seen.size;
    probe.isOn = true, probe.when = "0.0 s", rules.press();
    for (let i = 0; i < 60 * seconds; i++) {
      const wish = by(rules, 1 / 60), { inside } = rules.truth;
      if (inside && i % 9 === 0) rules.press();
      const events = step(1 / 60, inside ? wish : i % 900 > 820 ? { x: 0.3, y: 1, dash: true } : i % 1500 > 1200 ? null : wish);
      for (const { kind, state } of events) met.add(state ? `${kind} ${state}` : kind);
      probe.when = `${(i / 60).toFixed(1)} s, ${events.map(({ kind, state }) => (state ? `${kind} ${state}` : kind)).join(", ") || "nothing told"}`, draw(1 / 60, events);
      if (i % 30 === 0) await new Promise((done) => setTimeout(done, 0));
    }
    return { before, found: probe.found, met: ["dash begins", "sock done", "swallowed", "burst", "pull", "bait", "leap"].filter((one) => met.has(one)) };
  }, [sea, seconds]);
  console.log(`${told.found.length ? "BAD " : "ok  "} sea ${sea}: ${told.found.length} drawn for the first time in play, ${told.before} known before; ${told.met.join(", ")}`);
  for (const one of told.found) console.log(`       ${one}`);
  return told;
}));
await browser.close(), server.close();
// A check that never met what it is for says nothing.
const missed = process.argv[2] ? [] : ["dash begins", "sock done", "swallowed", "burst", "leap"].filter((one) => !all.some(({ met }) => met.includes(one)));
console.log(missed.length ? `BAD  never met: ${missed.join(", ")}` : "ok   all of it was met");
process.exitCode = missed.length || all.some(({ found }) => found.length) ? 1 : 0;
