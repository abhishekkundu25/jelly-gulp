// The twelve levels on one sheet, each with you, something to eat and somebody to fear, as large as in the game: node scripts/moods.mjs [columns] [level ...] [so many units further on] → .shots/moods.jpg, and .shots/moods-grey.jpg.
// Needs `npx vite --port 5293 --strictPort`.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
import { weedsAt } from "./scenes.mjs";
const [columns = "3", ...given] = process.argv.slice(2), shift = Number(given.find((one) => Number.isFinite(Number(one))) ?? 0), only = given.filter((one) => !Number.isFinite(Number(one))), TALL = 14.3, W = 960, H = 600, WIDE = (TALL * W) / H;
const many = (kind, width, places, juice) => places.map(([x, y], i) => [kind, width * (0.95 + 0.05 * (i % 3)), "food", x, y, { juice, beat: 1.7 * i, seed: (0.37 * i) % 1 }]), SHOAL = [[0, 0], [1.5, 0.7], [1.7, -0.8], [3.2, 0.1], [-1.4, 0.9], [0.6, 1.6]];
const at = (all, x, y) => all.map(([kind, width, sign, a, b, more]) => [kind, width, sign, x + a, y + b, more]);
/** Beside the middle of the picture, in units. `y`: how high the middle is over the ground. */
const LEVELS = [
  ["tide", "1  Tide Pool", { y: 6.4, high: 16, weeds: 26, all: [["puffer", 1.4, "large", 6, 0.5, { heading: Math.PI, roll: -1, juice: "currant" }], ...at(many("shrimp", 0.62, SHOAL.slice(0, 4), "orange"), 1.5, -3)] }],
  ["coral", "2  Coral Garden", { y: 6.2, high: 18, all: [["shark", 2.0, "large", 6.2, 1.8, { heading: Math.PI, roll: -1, juice: "currant" }], ...at(many("silver", 0.8, SHOAL, "lemon"), 0.6, -1.6)] }],
  ["kelp", "3  Kelp Forest", { y: 7, high: 40, all: [["eel", 1.3, "large", 5, 2.2, { heading: Math.PI, roll: -1, juice: "currant" }], ...at(many("gummy", 0.8, SHOAL.slice(0, 4), "raspberry"), 0.5, -2.8)] }],
  ["soda", "4  Soda Springs", { y: 7, high: 60, all: [["croc", 1.3, "large", 5.4, 2.4, { heading: Math.PI, roll: -1, juice: "currant" }], ...at(many("bottle", 0.8, SHOAL.slice(0, 4), "lime"), 0.8, -2.4)] }],
  ["ice", "5  Sugar Ice", { y: 7.4, high: 14.0, all: [["narwhal", 2.6, "large", 5.6, -0.6, { heading: Math.PI, roll: -1, juice: "sky" }], ...at(many("silver", 0.8, SHOAL.slice(0, 5), "raspberry"), 0.4, -3.6)] }],
  ["wreck", "6  The Wreck", { here: 113, y: 6.4, high: 60, all: [["eel", 1.3, "large", 5.2, 2.6, { heading: Math.PI, roll: -1, juice: "currant" }], ...at(many("ring", 0.8, SHOAL.slice(0, 4), "lemon"), 1.2, -2.2)] }],
  ["blue", "7  The Open Blue", { y: 90, high: 115, all: [["manta", 3.6, "large", 5.2, 2.6, { heading: Math.PI, roll: -1, juice: "sky" }], ...at(many("flyer", 0.75, [...SHOAL, [2.4, 2.2], [4.2, 1.4], [3.0, -1.6], [-0.4, -1.5]], "orange"), 0.4, -2.8)] }],
  ["midnight", "8  Midnight", { y: 6.8, high: 70, weeds: 9, all: [["sunfish", 3.0, "large", 5.6, 1.2, { heading: Math.PI, roll: -1, juice: "vanilla" }], ...at(many("parasol", 0.8, SHOAL.slice(0, 4), "sky"), 0.6, -3)] }],
  ["road", "9  The Whale Road", { y: 9, high: 60, all: [["blue", 3.0, "large", 3.8, 2.6, { heading: Math.PI, roll: -1 }], ...at(many("parasol", 0.9, SHOAL.slice(0, 4), "sky"), 1.0, -3.4)] }],
  ["deep", "10  The Great Deep", { y: 112, high: 115.4, all: [["serpent", 2.6, "large", 5.0, -2.4, { heading: Math.PI, roll: -1 }], ["ship", 0.8, "food", 1.2, 3.75, { juice: "orange" }], ["ship", 0.75, "food", 6.2, 3.8, { juice: "orange", heading: Math.PI, roll: -1 }], ...at(many("calf", 0.8, SHOAL.slice(0, 2), "sky"), -5.5, -4.8)] }],
  ["trench", "11  The Dark Trench", { y: 8, high: 60, all: [["squid", 2.6, "large", 3.6, 2.2, { heading: Math.PI, roll: -1 }], ...at(many("submarine", 0.9, [[0, 0], [4, -1]], "lemon"), 0.4, -3.4)] }],
  ["storm", "12  The Kraken", { y: 56.8, high: 60, time: 15.44, all: [["kraken", 4.4, "large", 5.0, -1.6, { heading: Math.PI, roll: -1 }], ...at(many("calf", 0.9, [[0, 0], [3.2, -0.6]], "sky"), -3.5, -4.6)] }],
  // Not on the sheet, but by name.
  ["reef", "2  Coral Garden, the old reef", { y: 6.2, high: 20, all: [["shark", 2.0, "large", 6.2, 2.8, { heading: Math.PI, roll: -1, juice: "currant" }], ...at(many("star", 0.8, SHOAL.slice(0, 4), "lemon"), 1.6, -0.4)] }],
  ["reef", "2  The Royal Seahorse at rest", { here: 31.87, y: 6.2, high: 20, all: [["seahorse", 3.6, "large", 0.1, -0.5, { heading: 1.36, juice: "raspberry" }], ...at(many("star", 0.8, SHOAL.slice(0, 3), "sky"), 6.6, -1.4)] }, "rest"],
].filter(([id]) => only.length ? only.includes(id) : id !== "reef");
const scenes = LEVELS.map(([land, name, { y, high, weeds = 0, time = 7, all, here = 100 + shift }]) => [name, { land, x: here, y, high, tall: TALL, time, weeds: weeds ? [...weedsAt(here - 0.5 * WIDE, here + 0.5 * WIDE, weeds, 5)].map((one) => ({ ...one, high: 0.8 * one.high })) : [], all: [...all.map(([kind, width, sign, a, b, more]) => ({ kind, width, sign, x: here + a, y: y + b, beat: 1, ...more })), { kind: "you", heart: [1.25, 0.27, 0.12], x: here - (name.includes("Seahorse") ? 7.5 : 4.2), y: y - 0.2, width: 1.35, heading: 0.06, beat: 2.1, bend: 0.4 }] }]);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
page.on("pageerror", (error) => console.log(String(error).slice(0, 3000))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1500)));
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const shots = await page.evaluate(([scenes, columns, grey]) => {
  const w = Math.floor(2400 / columns), h = Math.round((w * 600) / 960), canvas = document.querySelector("canvas"), sheet = (filter) => { const it = Object.assign(document.createElement("canvas"), { width: w * columns, height: h * Math.ceil(scenes.length / columns) }), to = it.getContext("2d"); (to.imageSmoothingQuality = "high"), (to.font = "600 20px system-ui"); return { it, to, filter }; }, sheets = [sheet("none"), sheet("grayscale(1)")];
  scenes.forEach(([name, scene], i) => { window.bench.draw(scene); for (const { to, filter } of sheets) { const x = (i % columns) * w, y = Math.floor(i / columns) * h; (to.filter = filter), to.drawImage(canvas, x, y, w - 4, h - 4), (to.filter = "none"), (to.fillStyle = "#0009"), to.fillRect(x + 8, y + h - 40, 14 + to.measureText(name).width, 28), (to.fillStyle = "#fff"), to.fillText(name, x + 15, y + h - 19); } });
  return sheets.map(({ it }) => it.toDataURL("image/jpeg", 0.9));
}, [scenes, Number(columns)]);
shots.forEach((shot, i) => writeFileSync(`.shots/moods${i ? "-grey" : ""}.jpg`, Buffer.from(shot.split(",")[1], "base64")));
await browser.close();
