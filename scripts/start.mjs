// How the page begins: node scripts/start.mjs [slow|fast] [phone] [kept]. A film of it in .shots/start.jpg, and when there is something to see and to play.
// slow: a phone on a poor line (1.6 Mbit/s, 150 ms) and a processor four times slower. fast: as on this machine.
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const has = (word) => process.argv.includes(word), isSlow = has("slow"), size = has("phone") ? { width: 390, height: 844 } : { width: 1200, height: 750 }, server = await serve(), browser = await chromium.launch();
mkdirSync(".shots", { recursive: true });
try {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 }), wire = await page.context().newCDPSession(page);
  page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 300)), (process.exitCode = 1)));
  if (has("kept")) await page.addInitScript(() => localStorage.setItem("jelly-gulp", JSON.stringify({ best: 0.4, runs: 3, run: { seed: 3, time: 90, size: 0.31, depth: 1, unit: 0.2, width: 1.6, y: 30, pearls: 2, colour: 1, row: 1, hand: 0 }, knows: [] })));
  if (isSlow) await wire.send("Network.enable"), await wire.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 }), await wire.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.marks = {};
    const look = () => {
      const { marks } = window, now = performance.now();
      if (!marks.alive && document.querySelector("#wake canvas")) marks.alive = now;
      if (!marks.game && window.gulp) marks.game = now;
      if (!marks.open && document.querySelector("#wake")?.style.opacity === "0") marks.open = now;
      if (marks.open && !marks.gone && !document.querySelector("#wake")) marks.gone = now;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const shots = [], from = Date.now();
  void page.goto(server.url).catch(() => {});
  for (let gone = 0; shots.length < 60 && gone < 4;) {
    const picture = await page.screenshot({ type: "jpeg", quality: 80 }).catch(() => null);
    if (picture) shots.push([Date.now() - from, picture.toString("base64")]);
    if (await page.evaluate(() => !!window.marks?.gone).catch(() => false)) gone++;
    await new Promise((done) => setTimeout(done, isSlow ? 110 : 20));
  }
  const marks = await page.evaluate(() => ({ ...window.marks, paint: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
  for (const [name, at] of Object.entries(marks)) console.log(name.padEnd(7), `${at?.toFixed(0)} ms`);
  const some = shots.length > 16 ? Array.from({ length: 16 }, (_, i) => shots[Math.round((i * (shots.length - 1)) / 15)]) : shots, wide = has("phone") ? 125 : 490, sheet = await browser.newPage({ viewport: { width: has("phone") ? 1000 : 1960, height: 1250 } });
  await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${has("phone") ? 8 : 4},${wide}px)}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;right:5px;bottom:4px;font:12px system-ui;color:#fff;text-shadow:0 0 4px #000}</style>${some.map(([at, data]) => `<figure><img src="data:image/jpeg;base64,${data}"><figcaption>${at} ms</figcaption></figure>`).join("")}`);
  await sheet.waitForTimeout(150), await sheet.screenshot({ path: ".shots/start.jpg", type: "jpeg", quality: 88 });
} finally { await browser.close(), server.close(); }
