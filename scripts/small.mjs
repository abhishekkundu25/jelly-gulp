// The whole game with as little room on the stack as a phone has: node scripts/small.mjs [levels, from 1 on]. Part of `npm run check`.
// A phone has a seventh of the room of a computer, so what is handed over in one call, or calls itself too deep, breaks there and nowhere else. This is WebKit with the room of an iPhone.
// A hand of code plays through each level into the next, with its evolution and at the end the fight, and then all finds are looked at on the shelf. Nothing may break, not once.
import { clock } from "./clock.mjs";
import { serve, serveSource } from "./serve.mjs";
import { webkit } from "./silent.mjs";
import { LIST } from "../src/finds/list.ts";
const ROOM = "1048576", LONGEST = 130, [levels = "1,2,3,4,5,6,7,8,9,10,11,12,shelf,faults"] = process.argv.slice(2);
const game = await serve(), source = await serveSource(), browser = await webkit.launch({ env: { ...process.env, JSC_maxPerThreadStackUsage: ROOM, __XPC_JSC_maxPerThreadStackUsage: ROOM } });
let isBad = false;
function tell({ name, text, faults, isOver }) {
  if (faults.size || !isOver) isBad = true;
  console.log(`${faults.size || !isOver ? "BAD " : "ok  "} ${name}: ${text}${[...faults].map(([what, many]) => `\n       ${many}x ${what}`).join("")}`);
}
async function open(query, keeps = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 640 }, serviceWorkers: "block" }), page = await context.newPage(), faults = new Map();
  const fault = (text) => faults.set(text, (faults.get(text) ?? 0) + 1);
  page.on("pageerror", (error) => fault(`${error.message} ${(error.stack ?? "").split("\n")[0]}`.slice(0, 160))), page.on("console", (one) => { if (one.type() === "error") fault(one.text().slice(0, 160)); });
  await page.addInitScript(clock), await page.addInitScript((keeps) => { for (const [name, value] of Object.entries(keeps)) localStorage.setItem(name, JSON.stringify(value)); }, keeps);
  await page.goto(`${game.url}${query}`), await page.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 60000 });
  return { page, faults, close: () => context.close() };
}
/** How many things may be handed over in one call. */
const room = (page) => page.evaluate(() => { const many = (...all) => all.length; let n = 1000; try { for (; n < 2e6; n = Math.floor(1.1 * n)) many(...new Array(n).fill(0)); } catch { /* That is it. */ } return n; });
async function level(depth, seed = 5) {
  const { page, faults, close } = await open(`?seed=${seed}&runs=9${depth ? `&depth=${depth}&width=1.3` : ""}`);
  const told = await page.evaluate(async ([url, from, LONGEST, seed]) => {
    const { rules, hand } = window.gulp, { truth } = rules, { HANDS } = await import(`${url}tests/hands.ts`), by = HANDS.good(seed), start = window.at(), kinds = new Set();
    let there = 0, last = -1, stood = 0;
    hand.wish = (dt) => by(rules, dt), rules.press();
    return new Promise((done) => {
      const ends = () => { window.after = null, done({ level: truth.depth + 1, seconds: window.at() - start, kinds: kinds.size, stood }); };
      window.after = () => {
        if (truth.phase === "over" || (truth.phase === "waiting" && window.at() > start + 1)) rules.press();
        if (truth.phase === "running" && !truth.inside) truth.you.full = Math.max(truth.you.full, Math.min(truth.sea.giant.width / 1.62, 1.0008 * truth.you.full)), truth.you.pearls = 3;
        for (const { kind } of truth.creatures) kinds.add(kind);
        stood = truth.time === last && truth.phase === "running" ? stood + 1 : stood, last = truth.time;
        if (truth.depth > from && !there) there = window.at();
        if ((there && window.at() > there + 5) || window.at() > start + LONGEST) ends();
      };
    });
  }, [source.url, depth, LONGEST, seed]);
  await close();
  // Now and then the hand does not find the way behind the great fish in time, in every version. That is no fault: somebody else tries it once more.
  if (told.level <= depth + 1 && !faults.size && seed === 5) return level(depth, 6);
  return { name: `level ${depth + 1}`, text: `into level ${told.level} after ${told.seconds.toFixed(0)} s, ${told.kinds} kinds${seed === 5 ? "" : ", at the second try"}`, faults, isOver: told.level > depth + 1 };
}
async function shelf() {
  const { page, faults, close } = await open("?seed=5&runs=9", { "jelly-gulp.finds": { found: LIST.map(({ id }) => id), fresh: [], waits: {}, deep: 11, visit: { of: -1, ids: [] } } });
  const drawn = await page.evaluate(async () => {
    const soon = (test) => new Promise((done) => { window.after = () => test() && ((window.after = null), done()); });
    let until = window.at() + 60;
    await soon(() => gulp.finds || window.at() > until), gulp.finds.shelf.open(true);
    // All that is drawn on it, until nothing new comes for some seconds.
    const kinds = new Set(); let many = 0; until = window.at() + 8;
    await soon(() => { for (const { kind } of gulp.finds.scene(0).instead?.all ?? []) kinds.add(kind); if (kinds.size > many) (many = kinds.size), (until = window.at() + 8); return window.at() > until; });
    return [...kinds];
  });
  const handed = await room(page);
  await close();
  return { name: "shelf", text: `${drawn.length} shapes of finds drawn, room for ${handed} things in one call`, faults, isOver: handed < 200000 && drawn.length >= LIST.length };
}
/** What fails on purpose is told once and stops nobody: the time goes on, and who cannot think is gone. */
async function faults() {
  const { page, faults: told, close } = await open("?seed=5&runs=9");
  const { goesOn, isGone } = await page.evaluate(async () => {
    const { rules, water, bodies } = gulp, { truth } = rules, wait = (seconds) => new Promise((done) => { const until = window.at() + seconds; window.after = () => { truth.you.safe = 9, truth.you.pearls = 3; if (window.at() > until) window.after = null, done(); }; });
    rules.press(), await wait(4);
    const from = truth.time, near = truth.creatures.filter(({ shoal, heldBy }) => shoal && !heldBy), [first, second] = near;
    first.shoal = null, second.colour = 99;
    const { step } = water, { step: moves } = bodies, breaks = () => { throw new Error("on purpose"); };
    water.step = breaks, bodies.step = breaks, await wait(1), water.step = step, bodies.step = moves, await wait(3);
    return { goesOn: truth.time - from, isGone: !truth.creatures.includes(first) };
  });
  await close();
  const wanted = [...told].filter(([what, many]) => what.startsWith("Failed: ") && many === 1).length;
  return { name: "faults", text: `the time goes on for ${goesOn.toFixed(1)} of 4 s, who cannot think is ${isGone ? "gone" : "STILL THERE"}, ${wanted} faults told once`, faults: wanted === told.size && wanted >= 4 ? new Map() : told, isOver: goesOn > 3.8 && isGone };
}
const jobs = levels.split(","), EXTRA = { shelf, faults };
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.shift()); ) tell(await (EXTRA[job]?.() ?? level(job - 1)).catch((error) => ({ name: job, text: String(error).slice(0, 200), faults: new Map(), isOver: false }))); }));
await browser.close(), game.close(), await source.close(), process.exit(isBad ? 1 : 0);
