// Several pictures of the bench on one board: node scripts/board.mjs name [columns] kind:tall:sign:beat:juice:height ... → .shots/<name>.jpg. `height` is where in the sea, 0 to 110; two more numbers go to the right and up.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
import * as scenes from "./scenes.mjs";
const [name, columns, ...asked] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 620 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log(String(error).slice(0, 3000))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1500)));
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const all = asked.map((one) => { const [kind, tall = "5", sign = "large", beat = "1", juice = "sky", y = "60", off = "0", up = "0"] = one.split(":"); return scenes.giantNear("", kind, Number(tall), sign, Number(beat), juice, Number(y), Number(off), Number(up)); });
const shot = await page.evaluate(([all, columns]) => {
  const W = 2000 / columns, H = W * 620 / 1200, sheet = Object.assign(document.createElement("canvas"), { width: 2000, height: H * Math.ceil(all.length / columns) }), to = sheet.getContext("2d"), canvas = document.querySelector("canvas");
  to.imageSmoothingQuality = "high";
  all.forEach((scene, i) => { window.bench.draw(scene), to.drawImage(canvas, (i % columns) * W, Math.floor(i / columns) * H, W, H); });
  return sheet.toDataURL("image/jpeg", 0.92);
}, [all, Number(columns)]);
writeFileSync(`.shots/${name}.jpg`, Buffer.from(shot.split(",")[1], "base64"));
await browser.close();
