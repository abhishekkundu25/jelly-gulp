// Whether jelly trembles: node scripts/calm.mjs [url] [--told]. Part of `npm run check`.
// The time stands between two pictures, so each run is the same. A hand swims in circles among large ones for some rounds. Told for each sort of body:
// - its flesh beside its spine and its skin as it is drawn, both as swings a second: slow ones are jelly, quick ones are trembling, in pixels at 1440 x 900
// - how far a place of a drawn body jumps within one picture, also as the solver takes it or leaves it, and how often that happens on the screen
import { skinOf } from "../src/body/skin.ts";
import { bring, coming, kindOf, lookOf, LOOKS, shapeOf } from "../src/looks/shapes.ts";
import { loadSeas, SEAS } from "../src/seas/index.ts";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), url = args.find((one) => one.startsWith("http")), server = url ? null : await serve(), browser = await chromium.launch();
/** Pixels above 4 swings a second in calm swimming, on average and at most; and how far a place may jump, in widths: one is 63 pixels there. For you and small ones the average is half of what it was on 29 December. */
const LIMITS = { larger: { mean: 1.0, most: 2.5 }, you: { mean: 0.75 }, smaller: { mean: 0.65 }, jump: 0.3 };
await Promise.all([bring(await coming()), loadSeas()]);
/** What the shaders are told of each kind. */
const KINDS = Object.fromEntries(LOOKS.map((kind) => { const { tall, shows, isWavy = false } = kindOf(kind), { radius, long } = skinOf(shapeOf(kind)); return [kind, { nose: 1 / tall, all: 2 / tall, shows, isWavy, radius: [...radius], long }]; }));
// Until somebody has a look of its own, another one stands in.
for (const sea of SEAS) for (const { lives } of sea(1).places) for (const { kind } of lives) KINDS[kind] ??= KINDS[lookOf(kind)];
let isBad = false;
try {
  const all = [], jumps = [];
  let swaps = 0, seconds = 0;
  for (const seed of [7, 11, 3]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 200)), (isBad = true)));
    await page.routeWebSocket(/.*/, () => {}), await page.goto(`${url ?? server.url}?still&seed=${seed}&width=${process.env.WIDTH ?? 2.2}&runs=9${process.env.QUERY ?? ""}`), await page.waitForFunction(() => window.gulp);
    const told = await page.evaluate((KINDS) => {
      const { rules, hand, bodies, water, step } = window.gulp, { truth } = rules, dt = 1 / 60, seen = new Map(), was = new Map(), jumps = [], per = bodies.rows.length / 8, STATIONS = [3, 7, 11, 15, 19, 23, 27], AROUND = [0, 3, 6, 9];
      const beats = new Map();
      /** Places of the skin as they are drawn, beside the middle of the creature, in its widths: the same sums as src/body/bodied.glsl and src/looks/shaders/solved.vert.glsl. */
      const bent = (one, row) => {
        const { rows } = bodies, first = row * per, { radius, shows } = KINDS[one.kind], { view } = truth, w = one.width, out = [];
        for (const i of STATIONS) {
          const at = (r, i, k) => rows[first + 4 * (32 * r + i) + k], b = [0, 1, 2].map((k) => at(1, i, k)), a = [0, 1, 2].map((k) => at(0, i + 1, k) - at(0, i - 1, k)), long = Math.hypot(...a), n = a.map((v) => v / long), side = [-(n[1] * b[2] - n[2] * b[1]), -(n[2] * b[0] - n[0] * b[2]), -(n[0] * b[1] - n[1] * b[0])];
          const x = at(0, i, 0) + view.x - one.x - (one === truth.you ? bodies.aside.x : 0), y = at(0, i, 1) + view.y - one.y - (one === truth.you ? bodies.aside.y : 0), taller = 1 + at(3, 2, 1), lean = Math.sin(shows * (1 - Math.abs(b[2])));
          out.push(x / w, y / w);
          for (const k of AROUND) {
            const c = Math.cos((k * Math.PI) / 6), s = Math.sin((k * Math.PI) / 6), r = radius[12 * i + k] + at(4 + k, i, 0), reach = r * (1 + (r / 0.62) ** 4) ** -0.25, wide = at(0, i, 3), up = c * r * taller, to = (s * r) / (1 + 0.8 * (taller - 1));
            const p = [0, 1, 2].map((d) => wide * (b[d] * up + side[d] * to) + at(4 + k, i, d + 1) * reach);
            out.push((x + p[0] + n[0] * p[2] * lean) / w, (y + p[1] + n[1] * p[2] * lean) / w);
          }
        }
        return out;
      };
      /** The same for one that bends by itself: src/looks/shaders/swims.glsl. */
      const swims = (one) => {
        const { nose, all, shows, isWavy, radius, long } = KINDS[one.kind], out = [], side = one.roll < 0 ? -1 : 1, beat = beats.get(one.id) ?? 6.28 * one.seed, q = bodies.trembles.get(one.id) ?? 0, up = one.pitch + (water.tumbles.get(one.id) ?? 0), round = shows + Math.acos(Math.max(-1, Math.min(1, one.roll))) * (1 - (2 * shows) / Math.PI);
        for (const i of STATIONS) for (const k of [-1, ...AROUND]) {
          const r = k < 0 ? 0 : radius[12 * i + k];
          let x = nose - (i / 31) * long, y = r * Math.cos((k * Math.PI) / 6) * (1 + q), z = (side * r * Math.sin((k * Math.PI) / 6)) / (1 + 0.6 * q);
          x /= 1 + 0.6 * q;
          const back = Math.max(nose - x, 0), calm = back / all, wave = isWavy ? 7.5 : 2.1, b = beat - wave * calm, much = isWavy ? 0.062 * all * calm * (1.4 - 0.4 * calm) : 0.17 * all * calm * calm, swing = much * Math.sin(b), slope = ((isWavy ? 1 : 2) * much * Math.sin(b)) / Math.max(back, 0.05) - ((much * wave) / all) * Math.cos(b), c = 1 / Math.hypot(1, slope), s = slope * c;
          if (isWavy) (x += s * y), (y = swing + c * y); else (x += s * z), (z = swing + c * z);
          const t = -0.10 * one.bend * one.roll * calm, dx = x - nose;
          (x = nose + dx * Math.cos(t) - y * Math.sin(t)), (y = dx * Math.sin(t) + y * Math.cos(t));
          [x, y] = [x * Math.cos(up) - y * Math.sin(up), x * Math.sin(up) + y * Math.cos(up)];
          out.push(Math.cos(round) * x - Math.sin(round) * z, y);
        }
        return out;
      };
      const drawn = (one, solved) => {
        if (!solved) return swims(one);
        const { row, shows = 1 } = solved, now = bent(one, row);
        if (shows >= 1) return now;
        const was = swims(one);
        return now.map((v, i) => was[i] + (v - was[i]) * shows);
      };
      rules.press();
      let swaps = 0;
      const quiet = new Map(), had = new Map();
      for (let n = 0; n < 24 * 60; n++) {
        const { you, view } = truth, t = n * dt;
        hand.mouse(720 + 230 * Math.cos(t / 1.53), 450 + 130 * Math.sin(t / 0.99));
        const events = step(dt);
        for (const { kind, id, on } of events) if (["bump", "knock", "burst", "gulp", "sock", "swallowed", "start"].includes(kind)) for (const one of [id, on, you.id]) quiet.set(one, n + 75);
        // You are drawn beside where the rules have you while you are in somebody and on your way out (`Bodies.aside`), so that is your middle. It must not jump either: from 0.55 widths in a picture on it does.
        const middle = [you.x + bodies.aside.x, you.y + bodies.aside.y], went = was.middle && truth.phase === "running" && !you.sockOf ? Math.hypot(middle[0] - was.middle[0], middle[1] - was.middle[1]) / you.width : 0;
        was.middle = middle;
        if (went > 0.55) jumps.push([went, t, "your middle", events.map(({ kind }) => kind).join("+")]);
        for (const one of [you, ...truth.creatures]) {
          beats.set(one.id, (beats.get(one.id) ?? 6.28 * one.seed) + dt * (2.4 + (3 * one.speed) / one.width));
          const solved = bodies.solved.get(one.id), onScreen = Math.abs(one.x - view.x) < 0.5 * view.wide && Math.abs(one.y - view.y) < 0.5 * view.tall, isIn = !!solved;
          if (had.has(one.id) && had.get(one.id) !== isIn && onScreen) swaps++;
          had.set(one.id, isIn);
          // In somebody it melts.
          if (one.heldBy) { was.delete(one.id); continue; }
          const at = drawn(one, solved), before = was.get(one.id);
          // As it turns past whoever looks its two sides, which are alike, change places: that is seen by nobody.
          const isMirrored = (j) => j % 10 && before.side !== at.side && !(solved?.shows >= 1);
          at.side = one.roll < 0;
          if (before && onScreen && truth.phase !== "waiting") for (let j = 0; j < at.length; j += 2) { const grown = before.w / one.width, far = Math.hypot(at[j] - before[j] * grown, at[j + 1] - before[j + 1] * grown); if (far > 0.12 && !isMirrored(j)) jumps.push([far, t, one === you ? "you" : one.kind, events.map(({ kind }) => kind).join("+")]); }
          at.w = one.width, was.set(one.id, at);
          if (!solved || (solved.shows ?? 1) < 1) continue;
          const flesh = [], out = bodies.flesh.out;
          for (const m of [0, 3, 6]) for (const i of [6, 10, 14, 18]) { const a = 4 * (32 * 13 * solved.row + 32 * (m + 1) + i); flesh.push(out[a] / one.width, out[a + 1] / one.width); }
          let list = seen.get(one.id);
          if (!list) seen.set(one.id, (list = { kind: one.kind, all: [] }));
          list.all.push({ n, size: one.width / you.width, w: one.width, px: 900 / view.tall, calm: Math.abs(one.roll) > 0.97 && !(quiet.get(one.id) > n) && !one.heldBy && !you.sockOf && !truth.inside && one.mood !== "rushes" && one.mood !== "winds", isYou: one === you, flesh, skin: at });
        }
      }
      // Windows of about a second in which it swims calmly, as swings a second.
      const N = 64, windows = [];
      for (const { kind, all } of seen.values()) for (let i = 0; i + N <= all.length; i += 32) {
        const list = all.slice(i, i + N);
        if (list[N - 1].n - list[0].n !== N - 1 || !list.every(({ calm }) => calm)) continue;
        const power = (of) => {
          const P = [0, 0, 0, 0, 0], many = list[0][of].length;
          for (let j = 0; j < many; j++) {
            // What it does evenly in this second, a line, is no swing.
            const x = list.map((one) => one[of][j]), first = x[0], slope = (x[N - 1] - x[0]) / (N - 1), y = x.map((v, k) => v - first - slope * k), mean = y.reduce((a, b) => a + b) / N;
            for (let f = 1; f < 32; f++) { let c = 0, s = 0; for (let k = 0; k < N; k++) { const v = (y[k] - mean) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / N)); c += v * Math.cos((2 * Math.PI * f * k) / N), s += v * Math.sin((2 * Math.PI * f * k) / N); } const often = (f * 60) / N; P[often < 2 ? 0 : often < 4 ? 1 : often < 8 ? 2 : often < 14 ? 3 : 4] += ((c * c + s * s) * 2 * 2.67) / (N * N * many); }
          }
          return P;
        };
        windows.push({ kind, sort: list[0].isYou ? "you" : list[0].size > 1.25 ? "larger" : list[0].size > 0.8 ? "even" : "smaller", w: list[0].w, scale: list[0].w * list[0].px, flesh: power("flesh"), skin: power("skin") });
      }
      return { windows, jumps, swaps };
    }, KINDS);
    all.push(...told.windows), jumps.push(...told.jumps.map((one) => [...one, seed])), (swaps += told.swaps), (seconds += 24), await page.close();
  }
  const groups = new Map();
  for (const one of all) for (const key of [`${one.sort} ${one.kind}`, one.sort]) groups.set(key, [...(groups.get(key) ?? []), one]);
  console.log("thousandths of the width at 0-2, 2-4, 4-8, 8-14, 14-30 swings a second | pixels above 4: average, most");
  for (const [key, list] of [...groups].sort()) for (const of of ["flesh", "skin"]) {
    const mean = [0, 1, 2, 3, 4].map((f) => 1000 * Math.sqrt(list.reduce((sum, one) => sum + one[of][f], 0) / list.length)), pixels = list.map((one) => Math.sqrt(one[of][2] + one[of][3] + one[of][4]) * one.scale), average = pixels.reduce((a, b) => a + b) / pixels.length, most = Math.max(...pixels), limit = LIMITS[key], isOver = limit && (average > limit.mean || most > (limit.most ?? Infinity));
    isBad ||= !!isOver;
    if (key.includes(" ") && of === "skin" && !args.includes("--told")) continue;
    console.log(`${limit ? (isOver ? "BAD " : "ok  ") : "    "} ${key.padEnd(17)} ${of} ${String(list.length).padStart(3)}  ${mean.map((v) => v.toFixed(1).padStart(6)).join("")} | ${average.toFixed(2).padStart(5)} ${most.toFixed(2).padStart(5)}`);
  }
  jumps.sort((a, b) => b[0] - a[0]);
  const far = jumps[0]?.[0] ?? 0;
  isBad ||= far > LIMITS.jump;
  console.log(`${far > LIMITS.jump ? "BAD " : "ok  "} the farthest jump of a place in one picture: ${far.toFixed(2)} widths  ${jumps.filter((one, i) => jumps.findIndex((other) => other[1] === one[1] && other[4] === one[4]) === i).slice(0, 6).map(([v, t, who, what, seed]) => `${who} ${v.toFixed(2)} at ${t.toFixed(2)} s of ${seed}${what ? ` (${what})` : ""}`).join(", ")}`);
  console.log(`     ${swaps} times in ${seconds} s the solver took or left one that was on the screen`);
} finally { await browser.close(), server?.close(); }
process.exitCode = isBad ? 1 : 0;
