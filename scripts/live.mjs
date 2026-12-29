// The built page as somebody has it, in real time: node scripts/live.mjs [webkit|firefox]. Mouse, keys, a finger, a run that ends, and again.
import { serve } from "./serve.mjs";
import * as browsers from "./silent.mjs";
const kind = process.argv[2] ?? "chromium", server = await serve(), browser = await browsers[kind].launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const told = new Set();
const check = (what, is, told = "") => { console.log(`${is ? "ok   " : "BAD  "}${what} ${told}`), (bad += is ? 0 : 1); };
const once = (what, text) => told.has(text) || (told.add(text), check(what, false, text));
const watch = (page) => (page.on("pageerror", (error) => once("no error", String(error))), page.on("console", (one) => ["error", "warning"].includes(one.type()) && once("nothing told", one.text().slice(0, 300))));
const state = (page) => page.evaluate(() => { const { truth } = window.gulp.rules; return { phase: truth.phase, x: truth.you.x, y: truth.you.y, width: truth.you.width, pearls: truth.you.pearls, wide: truth.view.wide, tall: truth.view.tall, best: truth.best, shown: getComputedStyle(document.querySelector(".first")).opacity }; });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  watch(page), await page.goto(`${server.url}?seed=5`), await page.waitForFunction(() => window.gulp), await wait(700);
  check("waits with the line", (await state(page)).phase === "waiting");
  await page.mouse.move(1000, 380), await page.mouse.down(), await page.mouse.up(), await wait(900);
  let now = await state(page);
  check("a press begins, and it swims to the mouse", now.phase === "running" && now.x > 1.5, `x ${now.x.toFixed(1)}`), check("the line is gone", Number(now.shown) < 0.1, now.shown);
  await page.keyboard.down("ArrowUp"), await wait(700);
  const higher = await state(page);
  await page.keyboard.up("ArrowUp"), check("keys steer", higher.y > now.y + 1.5, `${now.y.toFixed(1)} to ${higher.y.toFixed(1)}`);
  await page.setViewportSize({ width: 500, height: 900 }), await wait(500);
  now = await state(page), check("another shape of the page", Math.abs(now.wide / now.tall - 500 / 900) < 0.02);
  await page.setViewportSize({ width: 1200, height: 760 });
  // Away and back: it stands, and nothing has happened meanwhile.
  const leave = (isHidden) => page.evaluate((isHidden) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => isHidden }); document.dispatchEvent(new Event("visibilitychange")); }, isHidden);
  await leave(true), await leave(false), now = await state(page), await wait(400);
  check("stands when one has been away", (await page.evaluate(() => window.gulp.isPaused)) && (await state(page)).x === now.x);
  await page.mouse.down(), await page.mouse.up(), await wait(200), check("and goes on with a press", (await state(page)).x !== now.x);
  const before = await state(page);
  await page.goto(server.url), await page.waitForFunction(() => window.gulp), now = await state(page);
  check("a run that was left goes on", now.phase === "waiting" && Math.abs(now.width - before.width) < 0.1 * before.width + 0.1 && (await page.textContent(".first p")) === "Press to go on", `${before.width.toFixed(2)} and ${now.width.toFixed(2)}`);
  await page.click(".first button"), await wait(300), now = await state(page), check("or a new one begins", now.phase === "running" && now.width < 1.2);
  // Somebody who only sits there loses in the end; until then time runs quickly.
  const lost = await page.evaluate(() => { const { rules, step } = window.gulp; let time = 0; for (; time < 900 && rules.truth.phase !== "over"; time += 1 / 60) step(1 / 60, null); return [rules.truth.phase, time]; });
  check("a run ends", lost[0] === "over", `after ${lost[1].toFixed(0)} s`), await wait(450);
  await page.mouse.down();
  const again = await page.evaluate(() => new Promise((done) => { const from = performance.now(), look = () => (window.gulp.rules.truth.phase === "running" ? done(performance.now() - from) : requestAnimationFrame(look)); look(); }));
  await page.mouse.up(), check("again within half a second", again < 500, `${again.toFixed(0)} ms after the press`);
  now = await state(page), check("with everything new", now.pearls === 3 && now.width < 1.1);
  await page.reload(), await page.waitForFunction(() => window.gulp), check("the best one is kept", (await state(page)).best > 0);
  if (kind !== "firefox") {
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: kind === "chromium", deviceScaleFactor: 2 });
    watch(phone), await phone.goto(`${server.url}?seed=5`), await phone.waitForFunction(() => window.gulp), await wait(300);
    const finger = (type, x, y) => phone.evaluate(([type, x, y]) => dispatchEvent(new PointerEvent(type, { pointerType: "touch", pointerId: 3, clientX: x, clientY: y, bubbles: true, cancelable: true })), [type, x, y]);
    await finger("pointerdown", 200, 600), await wait(60), await finger("pointermove", 200, 540), await wait(800);
    const from = await state(phone);
    check("a finger pushes, wherever it lies", from.phase === "running" && from.y > 11, `y ${from.y.toFixed(1)}`), await finger("pointerup", 200, 540);
  }
} finally { await browser.close(), server.close(); }
process.exitCode = bad ? 1 : 0;
