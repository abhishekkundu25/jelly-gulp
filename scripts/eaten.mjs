// How each kind goes in when you eat it, picture by picture: node scripts/eaten.mjs <kind:width:half> ... → .shots/eaten.jpg. Needs the game on GAME, usually http://localhost:5297/. Nose first through the lips, without a face as soon as it is in.
import { mkdirSync, writeFileSync } from "node:fs";
import { acts } from "./acts.mjs";
import { chromium } from "./silent.mjs";
const asked = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 900, height: 560 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 300))), await page.routeWebSocket(/.*/, () => {});
await page.goto(`${process.env.GAME ?? "http://localhost:5297/"}?still&seed=7&runs=9&width=1.6`), await page.waitForFunction(() => window.gulp), await page.evaluate(acts);
const url = await page.evaluate(async (asked) => {
  const { rules, step, draw, ready } = window.gulp, { truth } = rules, canvas = document.querySelector("canvas"), W = 200, H = 140, AT = [-3, 0, 2, 4, 6, 8, 11, 15, 20], sheet = Object.assign(document.createElement("canvas"), { width: AT.length * W, height: asked.length * H }), pen = sheet.getContext("2d");
  pen.font = "14px sans-serif", rules.press();
  await ready.meets(asked.map((one) => one.split(":")[0]));
  while (ready.goes(50)) await new Promise((done) => setTimeout(done));
  for (const [row, one] of asked.entries()) {
    const [kind, width, half] = one.split(":"), shots = [];
    let food = null, at = -1;
    for (let i = 0; i < 700 && (at < 0 || i <= at + AT.at(-1)); i++) {
      const { you, view } = truth;
      you.safe = 9, you.pearls = 3;
      for (const other of truth.creatures) if (!other.heldBy && other !== food) other.x = you.x + 1e4;
      if (!food && i > 40) { food = truth.creatures.find((other) => !other.heldBy && other.shoal); if (food) Object.assign(food, { kind, width: width * you.width, rests: width * you.width, half: Number(half), x: you.x + 4.2 * you.width, y: you.y + 0.55 * you.width, vx: 0, vy: 0, habit: undefined, home: null, hunts: false, eats: [], heading: Math.PI, pitch: 0, roll: -1, fit: "food", flees: 0 }); }
      const events = step(1 / 60, food && at < 0 ? { x: 1, y: Math.max(-1, Math.min(1, food.y - you.y)) * 0.4 } : { x: 0.6, y: 0 });
      draw(1 / 60, events);
      if (food && at < 0 && events.some((event) => event.kind === "gulp" && event.of === kind)) at = i;
      const px = canvas.height / view.tall, wide = 3.0 * you.width * px, high = (wide * H) / W, copy = Object.assign(document.createElement("canvas"), { width: W, height: H });
      copy.getContext("2d").drawImage(canvas, canvas.width / 2 + (you.x + 0.35 * you.width - view.x) * px - wide / 2, canvas.height / 2 - (you.y - view.y) * px - high / 2, wide, high, 0, 0, W, H), shots.push(copy);
    }
    if (at >= 0) AT.forEach((k, column) => pen.drawImage(shots[at + k], column * W, row * H));
    pen.fillStyle = "#fff", pen.fillText(at < 0 ? `${kind}: not eaten` : kind, 6, row * H + 18);
  }
  return sheet.toDataURL("image/jpeg", 0.9);
}, asked);
mkdirSync(".shots", { recursive: true }), writeFileSync(".shots/eaten.jpg", Buffer.from(url.split(",")[1], "base64")), await browser.close();
