// Whether a fish still looks like a fish while it swims, turns and eats: node scripts/shape.mjs [url] [--form 4]. Part of `npm run check`.
// Of every picture the outline of the drawn trunk is worked out, without fins, from the points of its shape as src/body/bodied.glsl bends them. Told:
// - how many times as long as high it is, and in how many pictures it is less than it should be, and for how long at once
// - the smallest radius of its outline in widths: how sharp a corner it has, over a sixth of a turn, tail and lips apart
// - how much its height swings
import { skinOf } from "../src/body/skin.ts";
import { formOf, loadForms } from "../src/looks/forms.ts";
import { bring, coming, kindOf, shapeOf } from "../src/looks/shapes.ts";
import { acts, SCENES } from "./acts.mjs";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
await Promise.all([bring(await coming()), loadForms()]);
/** With `--form` you are what you have become after so many great fish, and only you are looked at. */
const args = process.argv.slice(2), form = args.includes("--form") ? Number(args[args.indexOf("--form") + 1]) : 0, url = args.find((one) => one.startsWith("http")), server = url ? null : await serve(), browser = await chromium.launch();
/** Longer than high in calm and at least; shorter than that only for a real moment, and so long; no corner sharper than this; and how far its height may swing as usual. */
const LIMITS = { calm: 1.4, least: 1.35, seconds: 0.25, share: 0.28, radius: 0.2, swing: 0.085 * formOf(form).high };
/** The others have noses more pointed than yours, and are bumped here, which is a real moment. */
const THEIRS = { ...LIMITS, radius: 0.12, swing: 0.12 };
/** The points of the trunk of a kind: how far behind the nose, up and aside. */
const pointsOf = (kind) => {
  const shape = shapeOf(kind === "you" ? `you ${form}` : kind), { position, loose } = shape, { nose, long, radius } = skinOf(shape), out = [];
  let ends = 31;
  while (ends > 8 && radius[12 * ends] + radius[12 * ends + 6] < 0.16) ends--;
  for (let i = 0; i < position.length / 3; i += 2) if (loose[2 * i] === 0 && loose[2 * i + 1] < 0.5) out.push(nose - position[3 * i], position[3 * i + 1], position[3 * i + 2]);
  return { points: out, long, ends: ends / 31, shows: kindOf(kind).shows };
};
const KINDS = Object.fromEntries(["you", "gummy", "shark", "corsair", "eel", "bean"].map((kind) => [kind, pointsOf(kind)]));
const OTHERS = { "a gummy": { kind: "gummy", width: 1.17, seconds: 7 }, "a bumped gummy": { kind: "gummy", width: 1, seconds: 5, bumped: true }, "a bean": { kind: "bean", width: 0.95, seconds: 7 }, "a shark": { kind: "shark", half: 1.45, width: 1.9, hunts: true, seconds: 10 }, "the corsair": { kind: "corsair", half: 1.65, width: 3.5, hunts: true, seconds: 10 }, "an eel": { kind: "eel", width: 1.9, half: 2.7, seconds: 8 } };
/** Goes into the page: `outline(one)` tells its shape in this picture. */
const drawing = (KINDS) => {
  const { bodies, rules: { truth } } = window.gulp;
  window.outline = (one) => {
    const solved = bodies.solved.get(one.id);
    if (!solved || solved.shows < 1) return null;
    const { rows } = bodies, first = solved.row * (rows.length / 8), at = (r, i, k) => rows[first + 4 * (32 * r + Math.max(0, Math.min(31, i))) + k], { points, long, ends, shows } = KINDS[one.kind], w = one.width, taller = at(3, 2, 1), all = [];
    const soft = (f) => [0.5 * (0.5 - f) ** 2, 0.75 - f * f, 0.5 * (0.5 + f) ** 2];
    for (let p = 0; p < points.length; p += 3) {
      const u = Math.max(0, Math.min(1, points[p] / long)) * 31, s = u / 31;
      if (s > ends) continue;
      const i = Math.floor(u + 0.5), W = soft(u - i), D = [u - i - 0.5, -2 * (u - i), u - i + 0.5], sum = (r, k, by = W) => by[0] * at(r, i - 1, k) + by[1] * at(r, i, k) + by[2] * at(r, i + 1, k);
      const flat = taller * Math.max(0, Math.min(1, (1 - points[p] / long) / 0.45)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, (1 - points[p] / long) / 0.45))), y = points[p + 1] * (1 + flat), z = points[p + 2] / (1 + 0.8 * flat), far = Math.max(Math.hypot(y, z), 1e-4), v = (Math.atan2(z, y) / (2 * Math.PI)) * 12, k = Math.floor(v + 0.5), Y = soft(v - k), t = Math.min(1, far / 0.24), fades = t * t * (3 - 2 * t), reach = far * (1 + (far / 0.62) ** 4) ** -0.25;
      const around = (c) => Y.reduce((all, much, n) => all + much * sum(4 + ((k + n - 1 + 24) % 12), c), 0), bulges = [0, 2].reduce((sum, b) => sum + at(3, 10, b + 1) * Math.exp(-(((points[p] - at(3, 10, b)) / 0.25) ** 2)), 0), more = around(0) * fades + bulges, a = [0, 1, 2].map((c) => sum(0, c, D)), size = Math.hypot(...a) || 1, n = a.map((c) => c / size);
      let b = [0, 1, 2].map((c) => sum(1, c));
      const slip = b[0] * n[0] + b[1] * n[1] + b[2] * n[2];
      b = b.map((c, d) => c - slip * n[d]);
      const high = Math.hypot(...b) || 1;
      b = b.map((c) => c / high);
      const side = [-(n[1] * b[2] - n[2] * b[1]), -(n[2] * b[0] - n[0] * b[2]), -(n[0] * b[1] - n[1] * b[0])], up = y + (y / far) * more, to = z + (z / far) * more, wide = sum(0, 3), q = [0, 1, 2].map((d) => wide * (b[d] * up + side[d] * to) + around(d + 1) * reach), lean = Math.sin(shows * (1 - Math.abs(b[2])));
      all.push([(sum(0, 0) + q[0] + n[0] * q[2] * lean) / w, (sum(0, 1) + q[1] + n[1] * q[2] * lean) / w, s / ends]);
    }
    // Its outline without hollows, and along and across the line from its nose to its tail.
    all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (list) => { const out = []; for (const p of list) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); }, hull = [...half(all), ...half([...all].reverse())];
    const last = Math.round(31 * ends), ax = (at(0, 1, 0) - at(0, last, 0)) / w, ay = (at(0, 1, 1) - at(0, last, 1)) / w, long_ = Math.hypot(ax, ay) || 1, ex = ax / long_, ey = ay / long_, along = hull.map(([x, y]) => x * ex + y * ey), across = hull.map(([x, y]) => y * ex - x * ey), length = Math.max(...along) - Math.min(...along), height = Math.max(...across) - Math.min(...across);
    // How sharp its sharpest corner is: the shortest way along it within which it turns by a sixth of a whole turn.
    let radius = 9;
    const N = hull.length, way = hull.map((p, i) => Math.atan2(hull[(i + 1) % N][1] - p[1], hull[(i + 1) % N][0] - p[0])), far = hull.map((p, i) => Math.hypot(hull[(i + 1) % N][0] - p[0], hull[(i + 1) % N][1] - p[1])), isTail = ([, , s]) => s > 0.80;
    for (let i = 0; i < N; i++) {
      let turned = 0, gone = 0;
      if (isTail(hull[i])) continue;
      for (let k = 1; k < N && turned < Math.PI / 3; k++) { const a = (i + k) % N; if (isTail(hull[a])) { turned = 0; break; } const d = way[a] - way[(a + N - 1) % N]; (turned += Math.atan2(Math.sin(d), Math.cos(d))), turned < Math.PI / 3 && (gone += far[a]); }
      if (turned >= Math.PI / 3) radius = Math.min(radius, (gone + 0.5 * (far[i] + 0)) / turned);
    }
    return { ratio: length / height, height, radius, isAside: Math.abs(one.roll) > 0.97, x: one.x - truth.view.x };
  };
};
let isBad = false;
/** What a row of pictures says: null where there is nothing to be seen. */
function judge(name, list, LIMITS) {
  const aside = list.filter((one) => one?.isAside), low = (limit) => { let run = 0, most = 0; for (const one of list) { run = one?.isAside && one.ratio < limit ? run + 1 : 0; most = Math.max(most, run); } return most / 60; };
  if (aside.length < 10) return (isBad = true), console.log(`BAD  ${name.padEnd(30)} not measured: seen from the side in ${aside.length} pictures only`);
  const sorted = (key) => aside.map((one) => one[key]).sort((a, b) => a - b), at = (all, part) => all[Math.floor(part * (all.length - 1))], ratio = sorted("ratio"), radius = sorted("radius"), share = ratio.filter((v) => v < LIMITS.least).length / ratio.length, long = low(LIMITS.least);
  // How far its height goes to and fro beside its mean over about a second. Of that second one may miss the half in which it turns past whoever looks.
  const swings = [];
  for (let i = 30; i < list.length - 30; i++) { const w = list.slice(i - 30, i + 31).filter((one) => one?.isAside); if (list[i]?.isAside && w.length > 30) swings.push((list[i].height - w.reduce((sum, one) => sum + one.height, 0) / w.length) ** 2); }
  const swing = Math.sqrt(swings.reduce((a, b) => a + b, 0) / (swings.length || 1)), wrong = [swings.length < 30 && "not measured", !Number.isFinite(at(ratio, 0.5) + swing) && "is nowhere", at(ratio, 0.5) < LIMITS.calm && "too short", (share > LIMITS.share || long > LIMITS.seconds) && "too short for too long", at(radius, 0.02) < LIMITS.radius && "corners", swing > LIMITS.swing && "swings too much"].filter(Boolean);
  isBad ||= wrong.length > 0;
  console.log(`${wrong.length ? "BAD " : "ok  "} ${name.padEnd(30)} long/high ${at(ratio, 0.5).toFixed(2)} least ${ratio[0].toFixed(2)}  below ${LIMITS.least}: ${(100 * share).toFixed(0).padStart(3)} %, ${long.toFixed(2)} s at once  radius ${at(radius, 0.5).toFixed(2)} least ${at(radius, 0.02).toFixed(2)}  swing ${swing.toFixed(3)}  ${wrong.join(", ")}`);
}
try {
  // The three sizes side by side: they have nothing to do with each other.
  const open = async (width) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 200)), (isBad = true)));
    await page.routeWebSocket(/.*/, () => {}), await page.goto(`${url ?? server.url}?still&seed=7&runs=9&width=${width}${form ? `&depth=${form}` : ""}`), await page.waitForFunction(() => window.gulp), await page.evaluate(acts), await page.evaluate(drawing, KINDS);
    return page;
  };
  const yours = Promise.all([1, 2, 2.86].map(async (width) => {
    // Each scene on a page of its own, or what is left of one would change the next. And three times: how far it swings also goes by where its tail is in its beat just then.
    const told = Object.keys(SCENES).map((name) => [`you ${width}, ${name}`]), jobs = Object.values(SCENES).map((scene, i) => async (page) => told[i].push(await page.evaluate((scene) => { const out = []; for (let n = 0; n < 3; n++) { const all = window.scene(scene); while (!all.next().done) out.push(window.outline(window.gulp.rules.truth.you)); out.push(null); } return out; }, scene)));
    await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = jobs.shift()); ) { const page = await open(width); await job(page), await page.close(); } }));
    return told;
  }));
  // The others, while you weave past them and they hunt you or are bumped: each on a page of its own.
  const theirs = Promise.all(Object.entries(form ? {} : OTHERS).map(async ([name, asked]) => {
    const page = await open(2), list = await page.evaluate((asked) => { const out = []; window.sees = (one) => out.push(window.outline(one)); for (const seed of [3, 8]) window.past(asked, seed), out.push(null); return out; }, asked);
    await page.close();
    return [name, list];
  }));
  for (const [name, list] of (await yours).flat()) judge(name, list, LIMITS);
  for (const [name, list] of await theirs) judge(name, list, THEIRS);
} finally { await browser.close(), server?.close(); }
process.exitCode = isBad ? 1 : 0;
