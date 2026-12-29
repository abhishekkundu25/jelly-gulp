// Every great fish at its bed, with you in front of it as large as when it fits: node scripts/beds.mjs [columns] [land ...] → .shots/beds.jpg. Needs `npx vite --port 5293 --strictPort`.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
/** Who rests where, how far its middle is from its tail in its widths, how it stands, and what you are by then. */
const RESTS = { reef: ["seahorse", 0.95, 1.36, 1], kelpwood: ["turtle", 1.05, 0, 2], well: ["croc", 2.3, 0, 3], icecave: ["narwhal", 1.6, 0, 4], hold: ["manta", 1.0, 0, 5], bluedeep: ["lochie", 1.9, 0, 6], moonwell: ["sunfish", 0.85, 0, 7], strait: ["blue", 2.1, 0, 8], abyss: ["serpent", 1.7, 0, 9], cave: ["squid", 2.0, 0, 10], eye: ["kraken", 0.9, 0, 11] };
const [columns = "2", ...only] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 1 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 1500))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1000)));
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const { shot, told } = await page.evaluate(async ([RESTS, columns, only]) => {
  const { draw, LANDS } = window.bench, { bedOf } = await import("/src/seas/stands.ts"), { groundAt } = await import("/src/seas/ground.ts"), { bring } = await import("/src/looks/shapes.ts"), TALL = 11.1, GREAT = 3.16, W = Math.floor(2000 / columns), H = Math.round(W * 0.625), told = [], canvas = document.querySelector("canvas");
  const all = Object.entries(RESTS).filter(([id]) => LANDS[id] && (!only.length || only.includes(id))), sheet = Object.assign(document.createElement("canvas"), { width: W * columns, height: H * Math.ceil(all.length / columns) }), to = sheet.getContext("2d");
  await bring(all.map(([, [kind]]) => kind));
  for (const [i, [id, [kind, half, stands, form]]] of all.entries()) {
    const bed = bedOf(LANDS[id], 0, 1);
    if (!bed) { told.push(`${id} has no bed`); continue; }
    const high = 34, y = groundAt(bed.x) + (stands ? half * GREAT + 3.35 : 0.62 * GREAT);
    const middle = Math.max(0.40 * TALL, stands ? y - 1.5 : 0);
    draw({ land: id, x: bed.x, y: middle, tall: TALL, high, time: 7, all: [{ kind, x: bed.x, y, width: GREAT, sign: "sock", juice: "sky", beat: 1, heading: stands }, { kind: "you", self: { form, grown: 1, part: 0, rises: 0 }, heart: [1.25, 0.27, 0.12], x: bed.x - 6.4, y: middle + 1.2, width: 1.86, heading: -0.1, beat: 2.1, bend: 0.3 }] });
    to.drawImage(canvas, (i % columns) * W, Math.floor(i / columns) * H, W, H), told.push(`${id}: ${kind} at ${bed.x.toFixed(1)}`);
  }
  return { shot: sheet.toDataURL("image/jpeg", 0.92), told };
}, [RESTS, Number(columns), only]);
writeFileSync(".shots/beds.jpg", Buffer.from(shot.split(",")[1], "base64")), console.log(told.join("\n")), await browser.close();
