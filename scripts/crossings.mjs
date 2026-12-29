// Every way over, to be looked at: node scripts/crossings.mjs [phone|desk] [levels, from 1 on] [seed] → .shots/crossings-<size>-<n>.jpg. Four rows to a sheet, one for each level: how one grows out of it into the next
// sea, from the first moment of the pull until all of the new one stands. With PLACES=1 the way from its first place into its second instead.
// A hand of code plays by the real rules; nothing is measured here (that is what crossing.mjs does). Needs `npx vite --port 5293 --strictPort`.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [size = "phone", levels = "1,2,3,4,5,6,7,8,9,10,11", seed = "7"] = process.argv.slice(2), isPhone = size === "phone", isInside = !!process.env.PLACES, browser = await chromium.launch(), all = levels.split(",").map(Number);
const viewport = isPhone ? { width: 390, height: 844 } : { width: 960, height: 600 }, W = isPhone ? 172 : 320, H = isPhone ? 372 : 200, COLUMNS = isPhone ? 11 : 6;
const rows = [];
for (const level of all) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: isPhone });
  page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 500)));
  await page.goto(`${process.env.URL ?? "http://localhost:5293/"}?still&seed=${seed}&runs=9&depth=${level - 1}&width=${isInside ? (level === 1 ? 1.5 : 1.3) : level === 1 ? 2.9 : 1.8}`), await page.waitForFunction(() => window.gulp);
  rows.push(await page.evaluate(async ([seed, W, H, COLUMNS, isInside, level]) => {
    const { rules, step, draw, ready, prepare } = window.gulp, { truth } = rules, { HANDS } = await import("/tests/hands.ts"), by = HANDS.good(seed), dt = 1 / 60, canvas = document.querySelector("canvas");
    await ready.ahead(truth, seed); while (prepare() < 1) await new Promise((next) => setTimeout(next)); rules.press();
    const row = Object.assign(document.createElement("canvas"), { width: W * COLUMNS, height: H }), pen = row.getContext("2d"), from = truth.depth, place = truth.place;
    // In sixtieths of a second since the pull began, and since one has arrived.
    const pulls = COLUMNS > 8 ? [20, 50, 80, 110, 140] : [40, 85, 130], comes = COLUMNS > 8 ? [3, 15, 30, 55, 90, 160] : [5, 30, 90], inside = COLUMNS > 8 ? [1, 15, 30, 45, 60, 80, 100, 130, 160, 200, 260] : [1, 25, 50, 80, 130, 220];
    let shot = 0, pulled = -1, came = -1;
    for (let n = 0; n < 150 * 60 && shot < COLUMNS; n++) {
      draw(dt, step(dt, by(rules, dt)));
      if (isInside ? truth.place > place && pulled < 0 : truth.phase === "pulling" && pulled < 0) pulled = n;
      if (truth.depth > from && came < 0) came = n;
      const at = pulled < 0 ? -1 : isInside ? inside.indexOf(n - pulled) : came < 0 ? pulls.indexOf(n - pulled) : comes.indexOf(n - came);
      if (at >= 0) pen.drawImage(canvas, (isInside || came < 0 ? at : pulls.length + at) * W, 0, W, H), shot = (isInside || came < 0 ? at : pulls.length + at) + 1;
      if (n % 600 === 0) await new Promise((next) => setTimeout(next));
    }
    pen.fillStyle = "#fff", pen.font = "bold 13px sans-serif", pen.fillText(shot ? `level ${level}` : `level ${level}: did not get there`, 6, H - 8);
    return row.toDataURL("image/png");
  }, [Number(seed), W, H, COLUMNS, isInside, level]));
  await page.close();
}
const page = await browser.newPage();
for (let i = 0; i < rows.length; i += 4) {
  const sheet = await page.evaluate(async ([rows, W, H]) => { const sheet = Object.assign(document.createElement("canvas"), { width: W, height: H * rows.length }), pen = sheet.getContext("2d"); for (const [k, row] of rows.entries()) { const image = new Image(); image.src = row, await image.decode(), pen.drawImage(image, 0, k * H); } return sheet.toDataURL("image/jpeg", 0.9); }, [rows.slice(i, i + 4), W * COLUMNS, H]);
  writeFileSync(`.shots/crossings-${isInside ? "inside-" : ""}${size}-${i / 4 + 1}.jpg`, Buffer.from(sheet.split(",")[1], "base64"));
}
await browser.close();
