// How the fish itself moves, not only where it is: node scripts/turns.mjs [url] [--film scene] [--form 4]. Ends with an error when anything of it jumps.
// The time stands between two pictures, so each run is the same. A hand turns round, circles, and eats: before it, beside it, behind it, out of a shoal, and two
// at once. Told: how fast it turns, how often it changes the way it turns, how fast its side goes round, and how fast the quickest place of its drawn body
// goes beside its middle, in widths a second. Turn and side: what the first version did that somebody liked (15b0826). Its tail snapped over at every beat, at 42 to 69
// widths a second; now it swings. The quickest turn round needs 18.4: it is longer than it was
// behind its middle and does not fold up any more, so the end of its tail goes farther in the same turn.
import { mkdirSync } from "node:fs";
import { acts, SCENES } from "./acts.mjs";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
import { skinOf } from "../src/body/skin.ts";
import { loadForms } from "../src/looks/forms.ts";
import { shapeOf } from "../src/looks/shapes.ts";
const args = process.argv.slice(2), url = args.find((one) => one.startsWith("http")), film = args.includes("--film") ? args[args.indexOf("--film") + 1] : "", server = url ? null : await serve(), browser = await chromium.launch();
/** With `--form` you are what you have become after so many great fish, in that sea, and only your own turns are looked at. A longer body goes farther at its end in the same turn. */
const form = args.includes("--form") ? Number(args[args.indexOf("--form") + 1]) : 0;
await loadForms();
const LIMITS = { turn: 13.1, roll: 14.5, changes: 1.0, body: (19 * skinOf(shapeOf(`you ${form}`)).long) / skinOf(shapeOf("you")).long };
// Then the others by their weight, from small ones to the giant, while one weaves past them closely.
/**
 * The others, while you weave past closely from side to side. The heavier somebody is, the slower: `heavy` is how much slower than a small fish (src/rules/swim.ts).
 * `jolt`: how much its speed changes at most from one picture to the next, in its widths a second.
 */
const OTHERS = { "a hunter": { kind: "shark", half: 1.45, width: 1.9, hunts: true, seconds: 14 }, "a hunter from afar": { kind: "shark", half: 1.45, width: 1.9, hunts: true, seconds: 5, far: true }, "the crocodile": { kind: "croc", half: 2.3, width: 3.5, hunts: true, seconds: 14 }, "the corsair": { kind: "corsair", half: 1.65, width: 3.5, hunts: true, seconds: 14 }, "a large gummy": { kind: "gummy", width: 1.17, seconds: 7 }, "an eel": { kind: "eel", width: 1.9, half: 2.7, seconds: 8 }, "a bumped one": { kind: "gummy", width: 1, seconds: 5, bumped: true }, "a small one": { kind: "gummy", width: 0.6, seconds: 5, stays: true }, "the giant": { giant: true, seconds: 9 } };
let isBad = false;
try {
  const open = async (width = 1) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 200)), (isBad = true)));
    await page.goto(`${url ?? server.url}?still&seed=7&runs=9&width=${width}${form ? `&depth=${form}` : ""}`), await page.waitForFunction(() => window.gulp);
    await page.evaluate(acts);
    return page;
  };
  if (film) {
    const page = await open();
    mkdirSync(".shots", { recursive: true });
    await page.evaluate((scene) => window.shoot(scene), SCENES[film]);
    const shots = [];
    while (shots.length < 60 && (await page.evaluate(() => window.more()))) shots.push((await page.screenshot({ type: "jpeg", quality: 85, clip: { x: 350, y: 175, width: 500, height: 400 } })).toString("base64"));
    const sheet = await browser.newPage({ viewport: { width: 2000, height: 1600 } });
    await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(10,200px)}img{width:200px;display:block}</style>${shots.map((data) => `<img src="data:image/jpeg;base64,${data}">`).join("")}`), await sheet.waitForTimeout(200);
    await sheet.screenshot({ path: `.shots/turn-${film.replaceAll(" ", "-")}.jpg`, type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: 2000, height: 160 * Math.ceil(shots.length / 10) } });
  } else {
    // Six side by side, and each run on a page of its own: what is left of one run changes the next, so that way each is the same every time.
    const others = Object.entries(form ? {} : OTHERS).flatMap(([name, asked]) => [3, 8, 21].map((seed) => [name, asked, seed])), ran = new Map(), went = new Map(), jobs = [...Object.entries(SCENES).map(([name, scene]) => Object.assign(async (page) => ran.set(name, await page.evaluate((scene) => window.runs(scene), scene)), { width: scene.dash ? 2 : 1 })), ...others.map(([name, asked, seed]) => async (page) => went.set(name + seed, await page.evaluate(([asked, seed]) => window.past(asked, seed), [asked, seed])))];
    await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift()); ) { const page = await open(job.width); await job(page), await page.close(); } }));
    for (const [name, scene] of Object.entries(SCENES)) {
      const { turn, roll, changes, body, gulps, meals, time } = ran.get(name), a = changes / time, wants = form ? meals : scene.food?.length ?? 0;
      const wrong = [turn > LIMITS.turn && "turns too fast", roll > LIMITS.roll && "goes round too fast", !scene.food && name !== "left right quick" && a > LIMITS.changes && "changes its mind", body > LIMITS.body && "its body jumps", wants && gulps < (name === "swims past one" ? 0 : wants) && "did not eat"].filter(Boolean);
      isBad ||= wrong.length > 0;
      console.log(`${wrong.length ? "BAD " : "ok  "} ${name.padEnd(18)} turn ${turn.toFixed(1).padStart(5)}  side ${roll.toFixed(1).padStart(5)}  changes ${changes}  body ${body.toFixed(1).padStart(5)}  ${wants ? `ate ${gulps} of ${wants}` : ""}  ${wrong.join(", ")}`);
    }
    for (const [name, asked] of Object.entries(form ? {} : OTHERS)) {
      // Three different runs, and the worst of each mood.
      const moods = {};
      for (const seed of [3, 8, 21]) for (const [mood, told] of Object.entries(went.get(name + seed))) { const all = (moods[mood] ??= { time: 0 }); for (const key of Object.keys(told)) all[key] = key === "time" ? all.time + told.time : Math.max(all[key] ?? 0, told[key]); }
      for (const [mood, { nose, side, body, jolt, heavy, time }] of Object.entries(moods)) {
        // The heavier the slower, but the ends of a long one go farther in the same turn. One that you have bumped is a toy: it may start at once and turn over.
        const isToy = asked.bumped || asked.stays || mood === "flies", reach = Math.sqrt((asked.half ?? 1.05) / 1.05), most = { nose: 7.7 / heavy + (mood === "flies" ? 2 : 0), side: 12.6 / heavy, body: isToy ? 20 : (23 * reach) / heavy, jolt: isToy ? 20 : 2.8 / heavy }, told = { nose, side, body, jolt }, wrong = Object.keys(most).filter((key) => told[key] > most[key]);
        isBad ||= wrong.length > 0;
        console.log(`${wrong.length ? "BAD " : "ok  "} ${name.padEnd(18)} ${mood.padEnd(7)} ${time.toFixed(1).padStart(5)} s  heavy ${heavy.toFixed(2)}  nose ${nose.toFixed(1).padStart(5)}  side ${side.toFixed(1).padStart(5)}  body ${body.toFixed(1).padStart(5)}  jolt ${jolt.toFixed(2)}${wrong.length ? `  too much: ${wrong.join(", ")}` : ""}`);
      }
    }
  }
} finally { await browser.close(), server?.close(); }
process.exitCode = isBad ? 1 : 0;
