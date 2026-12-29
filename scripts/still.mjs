// Still pictures of the bench: node scripts/still.mjs [name] [desk|phone|both] [still|close|beside carp:3.6:large 9] → .shots/<name>-desk.png, -phone.png
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
import * as scenes from "./scenes.mjs";
const [name = "still", which = "both", scene = "still", ...more] = process.argv.slice(2), browser = await chromium.launch();
mkdirSync(".shots", { recursive: true });
for (const [shape, viewport, ratio] of [["desk", { width: 1440, height: 900 }, 2], ["phone", { width: 390, height: 844 }, 3]]) {
  if (which !== "both" && which !== shape) continue;
  const page = await browser.newPage({ viewport, deviceScaleFactor: ratio });
  page.on("pageerror", (error) => console.log(String(error).slice(0, 3000))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 2000)));
  await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html");
  await page.waitForFunction(() => window.bench, null, { timeout: 20000 }).catch(() => console.log("no bench"));
  const shot = await page.evaluate((scene) => (window.bench.draw(scene), document.querySelector("canvas").toDataURL("image/png")), scenes[scene](shape, ...more.map((one) => (Number.isFinite(Number(one)) ? Number(one) : one[0] === "{" ? JSON.parse(one) : one))));
  writeFileSync(`.shots/${name}-${shape}.png`, Buffer.from(shot.split(",")[1], "base64"));
}
await browser.close();
