// One minute of play, or an offline reel of catches, meals, places, evolution, calls, beds, details, the fight, the whale road or all 24 finds.
import { mkdirSync } from "node:fs";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { rolldown } from "rolldown";
import { createRules } from "../src/rules/index.ts";
import { LIST } from "../src/finds/list.ts";
import { chords } from "../src/sound/finds.ts";
import { EVOLVES, Mine } from "../src/body/face.ts";
import { lasts } from "../src/contract.ts";
import { VIEW } from "../src/rules/view.ts";
import { loadLater } from "../src/rules/parts.ts";
import { HANDS, player, SKILLS } from "../tests/hands.ts";
import * as browsers from "./silent.mjs";

const meals = process.argv.includes("--meals");
const evolve = process.argv.includes("--evolve");
const fish = "carp seahorse turtle croc narwhal manta lochie sunfish blue serpent giantsquid kraken".split(" ");
const calls = process.argv.includes("--calls");
const beds = process.argv.includes("--beds");
const details = process.argv.includes("--details");
const fight = process.argv.includes("--fight");
const road = process.argv.includes("--road");
const kraken = process.argv.includes("--kraken");
const finds = process.argv.includes("--finds");
const catches = process.argv.includes("--catches");
const seconds = catches ? 15 : finds ? 72 : kraken ? 90 : road ? 45 : fight ? 30 : details ? 36 : beds ? 276 : calls ? 108 : meals ? 24 : 60, rate = 48000, frames = [], dt = 1 / 60;
const places = process.argv.includes("--places");
const crownFrames = Math.ceil(VIEW.pulls * lasts(12) * 60);
// The arm is already swimming away on the frame when it lets go.
function snapshot({ phase, place, depth, since, sea, you, inside, view, giant, creatures }, events) {
  const holder = inside?.by ?? events.find(e => e.kind === "spat")?.id;
  return [{
    phase, place, depth, since, sea: { id: sea.id, giant: sea.giant }, you: { x: you.x, vx: you.vx, width: you.width, sockOf: you.sockOf, dash: you.dash, breath: you.breath },
    inside, view: { ...view }, giant: { ...giant },
    creatures: creatures.filter(c => c.id === holder || c.mood === "winds" || c.mood === "rushes").map(({ id, kind, x, width, mood, part }) => ({ id, kind, x, width, mood, part })),
  }, events];
}

if (catches) {
  await loadLater();
  const { ACTS } = await import("./clips-acts.ts");
  // Run the same hands as scenes 07 and 31. Isolate each catch and its
  // pearl against the local water, with the release at 1.35 s in each cut.
  for (const [depth, seed, width, kind] of [[1, 7, 1.1, "lionfish"], [4, 6, 1.8, "frostback"], [10, 7, 1.1, "nautilus"], [8, 3, 1.45, "orca"], [11, 12, 1.38, "arm"]]) {
    const kept = { seed, depth, unit: 40, time: 0, size: 40 * width, width, y: 9, pearls: 3, colour: 2, row: 0, hand: 0 };
    const rules = createRules({ seed, aspect: 16 / 9, kept }), { truth } = rules;
    const hand = ACTS.find(a => a.name.startsWith(kind === "arm" ? "31-" : "07-")).hand();
    rules.press();
    let events = [], out = -1;
    const take = [];
    for (let i = 0; i < 3600 && (out < 0 || i < out + 99); i++) {
      events = rules.step(dt, hand({ truth, events }));
      const cues = events.filter(e => e.kind === "swallowed" || e.kind === "spat" || e.kind === "arm" && e.state === "holds");
      const release = cues.find(e => e.kind === "spat");
      if (release) {
        assert.equal(truth.creatures.find(c => c.id === release.id)?.kind, kind);
        out = i;
      }
      take.push(snapshot(truth, cues));
    }
    assert(out >= 81, kind);
    const cut = take.slice(out - 81);
    assert.equal(cut.length, 180);
    assert(cut.some(([, cues]) => cues.some(e => e.kind === (kind === "arm" ? "arm" : "swallowed"))));
    cut[0][1].push({ kind: "start" });
    frames.push(...cut);
  }
  // Time a run's worth of catches for the 95th percentile. Keep just the
  // first five for the listening reel, before any of them repeat.
  const reel = frames.slice();
  for (let i = 1; i < 6; i++) frames.push(...reel);
} else if (finds) {
  assert.equal(LIST.length, 24);
  assert.deepEqual(Object.keys(chords).sort(), LIST.map(entry => entry.id).sort());
  assert.equal(new Set(Object.values(chords).map(notes => [...notes].sort().join())).size, LIST.length);
  const view = { x: 0, wide: 15 }, you = { x: 0, width: 1 };
  for (const [n, { id, name, level }] of LIST.entries()) {
    const sea = { giant: { kind: fish[level], width: 4 } };
    for (let i = 0; i < 180; i++) {
      const events = i === 0 ? [{ kind: "arrived" }] : [];
      if (i === 0 || i === 18) events.push({ kind: "find", state: i ? "found" : "comes", id, name, many: n + Number(i > 0), x: n % 2 ? 2 : -2, y: 5 });
      frames.push([{ phase: "running", depth: level, sea, view, you, creatures: [], giant: {} }, events]);
    }
  }
} else if (road) {
  const view = { x: 0, y: 5, wide: 15, tall: 10 }, you = { x: 0, y: 5, width: 1 };
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60, depth = t < 4 ? 7 : 8, of = fish[depth];
    const sea = { giant: { kind: of, width: 4 } }, giant = { state: "far", side: 1, of };
    const events = [], songs = [], creatures = [];
    if (i === 0 || i === 240) events.push({ kind: "arrived" });
    if (i === 30) events.push({ kind: "light", of: "angler", x: -3 });
    if (i === 43) events.push({ kind: "seen", id: 1 }, { kind: "bait", id: 1, x: -3, y: 5 });
    if (i >= 43 && i < 84) creatures.push({ kind: "angler", id: 1, x: -3, mood: i < 76 ? "winds" : "rushes", part: (i - 43) / 33 });
    for (const [start, from] of [[5, -110], [22, 7], [39, -80]]) {
      const since = t - start, x = start === 39 ? Math.min(8, from + 38 * since) : from;
      if (since === 0) events.push({ kind: "song", x, y: 5 });
      if (since >= 0 && since < 5) songs.push({ x, y: 5, since });
    }
    let carried = 0;
    for (const [from, to] of [[11, 17], [18, 19.5], [28, 29], [30, 32], [33, 34], [35, 37]]) {
      if (t === from || t === to) events.push({ kind: "ride", state: t === from ? "begins" : "ends", x: 0, y: 5 });
      if (t >= from && t < to) carried = .46 + .54 * Math.sin(Math.PI * (t - from) / (to - from));
    }
    frames.push([{ phase: "running", depth, sea, you, view, creatures, giant, songs, carried }, events]);
  }
} else if (fight) {
  const arrive = 22 + crownFrames / 60;
  const view = { x: 0, y: 5, wide: 15, tall: 10 }, you = { x: 0, y: 5, width: 1, vx: 0 };
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60, depth = t < 4 ? 0 : t < 14 ? 8 : t < arrive ? 11 : 12;
    const phase = t < 22 ? "running" : t < arrive ? "pulling" : "rests";
    const sea = { giant: { kind: fish[depth], width: 4 } };
    const giant = { state: "far", side: 1, of: fish[depth] };
    frames.push([{ phase, depth, sea, you, view, inside: t < 1.1 ? { by: 7, left: 1.1 - t } : null, creatures: [], giant }, []]);
  }
  const tell = (t, event) => frames[Math.round(t * 60)][1].push(event);
  tell(0, { kind: "swallowed", by: 7 });
  tell(1.1, { kind: "spat", id: 7, pearls: 2 });
  tell(4, { kind: "arrived" });
  tell(4.25, { kind: "song", x: -20, y: 6 });
  tell(9.25, { kind: "song", x: 20, y: 6 });
  tell(14, { kind: "arrived" });
  for (const [t, x, end] of [[15, -5, "misses"], [18.5, 5, "bitten"]]) {
    tell(t, { kind: "arm", state: "winds", x, y: 5, left: 5 });
    for (let i = 0; i < 51; i++) frames[t * 60 + i][0].creatures.push({ kind: "arm", mood: "winds", part: i / 51 });
    tell(t + .85, { kind: "arm", state: "reaches", x, y: 5, left: 5 });
    tell(t + 1.36, { kind: "arm", state: end, x, y: 5, left: end === "bitten" ? 4 : 5 });
  }
  tell(22, { kind: "won" });
  tell(22, { kind: "pull" });
  tell(22, { kind: "evolve", to: 12 });
  tell(22 + EVOLVES.begins + EVOLVES.goes * lasts(12), { kind: "evolved", form: 12 });
  tell(arrive, { kind: "arrived" });
} else if (details) {
  const view = { x: 0, y: 5, wide: 15, tall: 10 };
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60, depth = t < 6 ? 3 : t < 12 ? 4 : t < 15 ? 2 : t < 18 ? 4 : t < 21 ? 1 : t < 27 ? 7 : 0;
    const sea = { giant: { kind: fish[depth], width: 4 } };
    const you = { x: 0, y: t < 4 ? 2.5 * t : 5, width: 1, speed: 6, vx: 0 };
    const springs = t < 4 ? [{ x: 0, wide: 2, blows: 1, isJet: t > 2 }] : [];
    const creatures = [];
    if (t >= 12 && t < 18) creatures.push({ kind: t < 15 ? "cloak" : "seal", id: t < 15 ? 1 : 2, x: t < 15 ? -4 : 4, y: 5, blown: Math.min(1, (t % 3) * 2) });
    frames.push([{ phase: "running", depth, sea, tall: 10, you, view, springs, creatures, giant: {} }, []]);
  }
  const tell = (t, event) => frames[Math.round(t * 60)][1].push(event);
  for (const t of [0, 6, 12, 15, 18, 21, 27]) tell(t, { kind: "arrived" });
  tell(4, { kind: "leap", x: -2, width: 1, speed: 13 });
  tell(5, { kind: "splash", x: 3, width: 1, speed: 13 });
  for (const [t, state] of [[6.4, "slide"], [8, "off"], [9, "slide"], [10.1, "crack"]]) tell(t, { kind: "ice", state, x: 3 });
  for (const [t, of] of [[18.5, "barracuda"], [21.5, "ribbon"], [24.5, "angler"]]) tell(t, { kind: "light", of, x: t < 21 ? -5 : 4 });
  tell(27.25, { kind: "spat", id: 7, pearls: 2 });
  for (let i = 0; i < 6; i++) tell(28.5 + i * .21, { kind: "sip", x: i - 3, lost: true });
  tell(31, { kind: "hint" });
  tell(33, { kind: "content", row: 8 });
} else if (beds) {
  const view = { x: 0, wide: 15 }, you = { x: 0, width: 1 };
  for (let depth = 0; depth <= 12; depth++) {
    const sea = { giant: { kind: fish[depth], width: 4 } };
    for (let i = 0; i < (depth === 12 ? 60 : 18) * 60; i++) {
      const events = i === (depth === 12 ? crownFrames : 0) ? [{ kind: "arrived" }] : [];
      if (depth === 12 && i === 0) events.push({ kind: "won" });
      if (i === 420 && depth < 12) events.push({ kind: "cross", to: 1 });
      if (i === 780 && !depth) events.push({ kind: "cross", to: 2 });
      const place = depth === 12 || i < 420 ? 0 : !depth && i >= 780 ? 2 : 1;
      const phase = depth < 12 ? "running" : i < crownFrames ? "pulling" : "rests";
      frames.push([{ phase, depth, since: i / 60, place, sea, you, view, creatures: [], giant: {} }, events]);
    }
  }
} else if (calls) {
  for (const [depth, of] of fish.entries()) {
    const sea = { id: depth ? "coral-garden" : "tide-pool", giant: { kind: of, width: 4 } };
    const view = { x: 0, wide: 15 }, you = { x: 0, width: 1 };
    for (let i = 0; i < 540; i++) {
      const giant = { of, state: i < 252 ? "shadow" : "rests", side: depth % 2 ? -1 : 1, bed: i < 360 ? -20 : 20 };
      const events = i === 0 ? [{ kind: "start" }] : [];
      if (i === 12 || i === 252) events.push({ kind: "giant", state: giant.state });
      frames.push([{ phase: "running", depth, place: 0, sea, you, view, creatures: [], giant }, events]);
    }
  }
} else if (evolve) {
  const view = { x: 0, wide: 15 }, you = { x: 0, y: 5, width: 2, pitch: 0, roll: 1 };
  for (let to = 0; to <= 12; to++) {
    const sea = { giant: { width: 4 }, places: [] };
    const arrive = 12 + Math.ceil(VIEW.pulls * lasts(to) * 60);
    for (let i = 0; i < (lasts(to) > 1 ? 360 : 240); i++) {
      const events = i === 0 ? [{ kind: "start" }] : [];
      if (to === 12 && i === 12) events.push({ kind: "won" });
      if (i === 12) events.push(...(to ? [{ kind: "pull" }, { kind: "evolve", to }] : [{ kind: "cross", to: 2 }]));
      if (to && i === arrive) events.push({ kind: "arrived" });
      const phase = to && i >= 12 && i < arrive ? "pulling" : to === 12 && i >= arrive ? "rests" : "running";
      const depth = Math.max(0, to - Number(i < arrive));
      frames.push([{ phase, depth, since: (i - 12) / 60, sea, you, view, creatures: [], giant: {} }, events]);
    }
  }
} else if (meals) {
  const sea = { id: "tide-pool", giant: { width: 5 }, places: [] }, view = { x: 0, wide: 15 };
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60, elapsed = t - 20, breath = Math.max(0, 1 - elapsed / 1.7);
    const dash = elapsed >= 0 && elapsed < 2 ? Math.min(1, (elapsed + dt) / .12, .05 + breath / .35) : 0;
    const you = { x: 0, y: 5, pitch: 0, roll: 1, width: 1 + Math.min(1.75, t / 10), dash, breath: Math.min(1, breath) };
    frames.push([{ phase: "running", depth: 0, sea, you, view, creatures: [], giant: {} }, []]);
  }
  const tell = (at, event) => frames[Math.round(at * 60)][1].push(event);
  function bite(at, id, of, weight, row = 0) {
    const width = (weight * .7 + .3) * frames[Math.round(at * 60)][0].you.width;
    tell(at, { kind: "gulp", of, id, x: Math.sin(id) * 2, y: 5, width, row, colour: id % 5, weight, isFeast: row === 4 });
  }
  tell(0, { kind: "start" });
  for (let i = 0; i < 10; i++) bite(.5 + i * 1.25, i, ["bean", "shrimp", "gummy"][i % 3], [.21, .37, .69][i % 3]);
  for (let i = 0; i < 8; i++) bite(13.25 + i * .105, 10 + i, "gummy", .51, i);
  bite(17, 18, "shark", .97);
  tell(20, { kind: "dash", state: "begins", x: -1 });
  tell(22, { kind: "dash", state: "empty", x: -1 });
} else if (places) {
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
    [54.4, [{ kind: "sock", state: "done", id: 10 }, { kind: "pull" }, { kind: "evolve", to: 1 }]],
    [58.8, [{ kind: "arrived" }]],
  ]);
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60, here = t < 14 || t >= 58.8 ? 0 : t < 34 ? 1 : 2;
    const phase = t >= 54.4 && t < 58.8 ? "pulling" : "running";
    const you = { x: 0, width: 1 + .9 * here, sockOf: t >= 52 && t < 54.4 ? 10 : 0 };
    const sea = { id: t < 58.8 ? "tide-pool" : "coral-garden", giant: { width: 5 } };
    const giant = { id: 10, side: t < 34 ? -1 : 1, of: here === 1 ? "corsair" : "carp" };
    const creatures = [];
    if (t >= 4 && t < 5.8) creatures.push({ id: 8, kind: "puffer", x: -4, mood: t < 5 ? "winds" : "rushes", part: t - 4 });
    if (t >= 9 && t < 9.65) creatures.push({ id: 9, kind: "puffer", x: 4, mood: "winds", part: t - 9 });
    frames.push([{ phase, depth: t < 58.8 ? 0 : 1, place: here, sea, you, giant, creatures, view: { x: 0, wide: 15 } }, events.get(t) ?? []]);
  }
} else {
  await loadLater();
  const { keptAt } = await import("../tests/kraken.ts");
  const seed = kraken ? 55 : 14, counts = {}, mine = new Mine();
  const rules = createRules(kraken ? { seed, runs: 9, aspect: 1.6, kept: keptAt(seed) } : { seed, runs: 5, width: 2, aspect: 1.6 });
  const hand = kraken ? HANDS.middle(seed) : player({ ...SKILLS.greedy, taps: 8 }, seed);
  if (kraken) rules.press();
  for (let i = 0; i < seconds * 60; i++) {
    const step = rules.step(dt, hand(rules, dt));
    mine.step(dt, rules.truth, step, rules.truth.you.vx, rules.truth.you.vy, .4);
    const events = [...step, ...mine.beats];
    for (const e of events) {
      counts[e.kind] = (counts[e.kind] ?? 0) + 1;
      if (["seen", "swallowed", "spat", "sock", "pull", "arrived", "giant", "cross", "arm", "won"].includes(e.kind)) console.log((i * dt).toFixed(2), e.kind, e.state ?? e.to ?? "");
    }
    frames.push(snapshot(rules.truth, events));
  }
  console.log(counts);
  if (kraken) {
    const arms = frames.flatMap(([, events]) => events.filter(e => e.kind === "arm"));
    assert.deepEqual(arms.filter(e => e.state === "bitten").map(e => e.left), [4, 3, 2, 1, 0]);
    for (const state of ["comes", "winds", "reaches", "misses", "holds", "ends"]) assert(arms.some(e => e.state === state), state);
    assert.equal(counts.won, 1);
    assert.equal(counts.evolve, 1);
  } else {
    for (const cue of ["gulp", "bump", "seen", "swallowed", "spat", "sock", "pull", "arrived"]) assert(counts[cue], cue);
    assert(frames.some(([, events]) => events.filter(e => e.kind === "gulp").length > 1), "shoal");
  }
}
if (meals || evolve) {
  const mine = new Mine();
  for (const [truth, events] of frames) {
    mine.step(dt, truth, events, 0, 0, .4);
    events.push(...mine.beats);
  }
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
  const stats = await page.evaluate(({ rate, hasBeats }) => {
    const frames = window.framesToPlay;
    const context = window.context = new OfflineAudioContext(2, frames.length * rate / 60, rate);
    const music = window.sound.score(context, hasBeats);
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
    return { voices: music.most, mealVoices: music.mostMeals, average: total / times.length, event95: busy[Math.floor(busy.length * .95)], peak: Math.max(...times), over };
  }, { rate, hasBeats: frames.some(([, events]) => events.some(e => e.kind === "evolved" || e.kind === "snap" && "row" in e)) });
  if (session) await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  console.log(session ? "4x slower" : "normal", stats);
  assert(stats.voices <= 14 && stats.mealVoices <= 3 && stats.average < 1 && stats.event95 <= 1.01);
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
  const path = `.shots/jelly-gulp${catches ? "-catches" : finds ? "-finds" : kraken ? "-kraken" : road ? "-road" : fight ? "-fight" : details ? "-details" : beds ? "-beds" : calls ? "-calls" : evolve ? "-evolve" : meals ? "-meals" : places ? "-places" : ""}${name === "chromium" ? "" : "-" + name}.wav`;
  assert.equal(input.length, 8 * seconds * rate);
  const file = spawnSync("ffmpeg", ["-y", "-hide_banner", "-nostats", "-f", "f32le", "-ar", String(rate), "-ac", "2", "-i", "-", "-af", `afade=t=out:st=${seconds - .6}:d=0.6,ebur128=peak=true:framelog=verbose`, "-c:a", "pcm_s16le", path], { input });
  assert.equal(file.status, 0, String(file.stderr));
  const summary = String(file.stderr).split("Summary:").at(-1);
  console.log(path, summary);
  const peak = Number(summary.match(/Peak:\s+([-\d.]+)/)?.[1]);
  assert(peak < -2);
  if (meals) {
    assert.equal(stats.mealVoices, 3);
    // Eight at once. Give the picture a deliberately late snap and pop.
    // A predator's snap, a timer, or an older mouthful must not steal either.
    const check = await page.evaluate(async () => {
      const ctx = new OfflineAudioContext(2, 48000, 48000), mix = window.sound.score(ctx, true);
      const scene = { ...window.framesToPlay[0][0], phase: "waiting" };
      const fish = Array.from({ length: 8 }, (_, row) => ({ kind: "gulp", of: "gummy", colour: 3, row, weight: .6, x: row === 7 ? 7 : -7 }));
      mix.hear(0, scene, fish);
      mix.hear(.18, scene, []);
      mix.hear(.24, scene, [{ kind: "snap", by: 11, id: 12 }]);
      mix.hear(.31, scene, [{ ...fish[7], kind: "snap" }]);
      mix.hear(.36, scene, [{ ...fish[0], kind: "snap" }]);
      mix.hear(.45, scene, []);
      mix.hear(.65, scene, [{ ...fish[7], kind: "pop" }]);
      const out = await ctx.startRendering();
      const peak = (channel, start, end) => out.getChannelData(channel).subarray(start * 48000, end * 48000).reduce((max, v) => Math.max(max, Math.abs(v)), 0);
      return [peak(1, .18, .30), peak(1, .31, .36), peak(0, .31, .39), peak(1, .5, .65), peak(1, .65, .73)];
    });
    const [early, snap, other, between, pop] = check;
    assert(early < .001 && snap > .1 && other < snap / 3 && between < .001 && pop > .05, String(check));
    // A fish still outside the lips can keep them open. No second gulp
    // has arrived yet when the body sends the first snap.
    const among = await page.evaluate(async () => {
      const ctx = new OfflineAudioContext(1, 48000, 48000), mix = window.sound.score(ctx, true);
      const scene = { ...window.framesToPlay[0][0], phase: "waiting" };
      const meal = { row: 0, weight: .5, colour: 1, isFeast: false };
      mix.hear(0, scene, [{ ...meal, kind: "gulp", of: "gummy", x: 0 }]);
      mix.hear(.19, scene, [{ ...meal, kind: "snap", isAmong: true }]);
      mix.hear(.41, scene, [{ ...meal, kind: "pop" }]);
      const pcm = (await ctx.startRendering()).getChannelData(0);
      return pcm.subarray(.18 * ctx.sampleRate).reduce((peak, v) => Math.max(peak, Math.abs(v)), 0);
    });
    assert(among < .001);
    const beats = kind => frames.flatMap(([, events], i) => i >= 13 * 60 && i < 16 * 60 && events.some(e => e.kind === kind) ? [i / 60] : []);
    const level = at => 10 * Math.log10((energy(at, .04, 0) + energy(at, .04, 1)) / (.08 * rate));
    const levels = beats("snap").map(level), pops = beats("pop"), content = beats("content");
    console.log("Shoal at each snap in dBFS", levels.map(n => n.toFixed(1)));
    assert.equal(levels.length, 8);
    assert.equal(pops.length, 8);
    assert.equal(content.length, 1);
    assert(levels.at(-1) > -23 && Math.max(...levels.slice(0, -1)) < levels.at(-1) - 12);
    assert(level(pops.at(-1)) > -27 && level(content[0] + .08) > -25);
    console.log("Meals in LUFS", loudness(0, 13), loudness(13, 3), loudness(16.5, 2.5));
    for (const [label, start, end] of [["singles", 0, 13], ["shoal", 13, 16], ["hunter", 16.5, 19], ["dash", 19.7, 23]]) {
      const section = spawnSync("ffmpeg", ["-y", "-hide_banner", "-ss", String(start), "-t", String(end - start), "-i", path, "-af", `afade=t=in:d=0.04,afade=t=out:st=${end - start - .08}:d=0.08`, path.replace("meals", label)]);
      assert.equal(section.status, 0, String(section.stderr));
    }
  }
  function energy(at, duration, side) {
    let power = 0;
    for (let i = Math.round(at * rate); i < Math.round((at + duration) * rate); i++) power += input.readFloatLE(i * 8 + 4 * side) ** 2;
    return power;
  }
  function strength(at, hz, length) {
    let a = 0, b = 0;
    for (let i = Math.round(at * rate); i < (at + length) * rate; i++) {
      const v = input.readFloatLE(i * 8) + input.readFloatLE(i * 8 + 4), phase = 2 * Math.PI * i * hz / rate;
      a += v * Math.sin(phase);
      b += v * Math.cos(phase);
    }
    return Math.hypot(a, b);
  }
  if (catches) {
    const levels = [0, 3, 6, 9, 12].map(t => loudness(t, 2.5));
    const rms = (t, length) => 10 * Math.log10((energy(t, length, 0) + energy(t, length, 1)) / (2 * length * rate));
    console.log("Four mouths and one arm in LUFS", levels);
    // A large meal in --meals measures -25 LUFS over the same 2.5 seconds.
    assert(levels.every(n => Math.abs(n + 25) < 1.5));
    function strongest(at, low, high) {
      let best = 0, peak = 0;
      for (let hz = low; hz <= high; hz += 4) {
        const power = strength(at, hz, .04);
        if (power > peak) best = hz, peak = power;
      }
      return best;
    }
    const releases = [], gulps = [];
    for (let i = 0; i < 5; i++) {
      const at = i * 3;
      const parts = [.51, .71, 1.18, 1.35, 1.55].map(t => rms(at + t, .12));
      console.log("Lips, gulp, cheeks, release, pearl in dBFS", parts.map(n => n.toFixed(1)));
      const [lips, gulp, cheeks, release, pearl] = parts;
      if (i < 4) {
        assert(lips > -24 && gulp > -27 && cheeks > -31);
        releases.push(release);
        gulps.push(strongest(at + .72, 120, 280));
      } else assert(release < Math.min(...releases) - 3 && release > -32);
      const from = strongest(at + 1.548, 300, 760), to = strongest(at + 1.66, 300, 760);
      console.log("Falling pearl in Hz", from, to);
      assert(pearl > -30 && from > 1.15 * to);
    }
    // The two wider hunters have a lower voice, even with the variation.
    assert(Math.max(gulps[1], gulps[3]) < Math.min(gulps[0], gulps[2]));
  }
  if (finds) {
    assert.equal(energy(0, .15, 0) + energy(0, .15, 1), 0);
    const levels = LIST.map((_, i) => {
      const t = 3 * i + .3;
      return 10 * Math.log10((energy(t, 1, 0) + energy(t, 1, 1)) / (2 * rate));
    });
    console.log("24 finds, first second in dBFS", levels.map(n => n.toFixed(1)));
    assert(Math.min(...levels) > -36 && Math.max(...levels) < -24);
    assert(Math.max(...levels) - Math.min(...levels) < 5);
  }
  if (road) {
    const side = t => 10 * Math.log10(energy(t, 1, 0) / energy(t, 1, 1));
    const power = t => energy(t, 2, 0) + energy(t, 2, 1);
    const fuller = 10 * Math.log10(power(23) / power(6));
    console.log("Near over far in dB", fuller, "left minus right in dB", [6, 23, 40, 42].map(side));
    assert(fuller > 3 && side(6) > 6 && side(23) < -6 && side(40) > 4 && side(42) < -4);
  }
  if (fight) {
    const power = t => energy(t, .05, 0) + energy(t, .05, 1);
    assert(power(.14) < 1e-8 && power(.25) > 1);
    const side = t => 10 * Math.log10(energy(t, 2, 0) / energy(t, 2, 1));
    console.log("Songs left minus right in dB", side(5), side(10));
    assert(side(5) > 6 && side(10) < -6);
    // Compare the same high note before and after the lips close.
    const [clear, dull] = await page.evaluate(async () => {
      const ctx = new OfflineAudioContext(2, 96000, 48000), mix = window.sound.score(ctx, true);
      const scene = window.framesToPlay[0][0];
      mix.hear(0, scene, [{ kind: "swallowed" }, { kind: "hint" }]);
      mix.hear(1.6, scene, [{ kind: "hint" }]);
      const out = (await ctx.startRendering()).getChannelData(0);
      return [0, 1.6].map(t => out.subarray((t + .04) * 48000, (t + .19) * 48000).reduce((p, v) => p + v * v, 0));
    });
    console.log("Belly attenuation in dB", 10 * Math.log10(clear / dull));
    assert(clear > 1.5 * dull && dull > 0);
  }
  if (details) {
    const level = t => 10 * Math.log10((energy(t, .37, 0) + energy(t, .37, 1)) / (.74 * rate));
    assert(level(5) > level(4) + 2 && level(10.1) > level(7) + 2);
    assert(level(7) > level(8.6) + 4);
    for (const t of [1.3, 2.6, 12.2, 15.2, 18.5, 21.5, 24.5, 27.25, 28.5, 29.35, 31, 33]) assert(level(t) > -36, String(t));
  }
  if (beds) {
    const power = t => energy(t, 5, 0) + energy(t, 5, 1);
    const levels = Array.from({ length: 13 }, (_, i) => 10 * Math.log10(power(18 * i + 1) / (10 * rate)));
    console.log("First shade of each sea and ending in dBFS", levels.map(n => n.toFixed(1)));
    assert(levels.every(Number.isFinite));
    const evening = 12 * 18 + 1.12;
    const rise = [0, 1, 2, 3].map(t => loudness(evening + t, 1));
    const windows = Array.from({ length: 11 }, (_, i) => loudness(evening + 4 + i * 5, 5));
    console.log("Evening rise, then five-second windows in LUFS", rise, windows, loudness(evening + 4, 54));
    // The breath falls away over the first two seconds as the notes rise.
    assert(Math.max(rise[0], rise[1]) < rise[2] - 3 && rise[2] < rise[3] - 1);
    assert(Math.abs(rise[3] + 29) <= 1.5);
    assert(windows.every(n => Math.abs(n + 29) <= 1.5));
  }
  if (calls) {
    const whale = 9 * fish.indexOf("blue"), balance = at => 10 * Math.log10(energy(at, 1, 0) / energy(at, 1, 1));
    console.log("Whale left minus right in dB", balance(whale + 4.9), balance(whale + 6.5));
    assert(balance(whale + 4.9) > 6 && balance(whale + 6.5) < -6);
    for (const [i, of] of fish.entries()) {
      const power = t => energy(i * 9 + t, 3, 0) + energy(i * 9 + t, 3, 1);
      const difference = 10 * Math.log10(power(.2) / power(4.2));
      console.log(of, difference.toFixed(1), "dB softer at rest");
      assert(difference > 1, of);
    }
  }
  function loudness(at, seconds) {
    const result = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(at), "-t", String(seconds), "-i", path, "-af", "ebur128=framelog=verbose", "-f", "null", "-"]);
    return Number(String(result.stderr).match(/I:\s+([-\d.]+) LUFS/)?.[1]);
  }
  if (kraken) {
    // Check each rising note in the mix with its simultaneous tip gulp.
    const note = (t, hz) => strength(t + .135, hz, .21);
    for (const [i, [, events]] of frames.entries()) {
      const bite = events.find(e => e.kind === "arm" && e.state === "bitten");
      if (!bite) continue;
      const hz = 196 * 2 ** ([17, 15, 12, 10, 7][bite.left] / 12), t = i / 60;
      assert(note(t, hz) > 2 * Math.max(note(t, .94 * hz), note(t, 1.06 * hz)), String(hz));
    }
    const win = frames.findIndex(([, events]) => events.some(e => e.kind === "won")) / 60;
    const level = (t, length) => 10 * Math.log10((energy(t, length, 0) + energy(t, length, 1)) / (2 * length * rate));
    const gap = level(win + .135, .08), breath = level(win + .32, .18);
    const after = kind => frames.findIndex(([, events], i) => i / 60 >= win && events.some(e => e.kind === kind)) / 60 - win;
    const duration = after("arrived"), settled = after("evolved");
    assert(Math.abs(duration - 4.03) < .02 && Math.abs(settled - 2.45) < .02);
    const crown = loudness(win, duration), evening = loudness(win + 5, 5);
    const meter = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(win), "-t", "6", "-i", path, "-af", "ebur128", "-f", "null", "-"]);
    const windows = Array.from(String(meter.stderr).matchAll(/ M:\s*(-?[\d.]+)/g), m => Number(m[1]));
    // Each report ends a 400 ms window, starting with a report at 100 ms.
    const crest = Math.max(...windows), when = (windows.indexOf(crest) - 1) / 10;
    console.log("Storm break, breath in dBFS", gap, breath, "crown, evening in LUFS", crown, evening, "momentary", crest, "at", when);
    assert(gap < -65 && breath > gap && crown <= -17 && Math.abs(evening + 29) <= 1);
    assert(crest <= -17 && Math.abs(when - 2.22) < .12);
    const tail = windows.slice(Math.ceil(settled * 10) + 2);
    assert(tail.length > 30 && Math.min(...tail) > -33 && tail.every((n, i) => !i || n < tail[i - 1] + 1));
    const last = frames.findLastIndex(([, events]) => events.some(e => e.kind === "arm" && e.state === "bitten")) / 60;
    const clip = spawnSync("ffmpeg", ["-y", "-hide_banner", "-ss", String(last - .35), "-i", path, "-af", "afade=t=in:d=0.08", path.replace("kraken", "ending")]);
    assert.equal(clip.status, 0, String(clip.stderr));
  }
  if (evolve) {
    const levels = [loudness(.2, 2.6)];
    for (const [i, [, events]] of frames.entries()) {
      const change = events.find(e => e.kind === "evolve");
      if (!change) continue;
      const at = i / 60, until = kind => (frames.findIndex(([, ev], n) => n >= i && ev.some(e => e.kind === kind)) - i) / 60;
      const opens = until("evolved"), duration = until("arrived");
      levels.push(loudness(at, duration));
      if (lasts(change.to) > 1) {
        const power = t => 10 * Math.log10((energy(t, .2, 0) + energy(t, .2, 1)) / (.4 * rate));
        const envelope = Array.from({ length: Math.floor((duration - .2) * 60) + 1 }, (_, frame) => power(at + frame / 60));
        const crest = Math.max(...envelope), when = envelope.indexOf(crest) / 60 + .1;
        console.log(change.to, "evolved", opens, "200 ms peak at", when, "arrives", duration, "peak and tail in dBFS", crest, envelope.at(-1));
        const target = change.to === 12 ? 2.22 : opens;
        assert(Math.abs(when - target) < .2 && envelope.at(-1) < crest - 9);
      }
    }
    console.log("Crossing and all twelve forms in LUFS", levels);
    const great = [4, 7, 10], small = levels.filter((_, i) => i && i < 12 && !great.includes(i));
    assert(levels[12] <= -17 && levels[12] > -24);
    assert(small.every(n => Math.abs(n + 19) < .8));
    assert(great.every(i => Math.abs(levels[i] + 17) < .8));
    assert(levels[0] + 3 < Math.min(...small));
    assert(Math.max(...small) + 1.5 < Math.min(...great.map(i => levels[i])));
  }
  if (places) {
    const levels = [14, 34, 54.4].map(at => loudness(at, 2));
    console.log("Reef, blue, carp (first two seconds in LUFS)", levels);
    assert(levels[0] + 2 < levels[1] && levels[1] + 3 < levels[2]);
  }
  for (const [low, high] of [[20, 100], [100, 400], [400, 1500], [1500, 4000], [4000, 16000]]) {
    const result = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", path, "-af", `highpass=f=${low},lowpass=f=${high},volumedetect`, "-f", "null", "-"]);
    console.log(low, high, "Hz", String(result.stderr).match(/mean_volume: (.*)/)?.[1]);
  }
} finally { await browser.close(); }
