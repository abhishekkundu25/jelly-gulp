// Pictures around the first time that something happens in the game: node scripts/moment.mjs <seed> <event> <from> <to> <every> <name> [size], as in 11 burst -1.2 1 0.12 burst
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { rolldown } from "rolldown";
import * as browsers from "./silent.mjs";
const [seed, wanted, before, after, every, name] = [Number(process.argv[2]), process.argv[3], ...process.argv.slice(4, 7).map(Number), process.argv[7]];
const [wide, high] = (process.argv[8] ?? "1000x640").split("x").map(Number);
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const b = await browsers.chromium.launch(), p = await b.newPage({ viewport: { width: wide, height: high } });
p.on("pageerror", (e) => console.log("ERROR", String(e))), p.on("console", (m) => m.type() === "error" && console.log("ERROR", m.text().slice(0, 600)));
await p.routeWebSocket(/.*/, () => {});
const open = async () => { await p.goto(`http://localhost:5292/?still&seed=${seed}`); await p.waitForFunction(() => window.gulp); await p.addScriptTag({ content: code }); await p.evaluate((seed) => { const { rules, step, draw } = gulp, by = hands.HANDS.good(seed); window.time = 0; window.go = (until, isDrawn) => { const all = []; while (time < until - 1e-6) { const e = step(1 / 60, by(rules, 1 / 60)); if (isDrawn) draw(1 / 60, e); time += 1 / 60; all.push(...e.map((x) => [time, x.kind + (x.state ? " " + x.state : "")])); } return all; }; }, seed); };
await open();
const at = (await p.evaluate(() => go(140, false))).find(([, k]) => k === wanted)?.[0];
console.log(wanted, at);
await open(), await p.evaluate(([a, c]) => (go(a, false), go(c, true)), [at + before - 0.5, at + before]);
mkdirSync(`.shots/${name}`, { recursive: true });
const shots = [];
for (let t = before; t < after; t += every) { await p.evaluate((t) => go(t, true), at + t); shots.push(`.shots/${name}/${String(shots.length).padStart(3, "0")}.jpg`); await p.screenshot({ path: shots.at(-1), type: "jpeg", quality: 88 }); }
await b.close();
execFileSync("node", ["scripts/side.mjs", `.shots/${name}.jpg`, wide > high ? "5" : "9", wide > high ? "396" : "220", ...shots]);
