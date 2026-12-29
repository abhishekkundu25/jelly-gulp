// One minute of play, or --places for a quiet pass through each cue on its own.
// Both leave the listening copy in .shots.
import { mkdirSync } from "node:fs";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { rolldown } from "rolldown";
import { createRules } from "../src/rules/index.ts";
import { player, SKILLS } from "../tests/hands.ts";
import * as browsers from "./silent.mjs";

const seconds = 60, rate = 48000, frames = [], dt = 1 / 60;
const places = process.argv.includes("--places");
if (places) {
  const events = new Map([
    [0, [{ kind: "start" }]],
    [4, [{ kind: "seen", id: 8 }]],
    [9, [{ kind: "seen", id: 9 }]],
    [14, [{ kind: "cross", to: 1, of: "puffer", x: 0, y: 9 }]],
    [25, [{ kind: "giant", state: "shadow" }]],
    [34, [{ kind: "cross", to: 2, of: "shark", x: 0, y: 9 }]],
    [46, [{ kind: "giant", state: "shadow" }]],
    [49, [{ kind: "giant", state: "current" }]],
    [51, [{ kind: "giant", state: "body" }]],
    [52, [{ kind: "sock", state: "begins", id: 10 }]],
    [54.4, [{ kind: "sock", state: "done", id: 10 }, { kind: "pull" }]],
    [58.8, [{ kind: "arrived" }]],
  ]);
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60, here = t < 14 || t >= 58.8 ? 0 : t < 34 ? 1 : 2;
    const phase = t >= 54.4 && t < 58.8 ? "pulling" : "running";
    const you = { x: 0, width: 1 + .9 * here, sockOf: t >= 52 && t < 54.4 ? 10 : 0 };
    const sea = { id: t < 58.8 ? "tide-pool" : "coral-garden", giant: { width: 5 } };
    const giant = { id: 10, side: t < 34 ? -1 : 1, of: here === 1 ? "corsair" : "whale" };
    const creatures = [];
    if (t >= 4 && t < 5.8) creatures.push({ id: 8, kind: "puffer", x: -4, mood: t < 5 ? "winds" : "rushes", part: t - 4 });
    if (t >= 9 && t < 9.65) creatures.push({ id: 9, kind: "puffer", x: 4, mood: "winds", part: t - 9 });
    frames.push([{ phase, place: here, sea, you, giant, creatures, view: { x: 0, wide: 15 } }, events.get(t) ?? []]);
  }
} else {
  const seed = 7, rules = createRules({ seed, runs: 5, width: 2, aspect: 1.6 });
  const hand = player({ ...SKILLS.greedy, taps: 8 }, seed), counts = {};
  for (let i = 0; i < seconds * 60; i++) {
    const events = rules.step(dt, hand(rules, dt));
    const { phase, place, sea, you, inside, view, giant, creatures } = rules.truth;
    for (const e of events) {
      counts[e.kind] = (counts[e.kind] ?? 0) + 1;
      if (["seen", "swallowed", "burst", "sock", "pull", "arrived", "giant", "cross"].includes(e.kind)) console.log((i * dt).toFixed(2), e.kind, e.state ?? e.to ?? "");
    }
    frames.push([{
      phase, place, sea: { id: sea.id, giant: sea.giant }, you: { x: you.x, width: you.width, sockOf: you.sockOf },
      inside: !!inside, view: { ...view }, giant: { id: giant.id, side: giant.side, of: giant.of },
      creatures: creatures.filter(c => c.mood === "winds" || c.mood === "rushes").map(({ id, kind, x, mood, part }) => ({ id, kind, x, mood, part })),
    }, events]);
  }
  console.log(counts);
  for (const cue of ["gulp", "bump", "seen", "swallowed", "press", "burst", "sock", "pull", "arrived"]) assert(counts[cue], cue);
  assert(frames.some(([, events]) => events.filter(e => e.kind === "gulp").length > 1), "shoal");
}
const bundle = await rolldown({ input: "src/sound/sea.ts", platform: "browser" });
const { output: [{ code }] } = await bundle.generate({ format: "iife", name: "sound", minify: true });
await bundle.close();
const name = process.argv.slice(2).find(arg => !arg.startsWith("--")) ?? "chromium";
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
  const input = Buffer.concat(data);
  const path = `.shots/jelly-gulp${places ? "-places" : ""}${name === "chromium" ? "" : "-" + name}.wav`;
  assert.equal(input.length, 8 * seconds * rate);
  const file = spawnSync("ffmpeg", ["-y", "-hide_banner", "-nostats", "-f", "f32le", "-ar", String(rate), "-ac", "2", "-i", "-", "-af", "afade=t=out:st=59.4:d=0.6,ebur128=peak=true:framelog=verbose", "-c:a", "pcm_s16le", path], { input });
  assert.equal(file.status, 0, String(file.stderr));
  const summary = String(file.stderr).split("Summary:").at(-1);
  console.log(path, summary);
  const peak = Number(summary.match(/Peak:\s+([-\d.]+)/)?.[1]);
  assert(peak < -2);
  if (places) {
    const levels = [14, 34, 54.4].map(at => {
      const result = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(at), "-t", "2", "-i", path, "-af", "ebur128=framelog=verbose", "-f", "null", "-"]);
      return Number(String(result.stderr).match(/I:\s+([-\d.]+) LUFS/)?.[1]);
    });
    console.log("Reef, blue, whale (first two seconds in LUFS)", levels);
    assert(levels[0] + 2 < levels[1] && levels[1] + 3 < levels[2]);
  }
  for (const [low, high] of [[20, 100], [100, 400], [400, 1500], [1500, 4000], [4000, 16000]]) {
    const result = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", path, "-af", `highpass=f=${low},lowpass=f=${high},volumedetect`, "-f", "null", "-"]);
    console.log(low, high, "Hz", String(result.stderr).match(/mean_volume: (.*)/)?.[1]);
  }
} finally { await browser.close(); }
