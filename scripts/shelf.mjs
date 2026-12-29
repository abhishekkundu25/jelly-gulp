// The shelf in the real page, by mouse, finger and keys, in both browsers: node scripts/shelf.mjs [url]. Ends with an error when something does not hold.
import { chromium, webkit } from "./silent.mjs";
import { serveSource } from "./serve.mjs";
const asked = process.argv[2], server = asked ? null : await serveSource(), url = asked ?? server.url;
let isBad = false;
const KEPT = { found: ["golden-shrimp", "twin"], fresh: ["twin"], waits: {}, deep: 1, visit: { of: -1, ids: [] } };
await Promise.all([["chromium", chromium], ["webkit", webkit]].map(async ([name, type]) => {
  const browser = await type.launch(), holds = (what, is) => { console.log(`${is ? "ok  " : "BAD "} ${name}: ${what}`), (isBad ||= !is); };
  const begin = async (settings, kept, runs = 3) => {
    const page = await (await browser.newContext(settings)).newPage();
    page.setDefaultTimeout(8000), page.setDefaultNavigationTimeout(40000);
    page.on("pageerror", (error) => holds(`no error: ${String(error).slice(0, 300)}`, false));
    if (kept) await page.addInitScript(([kept, runs]) => { if (!localStorage.getItem("jelly-gulp.finds")) localStorage.setItem("jelly-gulp.finds", JSON.stringify(kept)), localStorage.setItem("jelly-gulp", JSON.stringify({ runs, scale: 2 })); }, [kept, runs]);
    await page.goto(url), await page.waitForFunction(() => window.gulp?.finds, null, { timeout: 25000 }), await page.waitForTimeout(400);
    return page;
  };
  const is = (page) => page.evaluate(() => ({ isOpen: window.gulp.finds.shelf.isOpen, phase: window.gulp.rules.truth.phase, isPaused: window.gulp.isPaused, says: document.querySelector("#shelf .says").innerText.replace(/\s+/g, " "), sign: document.querySelector(".finds").hidden ? "" : document.querySelector(".finds").innerText.replace(/\s+/g, " "), time: window.gulp.rules.truth.time }));
  const [mouse, finger, fresh] = await Promise.all([begin({ viewport: { width: 1280, height: 800 } }, KEPT), begin({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: name === "webkit" || undefined, deviceScaleFactor: 2 }, KEPT), begin({ viewport: { width: 1280, height: 800 } }, null)]);
  holds("a new player sees no sign of it yet", (await is(fresh)).sign === "");
  const byMouse = async () => {
  let now = await is(mouse);
  // Mouse, before a run.
  holds(`the sign tells how many: ${now.sign}`, /1 new.*2 of 24/.test(now.sign));
  await mouse.click(".finds"), await mouse.waitForTimeout(500), (now = await is(mouse));
  holds(`a click opens it and begins no run, the newest first: ${now.says}`, now.isOpen && now.phase === "waiting" && /Your Twin/.test(now.says));
  await mouse.hover("#shelf .one:nth-of-type(2)"), await mouse.waitForTimeout(100), (now = await is(mouse)), holds(`the pointer shows a hint: ${now.says}`, /It is shy/.test(now.says));
  await mouse.hover("#shelf .one:nth-of-type(20)"), (now = await is(mouse)), holds(`a level where one has not been: ${now.says}`, /Level 10/.test(now.says));
  await mouse.click("#shelf .back"), await mouse.waitForTimeout(300), (now = await is(mouse)), holds(`back on the first screen, and the new ones have been seen: ${now.sign}`, !now.isOpen && now.time < 1 && !/new/.test(now.sign));
  // The way to it with a hand: the fish follows the pointer and the run begins, but the sign stays with the title.
  await mouse.mouse.move(640, 400), await mouse.mouse.move(640, 760, { steps: 30 }), await mouse.waitForTimeout(300), await mouse.mouse.down(), await mouse.mouse.up(), await mouse.waitForTimeout(300);
  const still = await is(mouse);
  await mouse.waitForTimeout(400), (now = await is(mouse)), holds(`one gets to it with a slow hand, and all stands still meanwhile: ${now.phase}`, now.isOpen && now.time === still.time);
  await mouse.keyboard.press("Escape"), await mouse.waitForTimeout(200);
  // Keys, in a pause.
  await mouse.mouse.move(900, 400), await mouse.keyboard.press("Space"), await mouse.waitForTimeout(5300), await mouse.waitForTimeout(500), await mouse.keyboard.press("p"), await mouse.waitForTimeout(400), await mouse.keyboard.press("f"), await mouse.waitForTimeout(300);
  const before = await is(mouse);
  await mouse.keyboard.press("ArrowRight"), await mouse.keyboard.press("ArrowRight"), await mouse.waitForTimeout(200), (now = await is(mouse));
  holds(`F opens it in a pause, and the arrows choose: ${before.says} → ${now.says}`, now.isOpen && now.isPaused && now.says !== before.says);
  await mouse.keyboard.press("Escape"), await mouse.waitForTimeout(300), (now = await is(mouse)), holds("Escape goes back into the pause, and time has stood still", !now.isOpen && now.isPaused && now.time === before.time);
  await mouse.keyboard.press("Space"), await mouse.waitForTimeout(400), (now = await is(mouse)), holds("then the run goes on", !now.isPaused && now.phase === "running" && now.time > before.time);
  await mouse.keyboard.press("f"), await mouse.waitForTimeout(150), holds("while one swims it cannot be opened", !(await is(mouse)).isOpen);
  };
  const byFinger = async () => {
  let now;
  // A finger.
  await finger.tap(".finds"), await finger.waitForTimeout(500), (now = await is(finger)), holds("a finger opens it and begins no run", now.isOpen && now.phase === "waiting");
  await finger.tap("#shelf .one:nth-of-type(3)"), await finger.waitForTimeout(100), (now = await is(finger)), holds(`it shows a hint: ${now.says}`, /Knock/.test(now.says));
  await finger.tap("#shelf .back"), await finger.waitForTimeout(400), (now = await is(finger)), holds("and goes back", !now.isOpen && now.phase === "waiting");
  await finger.setViewportSize({ width: 844, height: 390 }), await finger.waitForTimeout(200), await finger.tap(".finds"), await finger.waitForTimeout(400), holds("the same with the phone turned", (await is(finger)).isOpen);
  };
  await Promise.all([byMouse(), byFinger()]);
  await browser.close();
}));
server?.close();
process.exitCode = isBad ? 1 : 0;
