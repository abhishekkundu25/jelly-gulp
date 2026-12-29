// How the fish itself moves, not only where it is: node scripts/turns.mjs [url] [--film scene]. Ends with an error when anything of it jumps.
// The time stands between two pictures, so each run is the same. A hand turns round, circles, and eats: before it, beside it, behind it, out of a shoal, and two
// at once. Told: how fast it turns, how often it changes the way it turns, how fast its side goes round, and how fast the quickest place of its drawn body
// goes beside its middle, in widths a second. Turn and side: what the first version did that somebody liked (15b0826). Its tail snapped over at every beat, at 42 to 69
// widths a second; now it swings, and the quickest turn round needs 14.
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), url = args.find((one) => one.startsWith("http")), film = args.includes("--film") ? args[args.indexOf("--film") + 1] : "", server = url ? null : await serve(), browser = await chromium.launch();
const LIMITS = { turn: 13.1, roll: 14.5, changes: 1.0, body: 18 };
// Then the others by their weight, from small ones to the giant, while one weaves past them closely.
/** Where the pointer goes, in widths beside the fish: x, y, and seconds it stays; and what there is to eat, where. */
const SCENES = {
  "long ways": { way: [[6, 0, 1.2], [-6, 1, 1.2], [5, 3, 1.2], [-4, -2, 1.2]] },
  "left right quick": { way: Array.from({ length: 6 }, (_, i) => [i % 2 ? -3.2 : 3.2, 0, 0.42]) },
  "up and down": { way: [[0.2, 4, 1], [-0.1, -4, 1], [0.2, 4, 1], [-0.2, -4, 1]] },
  circles: { circle: 5 },
  "eats ahead": { food: [[2.6, 0]], way: [[2.6, 0, 1.4]] }, "eats above": { food: [[0.2, 1.5]], way: [[0.2, 1.5, 1.4]] }, "eats below": { food: [[-0.1, -1.5]], way: [[-0.1, -1.5, 1.4]] },
  "eats behind": { food: [[-2.2, 0.1]], way: [[-2.2, 0.1, 1.6]] }, "eats close behind": { food: [[-1.25, -0.2]], way: [[-1.25, -0.2, 1.4]] }, "swims past one": { food: [[1.8, 0.75]], way: [[4.5, 0, 1.4]] },
  "eats a shoal": { food: [[2, 0.5], [2.6, -0.4], [3.1, 0.6], [2.4, 1.3]], way: [[2, 0.5, 0.35], [2.6, -0.4, 0.35], [3.1, 0.6, 0.35], [2.4, 1.3, 1]] }, "two at once": { food: [[1.5, 0.1], [-1.5, 0.1]], way: [[1.5, 0.1, 0.45], [-1.5, 0.1, 1.4]] },
};
/**
 * The others, while you weave past closely from side to side. The heavier somebody is, the slower: `heavy` is how much slower than a small fish (src/rules/swim.ts).
 * `jolt`: how much its speed changes at most from one picture to the next, in its widths a second.
 */
const OTHERS = { "a hunter": { kind: "shark", half: 1.45, width: 1.9, hunts: true, seconds: 14 }, "a hunter from afar": { kind: "shark", half: 1.45, width: 1.9, hunts: true, seconds: 5, far: true }, "the crocodile": { kind: "croc", half: 2.3, width: 3.5, hunts: true, seconds: 14 }, "the corsair": { kind: "corsair", half: 1.65, width: 3.5, hunts: true, seconds: 14 }, "a large gummy": { kind: "gummy", width: 1.17, seconds: 7 }, "an eel": { kind: "eel", width: 1.5, half: 2.7, seconds: 7 }, "a bumped one": { kind: "gummy", width: 1, seconds: 5, bumped: true }, "a small one": { kind: "gummy", width: 0.6, seconds: 5, stays: true }, "the giant": { giant: true, seconds: 9 } };
let isBad = false;
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 200)), (isBad = true)));
  await page.goto(`${url ?? server.url}?still&seed=7&runs=9`), await page.waitForFunction(() => window.gulp);
  await page.evaluate(() => {
    const { rules, hand, bodies, step, draw } = window.gulp, { truth } = rules, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), dt = 1 / 60;
    const point = (x, y) => { const { view } = truth; hand.mouse((0.5 + (x - view.x) / view.wide) * innerWidth, (0.5 - (y - view.y) / view.tall) * innerHeight); };
    /** The places of its drawn body beside its middle, in its widths. */
    const places = () => { const row = bodies.solved.get(truth.you.id).row, first = row * (bodies.rows.length / 8), out = [], { you, view } = truth; for (let i = 0; i < 32; i += 2) out.push([(bodies.rows[first + 4 * i] + view.x - you.x) / you.width, (bodies.rows[first + 4 * i + 1] + view.y - you.y) / you.width]); return out; };
    rules.press();
    window.scene = function* ({ way = [], food = [], circle = 0 }) {
      // It comes to rest in the middle of the water, alone.
      const { you } = truth;
      const alone = (keep = []) => { for (const one of truth.creatures) if (!keep.includes(one) && !one.heldBy) one.x = you.x + 1e4; };
      for (let i = 0; i < 70; i++) you.y += (0.5 * truth.tall - you.y) * 0.2, you.vy = 0, you.pearls = 3, alone(), point(you.x + (i < 40 ? 1.5 : 0) * you.width, you.y), step(dt);
      // What there is to eat is taken from those that come.
      const meals = [];
      for (let n = 0; meals.length < food.length && n < 900; n++) { step(dt), point(you.x, you.y); for (const one of truth.creatures) if (meals.length < food.length && !one.heldBy && !meals.includes(one) && one.fit === "food" && !one.hunts) meals.push(one); alone(meals); for (const one of meals) one.x = you.x + 40 * you.width; }
      const x0 = you.x, y0 = you.y, w = you.width;
      meals.forEach((one, i) => { one.x = x0 + food[i][0] * w, one.y = y0 + food[i][1] * w, one.vx = one.vy = 0, one.width = 0.5 * w; if (one.shoal) one.shoal = { x: one.x, y: one.y, heading: 0, toHeading: 0, speed: 0, next: 99 }, one.offX = one.offY = 0; });
      const told = { turn: 0, roll: 0, changes: 0, body: 0, gulps: 0, time: 0 }, lies = () => ({ h: you.heading, r: you.roll, at: places() });
      let was = lies(), sign = 0, px = x0, py = y0;
      const go = function* (toX, toY, seconds, isRound) {
        const fromX = px, fromY = py;
        for (let t = 0; t < seconds; t += dt) {
          const k = Math.min(1, t / 0.28), e = k * k * (3 - 2 * k);
          isRound ? ((px = you.x + 2.6 * w * Math.cos(3.6 * t)), (py = you.y + 2.6 * w * Math.sin(3.6 * t))) : ((px = fromX + (toX - fromX) * e), (py = fromY + (toY - fromY) * e));
          alone(meals), point(px, py);
          const events = step(dt), now = lies(), turn = wrap(now.h - was.h) / dt;
          told.turn = Math.max(told.turn, Math.abs(turn)), told.roll = Math.max(told.roll, Math.abs(now.r - was.r) / dt), told.time += dt, told.gulps += events.filter(({ kind }) => kind === "gulp").length;
          if (Math.abs(turn) > 0.8) { if (sign && Math.sign(turn) !== sign) told.changes++; sign = Math.sign(turn); }
          if (!you.sockOf && !truth.inside) now.at.forEach(([x, y], i) => (told.body = Math.max(told.body, Math.hypot(x - was.at[i][0], y - was.at[i][1]) / dt)));
          was = now, yield told;
        }
      };
      for (const [x, y, stays] of way) yield* go(x0 + x * w, y0 + y * w, 0.28 + stays, false);
      if (circle) yield* go(0, 0, circle, true);
      return told;
    };
    window.past = ({ kind, width, hunts = false, half = 1.05, seconds, bumped = false, stays = false, giant = false, far = false }, seed) => {
      // At the last place of the sea, where there is room, and the giant comes.
      rules.restart(seed), rules.press(), Object.assign(truth, { place: truth.sea.places.length - 1, borders: truth.sea.places.slice(1).map(() => [1, -1]), tall: truth.sea.places.at(-1).tall });
      const { you } = rules.truth, moods = {};
      let one = null, was = null;
      const alone = () => { for (const other of truth.creatures) if (other !== one && !other.heldBy && other.id !== truth.giant.id) other.x = truth.you.x + 1e4; };
      for (let i = 0; i < 110; i++) truth.you.y += (30 - truth.you.y) * 0.06, (truth.you.vy = 0), point(truth.you.x + 0.1, truth.you.y), step(dt);
      for (let n = 0; n < 1500 && !(giant ? truth.giant.state === "body" : (one = truth.creatures.find((other) => !other.heldBy && other.shoal) ?? null)); n++) point(truth.you.x + 0.1, truth.you.y), (truth.you.safe = 9), step(dt), giant && alone();
      if (giant) one = truth.creatures.find(({ id }) => id === truth.giant.id);
      const me = truth.you, w = me.width;
      if (!giant) Object.assign(one, { kind, half, hunts, flees: 0, habit: undefined, home: null, eats: [], isPast: false, isOutgrown: false, blows: 1, width: width * w, rests: width * w, x: me.x + (bumped ? 2.2 : far ? 8.5 : 4.2) * w, y: me.y + 0.4 * w, vx: 0, vy: 0, calm: -1, rushes: 0, left: 0, mood: "swims", shoal: { x: me.x + 4 * w, y: me.y, heading: Math.PI, toHeading: Math.PI, speed: 0.75 * w, next: 99 }, offX: 0, offY: 0 });
      for (let i = 0; i < 40; i++) alone(), point(me.x, me.y), (me.safe = 9), step(dt);
      for (let i = 0; i < seconds * 60; i++) {
        alone(), (me.safe = 9), (me.pearls = 3);
        if (hunts) one.rushes = Math.min(one.rushes, 1), one.mood === "swims" && (one.calm = -1);
        // Close past its nose, from side to side, over and under.
        const t = i * dt, reach = 1.3 * w + (giant ? 0.5 : 0.7) * one.width;
        if (far && one.mood === "hunts" && Math.hypot(one.x - me.x, one.y - me.y) < 6.5 * w) one.x += Math.sign(one.x - me.x) * 0.02 * w;
        far ? point(me.x + 2 * w * Math.sin(3.1 * t), me.y + 2 * w * Math.sin(2.3 * t)) : bumped && t < 0.8 ? point(one.x, one.y) : point(one.x + reach * Math.sin(3.1 * t), one.y + 0.8 * reach * Math.sin(2.3 * t + 1));
        const at = [one.x, one.y];
        step(dt);
        if (!truth.creatures.includes(one) || truth.inside || one.heldBy) break;
        const row = bodies.solved.get(one.id)?.row, places = [];
        if (row !== undefined) for (let k = 0, first = row * (bodies.rows.length / 8); k < 32; k += 2) places.push([(bodies.rows[first + 4 * k] + truth.view.x - one.x) / one.width, (bodies.rows[first + 4 * k + 1] + truth.view.y - one.y) / one.width]);
        const now = { h: one.heading, p: one.pitch, r: one.roll, vx: (one.x - at[0]) / dt / one.width, vy: (one.y - at[1]) / dt / one.width, places };
        if (was) {
          const mood = (moods[one.mood] ??= { nose: 0, side: 0, body: 0, jolt: 0, heavy: one.heavy ?? 0, time: 0 }), set = (key, much) => (mood[key] = Math.max(mood[key], much));
          mood.time += dt, set("nose", Math.abs(wrap(now.p - was.p)) / dt), set("side", Math.abs(now.r - was.r) / dt), set("jolt", Math.hypot(now.vx - was.vx, now.vy - was.vy));
          if (places.length && was.places.length) places.forEach(([x, y], k) => set("body", Math.hypot(x - was.places[k][0], y - was.places[k][1]) / dt));
        }
        was = now;
      }
      return moods;
    };
    window.runs = (scene) => { const all = window.scene(scene); for (;;) { const { done, value } = all.next(); if (done) return value; } };
    window.shoot = (scene) => { window.now = window.scene(scene); };
    window.more = () => { const { done } = window.now.next(); draw(dt); return !done; };
  });
  if (film) {
    mkdirSync(".shots", { recursive: true });
    await page.evaluate((scene) => window.shoot(scene), SCENES[film]);
    const shots = [];
    while (shots.length < 60 && (await page.evaluate(() => window.more()))) shots.push((await page.screenshot({ type: "jpeg", quality: 85, clip: { x: 350, y: 175, width: 500, height: 400 } })).toString("base64"));
    const sheet = await browser.newPage({ viewport: { width: 2000, height: 1600 } });
    await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(10,200px)}img{width:200px;display:block}</style>${shots.map((data) => `<img src="data:image/jpeg;base64,${data}">`).join("")}`), await sheet.waitForTimeout(200);
    await sheet.screenshot({ path: `.shots/turn-${film.replaceAll(" ", "-")}.jpg`, type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: 2000, height: 160 * Math.ceil(shots.length / 10) } });
  } else {
    for (const [name, scene] of Object.entries(SCENES)) {
      const { turn, roll, changes, body, gulps, time } = await page.evaluate((scene) => window.runs(scene), scene), a = changes / time, wants = scene.food?.length ?? 0;
      const wrong = [turn > LIMITS.turn && "turns too fast", roll > LIMITS.roll && "goes round too fast", !scene.food && name !== "left right quick" && a > LIMITS.changes && "changes its mind", body > LIMITS.body && "its body jumps", wants && gulps < (name === "swims past one" ? 0 : wants) && "did not eat"].filter(Boolean);
      isBad ||= wrong.length > 0;
      console.log(`${wrong.length ? "BAD " : "ok  "} ${name.padEnd(18)} turn ${turn.toFixed(1).padStart(5)}  side ${roll.toFixed(1).padStart(5)}  changes ${changes}  body ${body.toFixed(1).padStart(5)}  ${wants ? `ate ${gulps} of ${wants}` : ""}  ${wrong.join(", ")}`);
    }
    for (const [name, asked] of Object.entries(OTHERS)) {
      // Three different runs, and the worst of each mood.
      const moods = {};
      for (const seed of [3, 8, 21]) for (const [mood, told] of Object.entries(await page.evaluate(([asked, seed]) => window.past(asked, seed), [asked, seed]))) { const all = (moods[mood] ??= { time: 0 }); for (const key of Object.keys(told)) all[key] = key === "time" ? all.time + told.time : Math.max(all[key] ?? 0, told[key]); }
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
