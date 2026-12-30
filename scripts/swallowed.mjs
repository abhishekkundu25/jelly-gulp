// How each hunter swallows you, picture by picture from its rush until you are in: node scripts/swallowed.mjs <kind:width:half:blows> ... [--out] → .shots/swallowed.jpg. One goes in through the mouth, never through the skin. `--out`: how it spits you out again.
import { mkdirSync } from "node:fs";
import { acts } from "./acts.mjs";
import { chromium } from "./silent.mjs";
const isOut = process.argv.includes("--out"), asked = process.argv.slice(2).filter((one) => one !== "--out"), browser = await chromium.launch();
const rows = await Promise.all(asked.map(async (one) => {
  const [kind, width, half, blows = 1] = one.split(":"), page = await browser.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2 });
  page.on("pageerror", (error) => console.log(kind, String(error).slice(0, 300))), await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${process.env.GAME ?? "http://localhost:5297/"}?still&seed=7&runs=9`), await page.waitForFunction(() => window.gulp), await page.evaluate(acts);
  const told = await page.evaluate(async ({ kind, width, half, blows, isOut }) => {
    await window.gulp.ready.meets([kind]);
    const { rules, step, draw } = window.gulp, canvas = document.querySelector("canvas"), all = [];
    window.past({ kind, width, half, hunts: true, blows: Math.max(blows, 1.0001), seconds: 0.05 }, 7);
    const { truth } = rules, id = truth.creatures.find((other) => other.id > 1e6).id;
    let at = -1, near = 0;
    for (let i = 0; i < 60 * 12 && (at < 0 || i < at + 48); i++) {
      const one = truth.creatures.find((other) => other.id === id), { you, view } = truth;
      if (!one) break;
      for (const other of truth.creatures) if (other !== one && !other.heldBy) other.x = you.x + 1e4;
      if (at < 0 && !truth.inside) you.safe = 0, one.rushes = Math.min(one.rushes, 1), one.mood === "swims" && (one.calm = -1);
      const events = step(1 / 60, null);
      draw(1 / 60, events);
      if (at < 0 && events.some(({ kind }) => kind === (isOut ? "spat" : "swallowed"))) at = i;
      const px = canvas.height / view.tall, wide = Math.min(canvas.width, 2.0 * px * Math.max(width, 1.4)), high = 0.7 * wide, copy = Object.assign(document.createElement("canvas"), { width: 400, height: 280 }), { bodies } = window.gulp, row = bodies.solved.get(id)?.row ?? 0, lips = 4 * 32 * (row * (bodies.rows.length / 8 / 128) + 3) + 36, x = canvas.width / 2 + bodies.rows[lips] * px - wide * (one.roll < 0 ? 0.35 : 0.65), y = canvas.height / 2 - bodies.rows[lips + 1] * px - high / 2;
      copy.getContext("2d").drawImage(canvas, x, y, wide, high, 0, 0, 400, 280), all.push(copy.toDataURL("image/jpeg", 0.9)), (near = i);
    }
    return { at, near, shots: at < 0 ? [] : (isOut ? [-34, -20, -3, 1, 3, 6, 9, 13, 20, 44] : [-7, -3, 0, 3, 6, 9, 12, 16, 22, 34]).map((k) => all[Math.max(0, Math.min(all.length - 1, at + k))]) };
  }, { kind, width: Number(width), half: Number(half), blows: Number(blows), isOut });
  console.log(kind, told.at < 0 ? "did not get you" : `at ${(told.at / 60).toFixed(1)} s`), await page.close();
  return told.shots;
}));
const sheet = await browser.newPage({ viewport: { width: 2000, height: 300 } });
await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(10,1fr);gap:1px}img{width:100%;display:block}</style>${rows.flat().map((url) => `<img src="${url}">`).join("")}`), await sheet.waitForTimeout(200);
mkdirSync(".shots", { recursive: true }), await sheet.screenshot({ path: ".shots/swallowed.jpg", type: "jpeg", quality: 88, fullPage: true }), await browser.close();
