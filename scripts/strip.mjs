// Somebody in the game, every single picture: node scripts/strip.mjs <hunts|turns|giant|gulps|bumps> [seed] [pictures] [--first name.html]. Waits for that to happen and films it from close by, into .shots/strip-<what>.jpg.
import { chromium } from "./silent.mjs";
const [what = "hunts", seed = "7", pictures = "40"] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (error) => console.log("ERROR", String(error))), await page.routeWebSocket(/.*/, () => {});
await page.goto(`${process.env.URL ?? "http://localhost:5292/"}?still&seed=${seed}&width=2.2&runs=9`), await page.waitForFunction(() => window.gulp);
const found = await page.evaluate((what) => {
  const { rules, hand, bodies, step } = window.gulp, { truth } = rules;
  rules.press();
  const isIt = { hunts: (one) => one.kind === "shark" && one.mood === "hunts", turns: (one) => one.width > 1.25 * truth.you.width && one.kind === "gummy" && Math.abs(one.roll) < 0.95, giant: (one) => one.id === truth.giant.id, bumps: () => false, gulps: () => false }[what];
  window.now = () => { const t = window.at++ / 60; if (window.at % 1 === 0) hand.mouse(720 + 230 * Math.cos(t / 1.53), 450 + 130 * Math.sin(t / 0.99)); return step(1 / 60); };
  window.at = 0;
  for (let n = 0; n < 150 * 60; n++) {
    const events = window.now(), { you, view, creatures } = truth, isIn = (one) => Math.abs(one.x - view.x) < 0.42 * view.wide && Math.abs(one.y - view.y) < 0.42 * view.tall && bodies.solved.get(one.id)?.shows === 1;
    const event = events.find((event) => (what === "gulps" && event.kind === "gulp" && event.width > 0.55 * you.width) || (what === "bumps" && event.kind === "bump"));
    const one = event ? (what === "gulps" ? you : creatures.find(({ id }) => id === event.id)) : creatures.find((one) => isIt(one) && isIn(one));
    if (one) return (window.who = one.id), `${what}: ${one.kind}, ${(one.width / you.width).toFixed(2)} of you, at ${(n / 60).toFixed(1)} s`;
  }
  return "";
}, what);
console.log(found || "did not happen");
if (found) {
  const shots = [];
  for (let n = 0; n < Number(pictures); n++) {
    const clip = await page.evaluate(() => { const events = window.now(), { truth } = window.gulp.rules, { view, you, creatures } = truth, one = [you, ...creatures].find(({ id }) => id === window.who); window.gulp.draw(1 / 60, events); if (!one) return null; const px = 900 / view.tall, wide = Math.min(1100, 3.4 * one.width * px), high = 0.7 * wide; return { x: Math.max(0, Math.min(1440 - wide, 720 + (one.x - view.x) * px - wide / 2)), y: Math.max(0, Math.min(900 - high, 450 - (one.y - view.y) * px - high / 2)), width: wide, height: high }; });
    if (!clip) break;
    shots.push((await page.screenshot({ type: "jpeg", quality: 85, clip })).toString("base64"));
  }
  const sheet = await browser.newPage({ viewport: { width: 2000, height: 200 } });
  await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(8,249px);gap:1px}img{width:249px;height:174px;object-fit:cover;display:block}</style>${shots.map((data) => `<img src="data:image/jpeg;base64,${data}">`).join("")}`), await sheet.waitForTimeout(200);
  await sheet.screenshot({ path: `.shots/strip-${what}.jpg`, type: "jpeg", quality: 88, fullPage: true });
}
await browser.close();
