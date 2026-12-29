// One real minute of play, in memory, with the listening copy in .shots.
import { mkdirSync } from "node:fs";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { rolldown } from "rolldown";
import { createRules } from "../src/rules/index.ts";
import { player, SKILLS } from "../tests/hands.ts";
import * as browsers from "./silent.mjs";

const seconds = 60, rate = 48000, frames = [], dt = 1 / 60;
const seed = 10, rules = createRules({ seed, runs: 5, width: 2, aspect: 1.6 });
const hand = player({ ...SKILLS.greedy, taps: 8 }, seed), counts = {};
for (let i = 0; i < seconds * 60; i++) {
  const events = rules.step(dt, hand(rules, dt));
  const { phase, sea, you, inside, view, giant, creatures } = rules.truth;
  for (const e of events) {
    counts[e.kind] = (counts[e.kind] ?? 0) + 1;
    if (["seen", "swallowed", "burst", "sock", "pull", "arrived", "giant"].includes(e.kind)) console.log((i * dt).toFixed(2), e.kind, e.state ?? "");
  }
  frames.push([{
    phase, sea: { id: sea.id, giant: sea.giant }, you: { x: you.x, width: you.width, sockOf: you.sockOf },
    inside: !!inside, view: { ...view }, giant: { id: giant.id, side: giant.side }, creatures: creatures.filter(c => c.mood === "winds" || c.mood === "rushes").map(({ id, x, mood }) => ({ id, x, mood })),
  }, events]);
}
console.log(counts);
for (const cue of ["gulp", "bump", "seen", "swallowed", "press", "burst", "sock", "pull", "arrived"]) assert(counts[cue], cue);
assert(frames.some(([, events]) => events.filter(e => e.kind === "gulp").length > 1), "shoal");
const bundle = await rolldown({ input: "src/sound/sea.ts", platform: "browser" });
const { output: [{ code }] } = await bundle.generate({ format: "iife", name: "sound", minify: true });
await bundle.close();
const name = process.argv[2] ?? "chromium";
const browser = await browsers[name].launch();
mkdirSync(".shots", { recursive: true });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: code });
  await page.evaluate(data => { window.framesToPlay = data; }, frames);
  const session = name === "chromium" && await page.context().newCDPSession(page);
  if (session) await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const stats = await page.evaluate(rate => {
    const frames = window.framesToPlay;
    const context = window.context = new OfflineAudioContext(2, frames.length * rate / 60, rate);
    const music = window.sound.score(context);
    const times = [], busy = [], over = [];
    let total = 0;
    for (let i = 0; i < frames.length; i++) {
      const [truth, events] = frames[i], start = performance.now();
      music.hear(i / 60 + .003, truth, events);
      const ms = performance.now() - start;
      total += ms;
      times.push(ms);
      if (ms > 1.01) over.push([i, ms, events.map(e => e.kind).join(",")]);
      if (events.length) busy.push(ms);
    }
    busy.sort((a, b) => a - b);
    return { voices: music.most, average: total / times.length, event95: busy[Math.floor(busy.length * .95)], peak: Math.max(...times), over };
  }, rate);
  if (session) await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  console.log(session ? "4x slower" : "normal", stats);
  assert(stats.voices <= 14 && stats.average < 1 && stats.event95 <= 1.01);
  await page.evaluate(async () => { window.out = await window.context.startRendering(); });
  const data = [];
  for (let at = 0; at < seconds; at += 3) {
    const pcm = await page.evaluate(at => {
      const out = window.out, rate = out.sampleRate, stereo = new Float32Array(rate * 6);
      for (let side = 0; side < 2; side++) {
        const samples = out.getChannelData(side);
        for (let i = 0; i < rate * 3; i++) stereo[2 * i + side] = samples[at * rate + i];
      }
      const bytes = new Uint8Array(stereo.buffer);
      if (bytes.toBase64) return bytes.toBase64();
      let text = "";
      for (let i = 0; i < bytes.length; i += 16384) text += String.fromCharCode(...bytes.subarray(i, i + 16384));
      return btoa(text);
    }, at);
    data.push(Buffer.from(pcm, "base64"));
  }
  const input = Buffer.concat(data), path = name === "chromium" ? ".shots/jelly-gulp.wav" : `.shots/jelly-gulp-${name}.wav`;
  assert.equal(input.length, 8 * seconds * rate);
  const file = spawnSync("ffmpeg", ["-y", "-hide_banner", "-nostats", "-f", "f32le", "-ar", String(rate), "-ac", "2", "-i", "-", "-af", "afade=t=out:st=59.4:d=0.6,ebur128=peak=true:framelog=verbose", "-c:a", "pcm_s16le", path], { input });
  assert.equal(file.status, 0, String(file.stderr));
  const summary = String(file.stderr).split("Summary:").at(-1);
  console.log(path, summary);
  const peak = Number(summary.match(/Peak:\s+([-\d.]+)/)?.[1]);
  assert(peak < -2);
  for (const [low, high] of [[20, 100], [100, 400], [400, 1500], [1500, 4000], [4000, 16000]]) {
    const result = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", path, "-af", `highpass=f=${low},lowpass=f=${high},volumedetect`, "-f", "null", "-"]);
    console.log(low, high, "Hz", String(result.stderr).match(/mean_volume: (.*)/)?.[1]);
  }
} finally { await browser.close(); }
