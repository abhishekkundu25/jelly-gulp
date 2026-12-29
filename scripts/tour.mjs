// A level as it is really played, to be looked at: node scripts/tour.mjs <level, from 1 on> [desk|phone] [seed] [most seconds] → .shots/tour-<level>-<size>.jpg.
// A hand of code plays by the real rules, from the beginning of the level until the great fish is swallowed. A picture every few seconds, and one of each moment that matters: the first hunt, the belly, the bed.
// Told is what no single picture shows: how long one saw nothing but water, or nobody at all, and where. Needs `npx vite --port 5293 --strictPort`.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [level = "3", size = "desk", seed = "7", most = "150"] = process.argv.slice(2), isPhone = size === "phone", viewport = isPhone ? { width: 390, height: 844 } : { width: 1120, height: 700 };
const browser = await chromium.launch(), page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: isPhone });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 800))), page.on("console", (message) => message.type() === "error" && console.log(message.text().slice(0, 500)));
await page.goto(`${process.env.URL ?? "http://localhost:5293/"}?still&seed=${seed}&runs=9&depth=${Number(level) - 1}`), await page.waitForFunction(() => window.gulp);
const told = await page.evaluate(async ([seed, most, isPhone]) => {
  const { rules, step, draw, ready, prepare } = window.gulp, { truth } = rules, { HANDS } = await import("/tests/hands.ts"), { standsIn } = await import("/src/seas/stands.ts"), { lookIn, placeAt } = await import("/src/seas/ground.ts"), by = HANDS.good(seed), dt = 1 / 60, canvas = document.querySelector("canvas");
  await ready.ahead(truth, seed); while (prepare() < 1) await new Promise((next) => setTimeout(next)); rules.press();
  const W = isPhone ? 240 : 480, H = isPhone ? 519 : 300, columns = isPhone ? 8 : 4, many = isPhone ? 16 : 20, sheet = Object.assign(document.createElement("canvas"), { width: W * columns, height: H * Math.ceil(many / columns) }), pen = sheet.getContext("2d"), notes = [], from = truth.depth;
  let shot = 0, last = -99, water = 0, alone = 0, left = -1, isThrough = false, crossed = -99, was = {};
  const waters = [], alones = [], at = (n) => `${(n / 60).toFixed(0)} s`;
  const take = (n, why) => { if (shot >= many) return; pen.drawImage(canvas, (shot % columns) * W, Math.floor(shot / columns) * H, W, H), pen.fillStyle = "#fff", pen.font = "bold 15px sans-serif", pen.fillText(`${at(n)} ${why}`, (shot % columns) * W + 8, Math.floor(shot / columns) * H + H - 8), shot++, last = n; };
  for (let n = 0; n < most * 60; n++) {
    const events = step(dt, by(rules, dt)), { view } = truth;
    draw(dt, events);
    const sees = (x, y, r) => Math.abs(x - view.x) < 0.5 * view.wide + r && Math.abs(y - view.y) < 0.5 * view.tall + r, who = truth.creatures.filter((one) => !one.heldBy && sees(one.x, one.y, -0.1));
    const i = placeAt(truth, view.x), stood = standsIn(lookIn(truth.sea, i), view, truth.tall, undefined, truth.time).filter(({ x, y, high }) => Math.abs(x) < 0.5 * view.wide + 0.4 * high && y < 0.5 * view.tall && y + high > -0.5 * view.tall).length, top = view.y + 0.5 * view.tall > truth.tall - 0.5, low = view.y - 0.5 * view.tall < 1.2 && (lookIn(truth.sea, i).floor ?? 1) > 0;
    const isPlaying = truth.phase === "running" && !truth.inside;
    // Only water: nobody, nothing that stands there near or far, neither the waves nor the ground.
    if (isPlaying && !who.length && !stood && !top && !low) water++; else { if (water > 20) waters.push([water / 60, `at ${at(n)}, ${view.y.toFixed(0)} high`]); water = 0; }
    if (isPlaying && !who.length) alone++; else { if (alone > 20) alones.push([alone / 60, `at ${at(n)}, ${view.y.toFixed(0)} high`]); alone = 0; }
    const body = who.find(({ id }) => id === truth.giant.id), now = { hunt: who.some(({ mood }) => mood === "winds"), belly: !!truth.inside, bed: !!body && truth.giant.state === "rests" };
    for (const why of ["hunt", "belly", "bed"]) if (now[why] && !was[why] && n - last > 100) take(n, why);
    const place = truth.place; if (place !== was.place && was.place !== undefined) crossed = n; if (n === crossed + 20 || n === crossed + 55) take(n, "crossing"); now.place = place;
    if (n - last > (most / 15) * 60) take(n, `${truth.you.width.toFixed(1)} wide`);
    if (truth.depth > from || truth.phase === "won") { if (!isThrough) isThrough = true, left = n, notes.push(`through after ${at(n)}`); if (n - left > 90) { take(n, "after"); break; } }
    was = now;
    if (n % 600 === 0) await new Promise((next) => setTimeout(next));
  }
  if (truth.depth === from) notes.push(`still ${truth.you.width.toFixed(2)} wide at the end`);
  const longest = (all) => all.sort((a, b) => b[0] - a[0]).slice(0, 3).map(([much, where]) => `${much.toFixed(1)} s ${where}`).join("; ") || "never";
  return { shot: sheet.toDataURL("image/jpeg", 0.9), notes: [...notes, `only water: ${longest(waters)}`, `nobody there: ${longest(alones)}`] };
}, [Number(seed), Number(most), isPhone]);
writeFileSync(`.shots/tour-${level}-${size}.jpg`, Buffer.from(told.shot.split(",")[1], "base64")), console.log(`${level} ${size}: ${told.notes.join(" | ")}`);
await browser.close();
