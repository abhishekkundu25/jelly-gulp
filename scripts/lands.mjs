// The places of a sea in the game itself: [NAME=lands] [HIGH=how high one swims] [CRACKS=how far all ice is cracked] node scripts/lands.mjs [depth] [picture every so many units] [pictures] [how wide you are, for a later place] → .shots/lands.jpg. One swims to the right over the ground, and the last pictures show the way from one place into the next.
// Needs `npx vite --port 5293 --strictPort`.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [depth = "1", apart = "14", pictures = "12", width = "1", look = ""] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 1500))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1000)));
await page.goto(`${process.env.URL ?? "http://localhost:5293/"}?still&seed=7&runs=9&depth=${depth}&width=${width}`), await page.waitForFunction(() => window.gulp);
const told = await page.evaluate(async ([apart, pictures, look, high, cracks]) => {
  const { rules, hand, step, draw, ready, prepare } = window.gulp, { truth } = rules, dt = 1 / 60, canvas = document.querySelector("canvas"), { LANDS } = await import("/src/seas/lands.ts"), { springsOf } = await import("/src/rules/springs.ts");
  // Any land at all, before a sea wears it: with springs where it is a soda.
  // How high the water stands best there.
  const TALLS = { soda: 16, well: 26, ice: 13, icecave: 15, wreck: 18, hold: 12.5, blue: 24, bluedeep: 20, midnight: 20, moonwell: 18, road: 22, strait: 20, deep: 24, abyss: 20, trench: 18, cave: 18, storm: 20, eye: 22, evening: 18 }, tall = TALLS[look];
  if (tall) truth.tall = tall;
  if (look) truth.sea = { ...truth.sea, id: look, look: LANDS[look], places: truth.sea.places.map((place) => ({ ...place, ...(tall && { tall }), look: undefined, ground: { ...place.ground, weed: 0, groves: 0, stones: 0, rocks: 0, pairs: 0 } })), ...(LANDS[look].fizz && { springs: { apart: 17, jets: 0.45 } }) };
  await ready.ahead(truth, 7); while (prepare() < 1) await new Promise((next) => setTimeout(next));
  rules.press();
  const W = 640, H = 400, columns = 3, sheet = Object.assign(document.createElement("canvas"), { width: W * columns, height: H * Math.ceil(pictures / columns) }), to = sheet.getContext("2d");
  if (cracks) truth.cracks = { get: () => cracks };
  let next = truth.you.x, shot = 0, most = 0;
  for (let n = 0; shot < pictures && n < 9000; n++) {
    const { you } = truth;
    (you.safe = 9), hand.mouse(innerWidth * 0.80, innerHeight * (0.5 + 0.10 * (you.y - high)));
    const from = performance.now(), events = step(dt);
    if (look && truth.sea.springs) truth.springs = springsOf(truth.sea, truth.view.x - 20, truth.view.x + 20, truth.time, truth.you.width);
    if (you.x > next || shot === 0) { draw(dt, events), most = Math.max(most, performance.now() - from), to.drawImage(canvas, (shot % columns) * W, Math.floor(shot / columns) * H, W, H), shot++, (next = you.x + apart); } else draw(dt, events);
  }
  return sheet.toDataURL("image/jpeg", 0.9);
}, [Number(apart), Number(pictures), look, Number(process.env.HIGH ?? 5.5), Number(process.env.CRACKS ?? 0)]);
writeFileSync(`.shots/${process.env.NAME ?? "lands"}.jpg`, Buffer.from(told.split(",")[1], "base64"));
await browser.close();
