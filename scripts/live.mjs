// The built page as somebody has it, in real time: node scripts/live.mjs [webkit|firefox]. Ten seconds of play with a picture, mouse, keys, a finger, a run that ends, and again.
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { serve } from "./serve.mjs";
import * as browsers from "./silent.mjs";
const kind = process.argv[2] ?? "chromium", server = await serve(), browser = await browsers[kind].launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const told = new Set();
const check = (what, is, told = "") => { console.log(`${is ? "ok   " : "BAD  "}${what} ${told}`), (bad += is ? 0 : 1); };
const once = (what, text) => told.has(text) || (told.add(text), check(what, false, text));
const watch = (page) => (page.on("pageerror", (error) => once("no error", String(error))), page.on("console", (one) => ["error", "warning"].includes(one.type()) && !/willReadFrequently/.test(one.text()) && once("nothing told", one.text().slice(0, 300))));
const state = (page) => page.evaluate(() => { const { truth } = window.gulp.rules; return { phase: truth.phase, x: truth.you.x, y: truth.you.y, width: truth.you.width, pearls: truth.you.pearls, wide: truth.view.wide, tall: truth.view.tall, best: truth.best, shown: getComputedStyle(document.querySelector(".first")).opacity }; });
/** How many colours the middle of the page has. A page that draws nothing has a handful. */
const colours = async (page, name) => {
  const picture = await page.screenshot({ path: `.shots/live-${name}.png` });
  return page.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), wide = Math.round(image.width / 2), high = Math.round(image.height / 2), pen = new OffscreenCanvas(wide, high).getContext("2d");
    pen.drawImage(image, -wide / 2, -high / 2);
    return new Set(new Uint32Array(pen.getImageData(0, 0, wide, high).data.buffer)).size;
  }, picture.toString("base64"));
};
mkdirSync(".shots", { recursive: true });
try {
  // How it begins: something alive at once, and the game behind it. A part that does not arrive says so.
  const start = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  watch(start);
  await start.addInitScript(() => { window.marks = {}; const look = () => { const wake = document.querySelector("#wake canvas"); if (!window.marks.alive && wake && wake.getContext("2d").getImageData(wake.width >> 1, wake.height >> 1, 1, 1).data[3]) window.marks.alive = performance.now(); if (!window.marks.open && document.querySelector("#wake")?.style.opacity === "0") window.marks.open = performance.now(); requestAnimationFrame(look); }; requestAnimationFrame(look); });
  await start.goto(server.url), await start.waitForFunction(() => window.marks.open && !document.querySelector("#wake"), null, { timeout: 15000 });
  const marks = await start.evaluate(() => window.marks);
  check("somebody swims within 0.4 s", marks.alive < 400, `${marks.alive?.toFixed(0)} ms, the game after ${marks.open.toFixed(0)} ms`), await start.close();
  const broken = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  await broken.route(/looks-.*\.js/, (route) => route.abort()), await broken.goto(server.url).catch(() => {}), await broken.waitForSelector("#trouble", { state: "visible", timeout: 5000 }).catch(() => {});
  check("a part that is missing is told", await broken.isVisible("#trouble"), await broken.textContent("#trouble")), await broken.close();
  // Ten seconds of play first: nothing else is worth a look when there is no picture.
  const seen = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  watch(seen), await seen.goto(`${server.url}?seed=5`), await seen.waitForFunction(() => window.gulp), await wait(800);
  const first = await colours(seen, `${kind}-first`), small = await seen.evaluate(() => window.gulp.rules.truth.size);
  for (let i = 0; i < 40; i++) {
    const [x, y] = await seen.evaluate(() => { const { you, creatures, view } = window.gulp.rules.truth, food = creatures.filter(({ fit, heldBy }) => fit === "food" && !heldBy).sort((a, b) => Math.hypot(a.x - you.x, a.y - you.y) - Math.hypot(b.x - you.x, b.y - you.y))[0] ?? { x: you.x + 5, y: you.y }; return [Math.max(5, Math.min(1195, (0.5 + (food.x - view.x) / view.wide) * 1200)), Math.max(5, Math.min(755, (0.5 - (food.y - view.y) / view.tall) * 760))]; });
    await seen.mouse.move(x, y), await wait(250);
  }
  const later = await colours(seen, `${kind}-later`), after = await seen.evaluate(() => window.gulp.rules.truth.size);
  check("there is a picture", Math.min(first, later) > 200, `${first} and ${later} colours in the middle`), check("ten seconds of play make one larger", after > small, `${(1000 * small).toFixed(1)} to ${(1000 * after).toFixed(1)} mm`), check("by then the juice of a burst is ready", await seen.evaluate(() => !!window.gulp.water.juice)), await seen.close();
  // Whoever left a run in a version that was published goes on with it (tests/kept, tests/kept.test.ts).
  for (const file of readdirSync("tests/kept")) for (const { name, was, storage } of JSON.parse(readFileSync(`tests/kept/${file}`, "utf8"))) {
    const back = await browser.newPage({ viewport: { width: 1200, height: 760 } });
    watch(back), await back.addInitScript((storage) => { if (!localStorage.getItem("jelly-gulp")) for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value); }, storage);
    await back.goto(server.url), await back.waitForFunction(() => window.gulp?.finds && !document.querySelector("#wake"), null, { timeout: 30000 }).catch(() => {});
    const words = await back.evaluate(() => document.querySelector(".first")?.textContent ?? "");
    await back.mouse.move(700, 380), await back.mouse.click(700, 380), await wait(1500);
    const read = () => back.evaluate(() => { const { rules, finds } = window.gulp ?? {}; return rules ? { phase: rules.truth.phase, depth: rules.truth.depth, place: rules.truth.place, form: rules.truth.form, size: rules.truth.size, found: finds?.kept.found ?? [] } : null; });
    const now = await read(), isSame = (one) => !!one && ["depth", "place", "form"].every((key) => one[key] === was[key]) && one.size >= 0.999 * was.size && was.found.every((id) => one.found.includes(id));
    check(`goes on with a run of ${file.replace(".json", "")}: ${name}`, isSame(now) && now.phase !== "waiting" && words.includes("Press to go on"), `${JSON.stringify(now)} ${words}`);
    // And it is kept again by this version, and found again.
    await back.reload(), await back.waitForFunction(() => window.gulp?.finds && !document.querySelector("#wake"), null, { timeout: 30000 }).catch(() => {});
    check("  and once more after leaving", isSame(await read())), await back.close();
  }
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  watch(page), await page.goto(`${server.url}?seed=5`), await page.waitForFunction(() => window.gulp && !document.querySelector("#wake")), await wait(300);
  check("waits with the line", (await state(page)).phase === "waiting");
  // Only who lives where one begins is made ready before that.
  check("nobody waits for those who come later", (await page.evaluate(() => [...window.gulp.ready.known].join(" "))).startsWith("you bean shrimp puffer"));
  // What is made ready while one plays is nothing to be seen: once a rehearsed burst stood in the water like a black stone.
  let shown = 0;
  for (let i = 0; i < 20; i++) shown = Math.max(shown, await page.evaluate(() => window.gulp.water.juice?.drops ?? 0)), await wait(100);
  check("no juice before anybody bursts", shown === 0, `${shown} drops`);
  await page.mouse.move(700, 380), await page.mouse.move(1000, 380), await wait(1900);
  let now = await state(page);
  check("moving the mouse begins, without a press", now.phase === "running" && now.x > 1.5, `x ${now.x.toFixed(1)}`), check("the line is gone", Number(now.shown) < 0.1, now.shown);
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
  // Somebody who only sits there loses in the end; until then time runs quickly, and only the rules.
  const lost = await page.evaluate(() => { const { rules, step } = window.gulp; let time = 0; const { truth } = rules; for (; time < 3000 && truth.phase !== "over"; time += 1 / 60) truth.you.pearls > 1 || !truth.inside || truth.inside.left > 0.5 ? rules.step(1 / 60, null) : step(1 / 60, null); return [rules.truth.phase, time]; });
  check("a run ends", lost[0] === "over", `after ${lost[1].toFixed(0)} s`), await page.waitForFunction(() => window.gulp.rules.truth.since > 0.45);
  await page.mouse.down();
  const again = await page.evaluate(() => new Promise((done) => { const from = performance.now(), look = () => (window.gulp.rules.truth.phase === "running" ? done(performance.now() - from) : requestAnimationFrame(look)); look(); }));
  await page.mouse.up(), check("again within half a second", again < 500, `${again.toFixed(0)} ms after the press`);
  now = await state(page), check("with everything new", now.pearls === 3 && now.width < 1.1);
  await page.reload(), await page.waitForFunction(() => window.gulp), check("the best one is kept", (await state(page)).best > 0);
  // Without a net, once it has been there. Only where the tool can switch it off for the worker too.
  if (kind === "chromium") {
    const alone = await browser.newPage({ viewport: { width: 900, height: 600 } });
    watch(alone), await alone.goto(server.url), await alone.evaluate(() => navigator.serviceWorker.ready), await wait(500), await alone.context().setOffline(true), await alone.reload().catch(() => {});
    check("plays without a net", await alone.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 8000 }).then(() => true, () => false)), await alone.context().setOffline(false), await alone.close();
  }
  if (kind !== "firefox") {
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: kind === "chromium", deviceScaleFactor: 2 });
    watch(phone), await phone.goto(`${server.url}?seed=5`), await phone.waitForFunction(() => window.gulp), await wait(300);
    const finger = (type, x, y) => phone.evaluate(([type, x, y]) => dispatchEvent(new PointerEvent(type, { pointerType: "touch", pointerId: 3, clientX: x, clientY: y, bubbles: true, cancelable: true })), [type, x, y]);
    await finger("pointerdown", 200, 600), await wait(60), await finger("pointermove", 200, 540);
    // By the time of the game: on a busy machine few pictures come in a second.
    const begun = await phone.evaluate(() => window.gulp.rules.truth.time); await phone.waitForFunction((begun) => window.gulp.rules.truth.time > begun + 0.7, begun);
    const from = await state(phone);
    check("a finger pushes, wherever it lies", from.phase === "running" && from.y > 11, `y ${from.y.toFixed(1)}`), await finger("pointerup", 200, 540);
  }
} finally { await browser.close(), server.close(); }
process.exitCode = bad ? 1 : 0;
