// One of the later kinds in the game itself, as a strip: node scripts/giants.mjs <swims|eaten|sock|hunts> <kind> <width> [pictures] [apart, in pictures] [level of the water] → .shots/giant-<what>-<kind>.jpg
// Needs `npx vite --port 5293 --strictPort`. It is put into the first sea, whose water is made deep, with nobody else there.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [what = "swims", kind = "blue", width = "3", pictures = "24", apart = "12"] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 1500))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1000)));
await page.goto(`${process.env.URL ?? "http://localhost:5293/"}?still&seed=7&width=${what === "sock" ? Math.max(1, Number(width) / 1.6) : 1}&runs=9`), await page.waitForFunction(() => window.gulp);
if (process.env.NEAR) await page.evaluate((near) => { window.NEAR = near; }, Number(process.env.NEAR));
const told = await page.evaluate(async ([what, kind, width, pictures, apart]) => {
  const { rules, hand, bodies, step, draw, ready } = window.gulp, { truth } = rules, dt = 1 / 60, canvas = document.querySelector("canvas");
  await ready.meets([kind]);
  const { view } = truth, point = (x, y) => hand.mouse((0.5 + (x - view.x) / view.wide) * innerWidth, (0.5 - (y - view.y) / view.tall) * innerHeight);
  rules.press();
  const look = { ...truth.sea.look, water: [[0.42, 0.80, 0.95], [0.12, 0.48, 0.80], [0.04, 0.22, 0.52]], light: [0.90, 0.98, 1.0], ground: [0.80, 0.86, 0.94], hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]] };
  truth.sea = { ...truth.sea, look };
  let one = null;
  const alone = () => { for (const other of truth.creatures) if (other !== one && !other.heldBy && other.id !== truth.giant.id) other.x = truth.you.x + 1e4; };
  for (let i = 0; i < 110; i++) truth.you.y += (45 - truth.you.y) * 0.06, (truth.you.vy = 0), point(truth.you.x + 0.1, truth.you.y), step(dt);
  for (let n = 0; n < 1500 && !(one = truth.creatures.find((other) => !other.heldBy && other.shoal)); n++) point(truth.you.x + 0.1, truth.you.y), (truth.you.safe = 9), step(dt);
  const me = truth.you, long = 0.5 * (window.LONG ?? 1) * width, side = what === "sock" || what === "eaten" ? 1 : -1, off = what === "swims" ? 9 : what === "sock" ? 3.4 * width : what === "eaten" ? 5 : 6;
  Object.assign(one, { id: 9999, kind, half: 1.6, hunts: what === "hunts", flees: 0, habit: undefined, home: null, eats: [], isPast: false, isOutgrown: false, blows: 1, width, rests: width, x: me.x + off * (what === "swims" ? 1 : 1), y: me.y + (what === "swims" ? 1.5 + 0.6 * width : 0), vx: 0, vy: 0, calm: -1, rushes: 0, left: 0, mood: "swims", shoal: { ...one.shoal, x: me.x + off + 4 * side, y: me.y + (what === "swims" ? 1.5 + 0.6 * width : 0), heading: side > 0 ? 0 : Math.PI, toHeading: side > 0 ? 0 : Math.PI, speed: what === "swims" ? 3 : 1.2, next: 99 }, offX: 0, offY: 0 });
  const W = 480, H = 300, columns = 4, sheet = Object.assign(document.createElement("canvas"), { width: W * columns, height: H * Math.ceil(pictures / columns) }), to = sheet.getContext("2d"), heard = [];
  let last = null;
  for (let n = 0, shot = 0; shot < pictures && n < 3000; n++) {
    alone(), (me.pearls = 3);
    if (what !== "hunts") me.safe = 9;
    const there = truth.creatures.includes(one) ? (last = one) : last;
    if (what === "eaten") point(there.x + 0.5, there.y); else if (what === "sock") point(there.x - 0.2 * width, there.y); else point(me.x + (what === "hunts" ? 0.1 : 0.1), me.y);
    const events = step(dt);
    for (const event of events) if (["gulp", "sock", "swallowed", "caught", "burst"].includes(event.kind)) heard.push(`${event.kind} at ${(n / 60).toFixed(1)}`);
    draw(dt, events);
    // The others begin to be of interest when they are near.
    if (what === "hunts" && !shot && Math.hypot(one.x - me.x, one.y - me.y) > (window.NEAR ? 0.55 * width + 1.6 : 1.1 * width + 2.5) && n < 900) continue;
    if (n % apart === 0) { const k = canvas.height / view.tall, w = Math.min(canvas.width, k * (what === "swims" ? 5.4 * width : Math.max((window.NEAR ?? 5.4) * width, window.NEAR ? 0 : 9))), h = w * H / W, at = what === "swims" ? there : { x: 0.5 * (me.x + there.x), y: 0.5 * (me.y + there.y) }; to.drawImage(canvas, Math.max(0, Math.min(canvas.width - w, canvas.width / 2 + (at.x - view.x) * k - w / 2)), Math.max(0, Math.min(canvas.height - h, canvas.height / 2 - (at.y - view.y) * k - h / 2)), w, h, (shot % columns) * W, Math.floor(shot / columns) * H, W, H), shot++; }
  }
  return { shot: sheet.toDataURL("image/jpeg", 0.9), heard: [...new Set(heard)].slice(0, 12), row: bodies.solved.get(one.id) ?? null };
}, [what, kind, Number(width), Number(pictures), Number(apart)]);
writeFileSync(`.shots/giant-${what}-${kind}.jpg`, Buffer.from(told.shot.split(",")[1], "base64")), console.log(what, kind, told.heard.join(", "), JSON.stringify(told.row));
await browser.close();
