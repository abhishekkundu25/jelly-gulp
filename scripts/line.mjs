// A bad line, with the game as it is built: node scripts/line.mjs [cases] [seeds]. Part of `npm run check`.
// Somebody dashes through the first level and grows quicker than anybody could, while the files that come late come slowly, fail at first, or never come.
// There is always somebody to eat, nobody comes in the shape of somebody else, and as soon as the files are there one gets into the next sea. The clock is ours, for the line as well.
import { serve, serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
/** `speed` in bytes a second, `fails` how often each late file fails, `lost` which one never comes, `ends` seconds that are played, `gets` whether one has to get to the second level. */
const CASES = {
  slow: { speed: 20000, fails: 1, ends: 150, gets: true },
  crawls: { speed: 1500, fails: 0, ends: 150, gets: true },
  breaks: { speed: 200000, fails: 3, ends: 150, gets: true },
  pool: { speed: 200000, fails: 0, lost: /assets\/pool-/, ends: 150, gets: false },
  later: { speed: 200000, fails: 0, lost: /assets\/later-/, ends: 150, gets: false },
};
/** What comes before the first picture. */
const FIRST = /assets\/(index|rules|looks|bodies)-/;
/** Seconds without anything to eat in the picture that are too many. */
const EMPTY = 5;
const [names = Object.keys(CASES).join(), seeds = "3"] = process.argv.slice(2), game = await serve(), source = await serveSource(), browser = await chromium.launch();
/** Goes into the page before anything else: its pictures come one after the other without a pause, and whoever waits for seconds waits for ours. */
const clock = () => {
  const waiting = [], turns = new MessageChannel(), later = [], usual = window.setTimeout.bind(window);
  let now = 0, id = 0;
  window.at = () => now / 1000;
  window.requestAnimationFrame = (call) => (waiting.push(call), ++id), window.cancelAnimationFrame = () => {};
  window.setTimeout = (call, much = 0, ...more) => (much < 500 ? usual(call, much, ...more) : (later.push([now + much, call]), 0));
  turns.port1.onmessage = () => {
    now += 1000 / 60;
    try { for (const call of waiting.splice(0)) call(now); } catch (error) { window.breaks?.(); throw error; }
    for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= now) later.splice(i, 1)[0][1]();
    window.after?.();
    usual(() => turns.port2.postMessage(0));
  };
  turns.port2.postMessage(0);
};
async function play(name, seed) {
  const { speed, fails, lost, ends, gets } = CASES[name], context = await browser.newContext({ viewport: { width: 640, height: 400 }, serviceWorkers: "block" }), page = await context.newPage(), errors = [], failed = new Map();
  let free = 0, isDone = false;
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 200))), await page.addInitScript(clock);
  let now = 0;
  const wait = () => new Promise((done) => setTimeout(done, 25)), clocks = (async () => { while (!isDone) now = await page.evaluate(() => window.at()).catch(() => now), await wait(); })();
  await page.route(`${game.url}assets/**`, async (route) => {
    const url = route.request().url();
    if (FIRST.test(url)) return route.continue();
    if (lost?.test(url)) return route.fulfill({ status: 503 }).catch(() => {});
    if ((failed.get(url) ?? 0) < fails) return failed.set(url, (failed.get(url) ?? 0) + 1), route.fulfill({ status: 503 }).catch(() => {});
    // One file after the other, as over one thin line.
    const got = await route.fetch().catch(() => null), body = await got?.body().catch(() => null);
    if (!body) return;
    const size = game.files.findLast(([file]) => url.endsWith(file))?.[1] ?? body.length, comes = (free = Math.max(free, now) + 0.3 + size / speed);
    while (!isDone && now < comes) await wait();
    await route.fulfill({ response: got, body }).catch(() => {});
  });
  await page.goto(`${game.url}?new`), await page.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 60000 });
  const told = await page.evaluate(async ([seed, ends, url]) => {
    const { rules, hand, ready } = window.gulp, { truth } = rules, { HANDS } = await import(`${url}tests/hands.ts`), by = HANDS.good(seed), words = new Set(), wrong = new Set(), lines = document.querySelector("#page");
    let empty = 0, longest = 0, when = 0, waited = 0, crossed = 0, there = 0, place = 0; const from = window.at();
    hand.wish = (dt) => by(rules, dt), rules.press();
    return new Promise((done) => { const stops = () => { window.after = null, done({ longest, when, waited, crossed, there, place: truth.place, words: [...words], wrong: [...wrong] }); }; window.breaks = stops, window.after = () => {
      const { you, view, creatures } = truth, time = window.at() - from;
      if (truth.phase === "over") rules.press();
      if (truth.phase === "running" && !truth.inside) {
        // Quicker than anybody could, and nobody spits this one out.
        you.full *= 1.0004, you.pearls = 3;
        const isThere = creatures.some((one) => one.fit === "food" && !one.heldBy && Math.abs(one.x - view.x) < 0.5 * view.wide && Math.abs(one.y - view.y) < 0.5 * view.tall);
        empty = isThere ? 0 : empty + 1 / 60; if (empty > longest) longest = empty, when = time;
        for (const { kind, heldBy } of creatures) if (!heldBy && !ready.known.has(kind)) wrong.add(kind);
      }
      waited = Math.max(waited, truth.waits); for (const [, line] of lines.innerText.matchAll(/^(The next sea (?:is|did).*)$/gm)) words.add(line);
      if (truth.place > place && !crossed) crossed = time;
      if (truth.depth && !there) there = time;
      if (time > ends || (there && time > there + 12)) stops();
    }; });
  }, [seed, ends, source.url]);
  isDone = true, await clocks, await context.close();
  return { name, seed, gets, errors, ...told };
}
const jobs = names.split(",").flatMap((name) => seeds.split(",").map((seed) => [name, Number(seed)])), all = [];
await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = jobs.shift()); ) all.push(await play(...job)); }));
let isBad = false;
for (const one of all.sort((a, b) => a.name.localeCompare(b.name))) {
  const bad = [one.errors.length && `errors: ${one.errors.join(" | ")}`, one.longest > EMPTY && "an empty sea", one.wrong.length && `not ready: ${one.wrong}`, one.gets && !one.there && "never got into the second level", !one.gets && (one.there ? "went on without its files" : !one.words.length && "never said why")].filter(Boolean);
  if (bad.length) isBad = true;
  console.log(`${bad.length ? "BAD " : "ok  "} ${one.name} ${one.seed}: next place after ${one.crossed.toFixed(0)} s, next sea after ${one.there ? `${one.there.toFixed(0)} s` : "never"}, waited ${one.waited.toFixed(0)} s, longest without food ${one.longest.toFixed(1)} s (at ${one.when.toFixed(0)}) ${one.words.join(" / ")} ${bad.join("; ")}`);
}
await browser.close(), game.close(), await source.close(), process.exit(isBad ? 1 : 0);
