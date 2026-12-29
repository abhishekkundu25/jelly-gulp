// The end of a level as a hand of code plays it: node scripts/levelend.mjs [depth] [seed] → .shots/levelend.jpg. From the moment at which the great fish fits: its bed, the swallowing, the way into the next sea.
// Needs `npx vite --port 5293 --strictPort`.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [depth = "1", seed = "7"] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 1500))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1000)));
await page.goto(`${process.env.URL ?? "http://localhost:5293/"}?still&seed=${seed}&runs=9&depth=${depth}`), await page.waitForFunction(() => window.gulp);
const told = await page.evaluate(async (seed) => {
  const { rules, step, draw, ready, prepare } = window.gulp, { truth } = rules, { HANDS } = await import("/tests/hands.ts"), { kindsIn, nextOf } = await import("/src/seas/stands.ts"), { lookIn } = await import("/src/seas/ground.ts"), by = HANDS.good(seed), dt = 1 / 60, canvas = document.querySelector("canvas");
  await ready.ahead(truth); while (prepare() < 1) await new Promise((next) => setTimeout(next)); rules.press();
  const W = 640, H = 400, columns = 3, most = 12, sheet = Object.assign(document.createElement("canvas"), { width: W * columns, height: (H * most) / columns }), to = sheet.getContext("2d"), notes = [], from = truth.depth;
  let shot = 0, rests = -1, last = -99;
  const take = (n) => { to.drawImage(canvas, (shot % columns) * W, Math.floor(shot / columns) * H, W, H), shot++, (last = n); };
  for (let n = 0; n < 400 * 60 && shot < most; n++) {
    const events = step(dt, by(rules, dt)), body = truth.creatures.find(({ id }) => id === truth.giant.id), isNear = rests >= 0, of = lookIn(truth.sea, truth.sea.places.length - 1);
    for (const event of events) {
      if (event.kind === "giant" && event.state === "rests") { rests = n; const bed = nextOf(of, "throne", truth.giant.bed - 1, 1); notes.push(`rests at ${(n / 60).toFixed(0)} s, ${Math.abs(truth.giant.bed - truth.you.x).toFixed(0)} units away, the throne is ${bed ? Math.abs(bed.x - truth.giant.bed).toFixed(2) : "?"} from its bed`); }
      if (event.kind === "sock" || event.kind === "pull" || event.kind === "arrived") notes.push(`${event.kind} ${event.state ?? ""} at ${(n / 60).toFixed(1)}`);
    }
    if (n % 2 === 0 || isNear) draw(n % 2 && !isNear ? 0 : dt, events);
    const isSeen = body && Math.abs(body.x - truth.view.x) < 0.42 * truth.view.wide, isIn = truth.you.sockOf || truth.phase === "pulling" || truth.depth > from;
    if (isNear && ((isSeen && !isIn && shot < 5 && n - last > 25) || (isIn && n - last > (truth.depth > from ? 40 : 22)))) take(n);
    if (truth.depth > from && truth.since > 6) break;
  }
  return { shot: sheet.toDataURL("image/jpeg", 0.9), notes };
}, Number(seed));
writeFileSync(".shots/levelend.jpg", Buffer.from(told.shot.split(",")[1], "base64")), console.log(told.notes.join("\n"));
await browser.close();
