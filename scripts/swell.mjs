// After the whale: how much of the picture you fill while you swell and it goes back: node scripts/swell.mjs [url] [phone]. In parts of its height (and width), fins and all,
// found by drawing each picture once with you and once without. The strip is .shots/swell-<shape>.jpg. Ends with an error when it is more than 0.65 or not one movement.
import { mkdirSync } from "node:fs";
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const url = process.argv.find((one) => one.startsWith("http")), isPhone = process.argv.includes("phone"), [width, height] = isPhone ? [390, 844] : [1200, 750], server = url ? null : await serve(), browser = await chromium.launch(), MOST = 0.65;
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
try {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${url ?? server.url}?still&seed=${process.argv.find((one) => one.startsWith("seed="))?.slice(5) ?? 7}&runs=9&width=2.7`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code }), await page.addStyleTag({ content: "* { transition: none !important }" });
  await page.evaluate(() => {
    const { rules, step, draw, bodies } = window.gulp, { truth } = rules, by = window.hands.HANDS.good(7), canvas = document.querySelector("#scene"), gl = canvas.getContext("webgl2"), dt = 1 / 60;
    for (let time = 0; time < 300 && truth.phase !== "pulling"; time += dt) { const events = step(dt, by(rules, dt)); if (truth.you.sockOf || truth.phase === "pulling") draw(dt, events); }
    const take = () => { draw(0); const all = new Uint8Array(4 * canvas.width * canvas.height); gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, all); return all; };
    window.fills = () => {
      const { you } = truth, solved = bodies.solved.get(you.id), others = truth.creatures.filter(({ heldBy }) => !heldBy);
      // Nobody else in either picture: a shoal makes room for you, and is drawn elsewhere when you are gone.
      for (const one of others) one.x += 1e6;
      const full = take();
      bodies.solved.delete(you.id), (you.x += 1e6);
      const empty = take(), { width: w, height: h } = canvas, rows = new Uint32Array(h), columns = new Uint32Array(w);
      bodies.solved.set(you.id, solved), (you.x -= 1e6);
      for (const one of others) one.x -= 1e6;
      for (let i = 0; i < full.length; i += 4) if (Math.abs(full[i] - empty[i]) + Math.abs(full[i + 1] - empty[i + 1]) + Math.abs(full[i + 2] - empty[i + 2]) > 90) rows[Math.floor(i / 4 / w)]++, columns[(i / 4) % w]++;
      const reach = (list) => { const on = [...list.keys()].filter((k) => list[k] > 3); return on.length ? [on[0] / list.length, (on.at(-1) + 1) / list.length] : [0, 0]; };
      return { low: reach(rows), side: reach(columns), body: you.width / truth.view.tall, tall: truth.view.tall, since: truth.since };
    };
    window.on = () => { for (let i = 0; i < 6; i++) draw(dt, step(dt, null)); return truth.phase === "pulling"; };
  });
  const told = [], shots = [];
  do { const one = await page.evaluate(() => window.fills()); told.push(one), await page.evaluate(() => window.gulp.draw(0)), shots.push((await page.screenshot({ type: "jpeg", quality: 86 })).toString("base64")); } while (await page.evaluate(() => window.on()) && told.length < 80);
  const high = told.map(({ low: [a, b] }) => b - a), wide = told.map(({ side: [a, b] }) => b - a), most = Math.max(...high), at = high.indexOf(most), whole = told.filter(({ low: [a, b] }) => a <= 0.002 || b >= 0.998).length;
  for (const [i, { since, body, tall }] of told.entries()) if (i % 4 === 0) console.log(`${since.toFixed(1)} s  fills ${(100 * high[i]).toFixed(0).padStart(3)} % of the height, ${(100 * wide[i]).toFixed(0).padStart(3)} % of the width; body ${(100 * body).toFixed(0)} %; the picture is ${tall.toFixed(0)} high`);
  // One movement: up once, then only down, and the picture never stands still in between.
  const back = told.slice(1).map(({ tall }, i) => Math.log(tall / told[i].tall)), stops = back.slice(2, -3).filter((one) => one < 0.005).length;
  console.log(`${most <= MOST && !whole && !stops ? "ok  " : "BAD "} at most ${(100 * most).toFixed(1)} % of the height, at ${told[at].since.toFixed(1)} s, and ${(100 * Math.max(...wide)).toFixed(0)} % of the width; cut off by the edge in ${whole} of ${told.length} pictures; stands still in ${stops}`);
  if (most > MOST || whole || stops) process.exitCode = 1;
  mkdirSync(".shots", { recursive: true });
  const some = Array.from({ length: 12 }, (_, i) => Math.round((i * (told.length - 1)) / 11)), across = isPhone ? 12 : 4, one = isPhone ? 165 : 495, sheet = await browser.newPage({ viewport: { width: across * one, height: Math.round((12 / across) * one * (height / width)) } });
  await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${across},${one}px)}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;right:5px;top:3px;font:12px system-ui;color:#fff;text-shadow:0 0 4px #000}</style>${some.map((i) => `<figure><img src="data:image/jpeg;base64,${shots[i]}"><figcaption>${told[i].since.toFixed(1)} s, ${(100 * high[i]).toFixed(0)} %</figcaption></figure>`).join("")}`), await sheet.waitForTimeout(200), await sheet.screenshot({ path: `.shots/swell-${isPhone ? "phone" : "desk"}.jpg`, type: "jpeg", quality: 90 });
} finally { await browser.close(), server?.close(); }
