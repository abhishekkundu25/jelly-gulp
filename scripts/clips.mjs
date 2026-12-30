// Short films of all that moves, for somebody who judges the motion: node scripts/clips.mjs [names or numbers, as in 3,7,16] [--out folder]. Needs ffmpeg.
// Each scene (clips-acts.ts) is played twice with the same seed: once to find when its event is, and then to film it. The game is stepped, 1/60 s a picture, with a clock and dice of its own:
// the same command gives the same pictures, and a busy machine puts nothing into them. For each clip:
//   <name>.mp4               60 pictures a second, without sound
//   <name>-overview-1.jpg    every fifth picture
//   <name>-detail-1.jpg      twenty in a row, all with the same cut
//   <name>.csv, -curves.png  where you and the camera are, how fast, your outline on the page, and how much each picture differs from the one before
// and an index.md.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { basename } from "node:path";
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), given = args.indexOf("--out"), hash = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim(), out = given >= 0 ? args[given + 1] : `${homedir()}/repos/.snake-work/clips/${hash}`, wanted = args.filter((one, i) => !one.startsWith("--") && i !== given + 1 || (given < 0 && !one.startsWith("--")))[0]?.split(",");
mkdirSync(out, { recursive: true });
const { output: [{ code }] } = await (await rolldown({ input: "scripts/clips-acts.ts", platform: "browser", logLevel: "silent", external: [] })).generate({ format: "iife", name: "acts", codeSplitting: false });
// The pictures come back over a small server of their own: that is quicker than through the browser's own line.
const taken = createServer((request, response) => { const parts = []; request.on("data", (part) => parts.push(part)).on("end", () => { if (request.method === "POST") writeFileSync(`${out}/${decodeURIComponent(request.url.slice(1))}`, Buffer.concat(parts)); response.writeHead(200, { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }).end(); }); });
await new Promise((done) => taken.listen(0, "127.0.0.1", done));
const back = `http://127.0.0.1:${taken.address().port}/`, server = await serve(), browser = await chromium.launch(), failed = [];

/** A page with the game in it, before its first step. */
async function open(act) {
  const [width, height] = act.page ?? [960, 600], page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  page.on("pageerror", (error) => console.log("ERROR", act.name, String(error).slice(0, 300)));
  await page.addInitScript((find) => {
    if (find) localStorage.setItem("jelly-gulp.finds", JSON.stringify({ found: ["golden-shrimp", "clams-pearl", "bottle-ship", "twin", "leaf", "marble", "bubble-fish", "penguin"].filter((one) => one !== find), deep: 11 }));
    let time = 0, seed = 7;
    performance.now = () => (time += 0.01), (Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646);
    localStorage.setItem("jelly-gulp", JSON.stringify({ runs: 9, scale: 2, knows: ["sock", "dash", "sea", "tip"] }));
  }, act.find);
  await page.goto(`${server.url}?still&runs=9&seed=${act.seed}${act.depth ? `&depth=${act.depth}` : ""}&width=${act.width ?? 1}`), await page.waitForFunction(() => window.gulp?.finds, null, { timeout: 60000 }), await page.addScriptTag({ content: code });
  await page.evaluate(async ([name, width, height]) => {
    const { rules, prepare, finds } = window.gulp, act = window.acts.ACTS.find((one) => one.name === name);
    window.acts.plays(width, height), await finds.near(rules.truth.depth);
    if (act.find) finds.kept.visit = { of: window.acts.visitOf(rules.truth.sea.seed, rules.truth.depth), ids: [act.find] };
    // All that is made ready in pieces is ready before it begins.
    for (let i = 0, rests = 0; i < 6000 && rests < 40; i++) prepare() < 1 ? (rests = 0) : rests++, await new Promise((done) => setTimeout(done, 2));
    rules.press(), act.calm && rules.find({ calm: 999 });
    const hand = act.hand(), is = act.is();
    let events = [], time = 0;
    window.film = {
      act, get time() { return time; }, get events() { return events; },
      /** One step, and whether that was the event. */
      step() { const stage = { rules, truth: rules.truth, time, events, finds }; const wish = hand(stage); events = window.gulp.step(1 / 60, wish), (time += 1 / 60); return is({ ...stage, time, events }); },
      draw(dt = 1 / 60) { window.gulp.draw(dt, events); },
    };
  }, [act.name, width, height]);
  return page;
}
/** Goes into the page: films from one step to another, and measures. */
const filming = async ([first, last, when, back, width, height, lead]) => {
  const { film, gulp } = window, { act } = film, { rules, bodies } = gulp, { truth } = rules, canvas = document.querySelector("canvas"), sent = [], isAt = [], full = [], rowsOf = [], wide = canvas.width, high = canvas.height, start = {};
  const post = async (name, body) => void (await fetch(back + encodeURIComponent(name), { method: "POST", body })), flat = (w, h) => { const one = new OffscreenCanvas(w, h), pen = one.getContext("2d", { willReadFrequently: false }); pen.imageSmoothingQuality = "high"; return { one, pen }; };
  const small = flat(width, height), gauge = flat(width, height), jpeg = (one, quality) => one.convertToBlob({ type: "image/jpeg", quality });
  const pixels = (pen) => pen.getImageData(0, 0, width, height).data;
  /** The others there are, and you by yourself: what differs is your outline. */
  const without = () => {
    const { you } = truth, solved = bodies.solved.get(you.id), { x } = you;
    bodies.solved.delete(you.id), (you.x = x + 1e6), gulp.draw(0), gauge.pen.drawImage(canvas, 0, 0, width, height), bodies.solved.set(you.id, solved), (you.x = x);
    return pixels(gauge.pen);
  };
  const outline = (all, empty) => {
    const { you, view } = truth, cos = Math.cos(you.pitch), sin = Math.sin(you.pitch) * (you.roll < 0 ? -1 : 1), midX = width / 2 + ((you.x - view.x) * height) / view.tall, midY = height / 2 - ((you.y - view.y) * height) / view.tall, reach = Math.max(60, (7 * you.width * height) / view.tall), columns = new Uint16Array(width), lines = new Uint16Array(height), along = new Uint16Array(4000), across = new Uint16Array(4000);
    // Only what hangs together with you: without you the light on others changes a little too. In fields of 4 x 4 points.
    const F = 4, across_ = Math.ceil(width / F), down = Math.ceil(height / F), is = (x, y) => { const i = 4 * (y * width + x); return Math.abs(all[i] - empty[i]) + Math.abs(all[i + 1] - empty[i + 1]) + Math.abs(all[i + 2] - empty[i + 2]) > 60; }, count = new Uint8Array(across_ * down), mine = new Uint8Array(across_ * down), open = [];
    for (let y = Math.max(0, Math.floor(midY - reach)); y < Math.min(height, midY + reach); y++) for (let x = Math.max(0, Math.floor(midX - reach)); x < Math.min(width, midX + reach); x++) if (is(x, y)) count[Math.floor(y / F) * across_ + Math.floor(x / F)]++;
    const from_ = Math.max(8, (0.35 * you.width * height) / view.tall);
    for (let c = 0; c < count.length; c++) if (count[c] > 2 && Math.hypot((c % across_) * F - midX, Math.floor(c / across_) * F - midY) < from_) (mine[c] = 1), open.push(c);
    while (open.length) { const c = open.pop(), x = c % across_, y = Math.floor(c / across_); for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const nx = x + dx, ny = y + dy, n = ny * across_ + nx; if (nx >= 0 && ny >= 0 && nx < across_ && ny < down && !mine[n] && count[n] > 2) (mine[n] = 1), open.push(n); } }
    let area = 0, sumX = 0, sumY = 0;
    for (let c = 0; c < mine.length; c++) if (mine[c]) for (let y = Math.floor(c / across_) * F, k = 0; k < F && y < height; k++, y++) for (let x = (c % across_) * F, l = 0; l < F && x < width; l++, x++) {
      if (!is(x, y)) continue;
      area++, (sumX += x), (sumY += y), columns[x]++, lines[y]++;
      const u = (x - midX) * cos - (y - midY) * sin, v = (x - midX) * sin + (y - midY) * cos;
      along[Math.round(u + 2000)]++, across[Math.round(v + 2000)]++;
    }
    // Single points are not you.
    const ends = (list) => { let from = 0, to = list.length - 1; while (from < to && list[from] < 3) from++; while (to > from && list[to] < 3) to--; return [from, to + 1]; }, [left, right] = ends(columns), [top, bottom] = ends(lines), a = ends(along), b = ends(across);
    return area < 30 ? null : { left, right, top, bottom, area, x: sumX / area, y: sumY / area, long: a[1] - a[0], high: b[1] - b[0] };
  };
  let was = null, level = truth.depth + 1;
  for (let i = 0; i < last; i++) {
    if (film.step()) isAt.push(i);
    // It is drawn from a little before, because in the picture much glides on from what was there.
    if (i < first - lead) { if (i % 600 === 599) await new Promise((done) => setTimeout(done, 0)); continue; }
    film.draw(i === first - lead ? 0 : 1 / 60);
    if (i < first - 1) continue;
    // All before anything is waited for, or what is drawn is gone.
    const n = i - first, sharp = flat(wide, high);
    sharp.pen.drawImage(canvas, 0, 0), small.pen.drawImage(sharp.one, 0, 0, width, height);
    const now = pixels(small.pen);
    if (n < 0) { was = now; continue; }
    const kept = flat(width, height); kept.pen.drawImage(small.one, 0, 0), sent.push(jpeg(kept.one, 0.96).then((blob) => post(`.${act.name}-${String(n).padStart(4, "0")}.jpg`, blob))), sent.push(jpeg(sharp.one, 0.93).then((blob) => void (full[n] = blob)));
    const { you, view } = truth, shape = you.sockOf || truth.inside || you.heldBy ? null : outline(now, without()), it = act.it?.(truth), unit = (start.unit ??= truth.unit), k = truth.unit / unit, scale = height / view.tall;
    let sum = 0, many = 0;
    for (let p = 0; p < now.length; p += 4) { const d = Math.abs(now[p] - was[p]) + Math.abs(now[p + 1] - was[p + 1]) + Math.abs(now[p + 2] - was[p + 2]); (sum += d), d > 45 && many++; }
    was = now;
    if (i === when) level = truth.depth + 1;
    const told = film.events.filter(({ kind }) => !["sip", "hint", "press", "seen", "light", "takes"].includes(kind)).map(({ kind, state }) => (state ? `${kind} ${state}` : kind));
    rowsOf.push({ n, at: (i - when) / 60, x: you.x * k, y: you.y * k, camX: view.x * k, camY: view.y * k, camHigh: view.tall * k, pageX: width / 2 + (you.x - view.x) * scale, pageY: height / 2 - (you.y - view.y) * scale, pitch: (you.pitch * 180) / Math.PI, side: you.roll, width: you.width * k, mouth: you.mouth, size_: Math.max(you.width, it?.width ?? 0) * scale, pace: truth.pace, shape, itKind: it?.kind ?? "", itX: it && it.x * k, itY: it && it.y * k, itPitch: it && (it.pitch * 180) / Math.PI, itSide: it?.roll, itWidth: it && it.width * k, itPage: it && [width / 2 + (it.x - view.x) * scale, height / 2 - (it.y - view.y) * scale, (it.half ?? 1.2) * it.width * scale], differs: sum / (3 * width * height), changes: (100 * many) / (width * height), told });
    if (sent.length > 16) await Promise.all(sent.splice(0));
  }
  await Promise.all(sent.splice(0));
  // When you touch somebody your outline runs into theirs. Where it is suddenly half as large again it is not yours, and is left out rather than told wrongly.
  { let good = 0, left = 0; for (const one of rowsOf) { if (!one.shape) { good = 0; continue; } const ratio = good ? one.shape.area / good : 1; if ((ratio > 1.4 || ratio < 0.7) && left < 20) left++, (one.shape = null); else (good = one.shape.area), (left = 0); } }
  // ---- What comes out of places: speeds and what changes them, by differences from picture to picture, so that nothing is smoothed away
  const N = rowsOf.length, rate = (list) => list.map((v, i) => (i && v !== undefined && list[i - 1] !== undefined ? 60 * (v - list[i - 1]) : undefined)), of = (key) => rowsOf.map((one) => one[key]), size = (a, b) => a.map((v, i) => (v === undefined || b[i] === undefined ? undefined : Math.hypot(v, b[i])));
  const moves = (x, y) => { const vx = rate(of(x)), vy = rate(of(y)); return [size(vx, vy), size(rate(vx), rate(vy))]; }, [speed, push] = moves("x", "y"), [camSpeed, camPush] = moves("camX", "camY"), [itSpeed, itPush] = moves("itX", "itY"), turns = rate(of("pitch")), flips = rate(of("side")), shape = (key) => rowsOf.map((one) => one.shape?.[key]), drawnX = shape("x"), drawnY = shape("y"), drawn = size(rate(drawnX), rate(drawnY));
  /** One picture that is not between its neighbours: how many times as far off as those are among themselves. */
  const middle = (list) => { const all = list.filter((v) => v !== undefined).toSorted((a, b) => a - b); return all[all.length >> 1] ?? 0; };
  const odd = rowsOf.map(() => []), look = (list, name, least, times) => list.forEach((v, i) => { if (v === undefined || i < 2) return; const near = [-4, -3, -2, 2, 3, 4].map((d) => list[i + d]), usual = middle(near), spread = middle(near.map((one) => one && Math.abs(one - usual))); if (Math.abs(v - usual) > Math.max(least, times * spread, 0.6 * Math.abs(usual))) odd[i].push(name); });
  /** Many in a row are no jump: only the first is told. */
  const first_ = () => { for (let i = N - 1; i > 0; i--) odd[i] = odd[i].filter((name) => !odd[i - 1].includes(name) && !(odd[i - 2] ?? []).includes(name)); };
  look(of("differs"), "picture", 1.2, 5), look(speed, "you", 2, 6), look(camSpeed, "camera", 1.2, 6), look(drawn, "drawn", 200, 6), look(rate(shape("long")), "length", 400, 6), look(rate(shape("high")), "height", 400, 6), look(rate(of("camHigh")), "zoom", 2, 6), look(turns, "head", 200, 6);
  rowsOf.forEach((one, i) => { if (one.differs < 0.02) odd[i].push("repeated"); }), first_();
  const f = (v, d = 3) => (v === undefined || v === null || Number.isNaN(v) ? "" : v.toFixed(d)), csv = [["picture", "second", "from_event", "you_x", "you_y", "you_speed", "you_acceleration", "camera_x", "camera_y", "camera_speed", "camera_acceleration", "camera_height", "page_x_px", "page_y_px", "drawn_x_px", "drawn_y_px", "drawn_speed_px", "head_pitch_deg", "head_turns_deg_s", "side", "side_turns_s", "you_width", "mouth", "outline_left_px", "outline_top_px", "outline_width_px", "outline_height_px", "outline_area_px", "along_px", "across_px", "other", "other_x", "other_y", "other_speed", "other_acceleration", "other_pitch_deg", "other_side", "other_width", "time_runs", "picture_differs", "picture_changes_percent", "odd", "events"].join(",")];
  rowsOf.forEach((one, i) => { const { shape: s } = one; csv.push([one.n, f(one.n / 60), f(one.at), f(one.x), f(one.y), f(speed[i]), f(push[i], 1), f(one.camX), f(one.camY), f(camSpeed[i]), f(camPush[i], 1), f(one.camHigh), f(one.pageX, 1), f(one.pageY, 1), f(s?.x, 1), f(s?.y, 1), f(drawn[i], 0), f(one.pitch, 1), f(turns[i], 0), f(one.side), f(flips[i], 1), f(one.width), f(one.mouth, 2), s?.left ?? "", s?.top ?? "", s ? s.right - s.left : "", s ? s.bottom - s.top : "", s?.area ?? "", s?.long ?? "", s?.high ?? "", one.itKind, f(one.itX), f(one.itY), f(itSpeed[i]), f(itPush[i], 1), f(one.itPitch, 1), f(one.itSide), f(one.itWidth), f(one.pace), f(one.differs), f(one.changes, 1), odd[i].join(" "), one.told.join("; ")].join(",")); });
  await post(`${act.name}.csv`, csv.join("\n") + "\n");
  // ---- Sheets
  const sheet = async (list, columns, lines, w, h, name, cut) => {
    const { one, pen } = flat(columns * (w + 4), Math.min(lines, Math.ceil(list.length / columns)) * (h + 26));
    (pen.fillStyle = "#101010"), pen.fillRect(0, 0, one.width, one.height), (pen.font = "600 15px system-ui");
    for (const [place, n] of list.entries()) {
      const x = (place % columns) * (w + 4) + 2, y = Math.floor(place / columns) * (h + 26) + 2, image = await createImageBitmap(full[n]), [cx, cy, cw, ch] = cut ?? [0, 0, wide, high], off = rowsOf[n].at;
      pen.drawImage(image, cx, cy, cw, ch, x, y, w, h), image.close(), (pen.fillStyle = Math.abs(off) < 1e-6 ? "#ffd84d" : "#fff"), pen.fillText(w < 200 ? `${n}  ${(n / 60).toFixed(2)} s` : `${n}    ${(n / 60).toFixed(3)} s    ${off < 0 ? "−" : "+"}${Math.abs(off).toFixed(2)}${odd[n].length ? "   odd: " + odd[n].join(", ") : ""}`, x + 3, y + h + 17);
    }
    await post(name, await jpeg(one, 0.92));
  };
  const some = Array.from({ length: Math.ceil(N / 5) }, (_, i) => 5 * i), isTall = height > width, files = [];
  for (let i = 0; i * 24 < some.length; i++) { const list = some.slice(24 * i, 24 * i + 24); isTall ? await sheet(list, 8, 3, 160, Math.round((160 * height) / width), `${act.name}-overview-${i + 1}.jpg`) : await sheet(list, 4, 6, 320, 200, `${act.name}-overview-${i + 1}.jpg`); }
  /** Around you in all of the twenty, and always the same. */
  const cutOf = (from) => {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    const has = (a, b, c, d) => { (left = Math.min(left, a)), (right = Math.max(right, b)), (top = Math.min(top, c)), (bottom = Math.max(bottom, d)); };
    for (const { shape: s, itPage, pageX, pageY, size_ } of rowsOf.slice(from, from + 20)) { s ? has(s.left, s.right, s.top, s.bottom) : has(pageX - 1.5 * size_, pageX + 1.5 * size_, pageY - 0.9 * size_, pageY + 0.9 * size_); if (act.isBoth && itPage && Math.hypot(itPage[0] - pageX, itPage[1] - pageY) < 0.6 * width) has(itPage[0] - itPage[2], itPage[0] + itPage[2], itPage[1] - 0.6 * itPage[2], itPage[1] + 0.6 * itPage[2]); }
    const room = 1 + 2 * (act.room ?? 0.18), h = Math.min(height, (width * 200) / 320, Math.max((bottom - top) * room, ((right - left) * room * 200) / 320, 60)), w = (h * 320) / 200, x = Math.max(0, Math.min(width - w, (left + right - w) / 2)), y = Math.max(0, Math.min(height - h, (top + bottom - h) / 2)), k = wide / width;
    return [x * k, y * k, w * k, h * k];
  };
  const places = (act.rows ?? []).map(([at, what]) => [Math.max(0, Math.min(N - 20, when - first + Math.round(60 * at))), what]);
  // What looks odd in the numbers, and is not on one of them: the first two of those.
  odd.forEach((list, n) => { if (list.length && places.length < (act.rows?.length ?? 0) + 2 && !places.some(([from]) => n >= from && n < from + 20)) places.push([Math.max(0, Math.min(N - 20, n - 9)), `odd in the numbers at ${n}: ${list.join(", ")}`]); });
  for (const [i, [from, what]] of places.entries()) await sheet(Array.from({ length: 20 }, (_, k) => from + k), 5, 4, 320, 200, `${act.name}-detail-${i + 1}.jpg`, cutOf(from)), files.push(`${from} to ${from + 19}: ${what}`);
  // ---- Curves
  const INK = "#191919", SOFT = "#666666", YOU = "#257de0", CAM = "#f47230", OTHER = "#00b894", itOf = (key) => (act.it ? [[of(key), OTHER, rowsOf.find((one) => one.itKind)?.itKind ?? "the other"]] : []), panels = [
    ["Place, left and right", "units", [[of("x"), YOU, "you"], [of("camX"), CAM, "camera"]]], ["Place, up and down", "units", [[of("y"), YOU, "you"], [of("camY"), CAM, "camera"]]],
    ["Speed", "units / s", [...(act.it ? [[itSpeed, OTHER, itOf("itX")[0][2]]] : []), [speed, YOU, "you"], [camSpeed, CAM, "camera"]]], ["Acceleration", "units / s²", [[push, YOU, "you"], [camPush, CAM, "camera"]]],
    ["Drawn middle of you on the page, speed", "px / s", [[drawn, YOU]]], ["Head up or down", "degrees", [[of("pitch"), YOU]]], ["Side: 1 looks right, −1 left", "", [[of("side"), YOU]]],
    ["Outline along the way it looks", "px", [[shape("long"), YOU]]], ["Outline across it", "px", [[shape("high"), YOU]]], ["Height of what the camera sees", "units", [[of("camHigh"), CAM]]],
    ["How fast time runs in the rules (slowed on purpose after a bite)", "", [[of("pace"), SOFT]]], ["How much a picture differs from the one before", "of 255", [[of("differs"), INK]]],
  ], W = 1500, LEFT = 74, RIGHT = 90, H = 104, GAP = 30, TOP = 78, { one: chart, pen } = flat(W, TOP + panels.length * (H + GAP) + 30), X = (n) => LEFT + ((W - LEFT - RIGHT) * n) / Math.max(1, N - 1);
  (pen.fillStyle = "#ffffff"), pen.fillRect(0, 0, chart.width, chart.height), (pen.fillStyle = INK), (pen.font = "600 20px system-ui"), pen.fillText(act.name, LEFT, 26);
  // Events as thin lines through all of it, their names in two rows so that they do not lie on each other.
  const ends = [-1, -1, -1];
  for (const { n, told } of rowsOf) if (told.length) { const text = told.join(", "); pen.font = "12px system-ui"; const row = ends.findIndex((end) => X(n) > end + 8); (pen.fillStyle = "#d4d4d4"), pen.fillRect(X(n) - 0.5, TOP - 6, 1, chart.height - TOP - 20); if (row >= 0) (pen.fillStyle = SOFT), pen.fillText(text, X(n), 42 + 13 * row), (ends[row] = X(n) + pen.measureText(text).width); }
  for (const [p, [title, of_, lines]] of panels.entries()) {
    const y0 = TOP + p * (H + GAP) + 18, all = lines.flatMap(([list]) => list.filter((v) => v !== undefined)), low = Math.min(...all), top = Math.max(...all), pad = Math.max(1e-3, 0.06 * (top - low)), Y = (v) => y0 + H - ((v - low + pad) / (top - low + 2 * pad)) * H;
    (pen.fillStyle = INK), (pen.font = "600 13px system-ui"), pen.fillText(title, LEFT, y0 - 5);
    const titleWide = pen.measureText(title).width; (pen.font = "12px system-ui"), (pen.fillStyle = SOFT), pen.fillText(of_, LEFT + titleWide + 8, y0 - 5);
    let lx = W - RIGHT; if (lines.length > 1) for (const [, colour, name] of lines.toReversed()) { const w = pen.measureText(name).width; (lx -= w), (pen.fillStyle = SOFT), pen.fillText(name, lx, y0 - 5), (lx -= 18), (pen.fillStyle = colour), pen.fillRect(lx, y0 - 10, 13, 3), (lx -= 14); }
    for (const v of [low, (low + top) / 2, top]) { (pen.fillStyle = "#ececec"), pen.fillRect(LEFT, Y(v), W - LEFT - RIGHT, 1), (pen.fillStyle = SOFT), (pen.textAlign = "right"), pen.fillText(Math.abs(top - low) > 20 ? v.toFixed(0) : v.toFixed(2), LEFT - 8, Y(v) + 4), (pen.textAlign = "left"); }
    for (const [list, colour] of lines) { (pen.strokeStyle = colour), (pen.lineWidth = 1.6), (pen.lineJoin = "round"), pen.beginPath(); let isOn = false; list.forEach((v, n) => { if (v === undefined) return void (isOn = false); isOn ? pen.lineTo(X(n), Y(v)) : pen.moveTo(X(n), Y(v)), (isOn = true); }); pen.stroke(); }
    if (p === panels.length - 1) odd.forEach((list, n) => { if (!list.length) return; pen.beginPath(), pen.arc(X(n), Y(of("differs")[n]), 5, 0, 7), (pen.strokeStyle = "#ec4647"), (pen.lineWidth = 2), pen.stroke(); });
  }
  (pen.fillStyle = SOFT), (pen.font = "12px system-ui"), (pen.textAlign = "center");
  for (let n = 0; n < N; n += 30) pen.fillText(`${(n / 60).toFixed(1)} s · ${n}`, X(n), chart.height - 12);
  await post(`${act.name}-curves.png`, await chart.convertToBlob({ type: "image/png" }));
  return { isAt, level, pictures: N, files, odd: odd.flatMap((list, n) => (list.length ? [`${n} (${list.join(", ")})`] : [])) };
};
async function film(act) {
  for (const file of readdirSync(out)) if (file.startsWith(act.name) || file.startsWith(`.${act.name}`)) rmSync(`${out}/${file}`);
  const scout = await open(act), told_ = await scout.evaluate(async () => { for (let i = 0; i < 60 * 260; i++) { if (window.film.step()) return i; if (i % 600 === 599) await new Promise((done) => setTimeout(done, 0)); } return -1; });
  await scout.close();
  if (told_ < 0) return failed.push(act.name), console.log(`${act.name}: its event does not come`);
  const when = told_ - Math.round(60 * (act.late ?? 0)), [before, after] = act.clip, first = Math.max(1, when - Math.round(60 * before)), last = when + Math.round(60 * after), page = await open(act), [width, height] = act.page ?? [960, 600];
  const told = await page.evaluate(filming, [first, last, when, back, width, height, 90]);
  await page.close();
  if (told.isAt[0] !== told_ && !(told.isAt.length === 0 && last <= told_)) failed.push(act.name), console.log(`${act.name}: NOT the same twice: ${told_} and ${told.isAt}`);
  const mp4 = `${out}/${act.name}.mp4`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", `${out}/.${act.name}-%04d.jpg`, "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-an", "-movflags", "+faststart", mp4]);
  for (const file of readdirSync(out)) if (file.startsWith(`.${act.name}-`)) rmSync(`${out}/${file}`);
  writeFileSync(`${out}/.${act.name}.json`, JSON.stringify({ name: act.name, says: act.says, seconds: told.pictures / 60, at: (when - first) / 60, bytes: statSync(mp4).size, level: told.level, page: `${width} x ${height}`, details: told.files, odd: told.odd }));
  console.log(`${act.name}: ${(told.pictures / 60).toFixed(1)} s, event at ${((when - first) / 60).toFixed(2)} (${(when / 60).toFixed(1)} s into the scene), ${(statSync(mp4).size / 1e6).toFixed(1)} MB; odd: ${told.odd.slice(0, 8).join(" ") || "nothing"}`);
}
const lister = await browser.newPage(); await lister.addScriptTag({ content: code });
const all = (await lister.evaluate(() => window.acts.ACTS.map(({ name, says, depth, width, seed, page, clip, late, find }) => ({ name, says, depth, width, seed, page, clip, late, find })))).filter(({ name }) => !wanted || wanted.some((one) => name === one || Number(name.slice(0, 2)) === Number(one)));
await lister.close();
// Three at a time.
await Promise.all([0, 1, 2].map(async () => { while (all.length) { const act = all.shift(); await film(act).catch((error) => (failed.push(act.name), console.log(`${act.name}: ${String(error).slice(0, 400)}`))); } }));
const have = readdirSync(out).filter((file) => /^\.\d.*\.json$/.test(file)).sort().map((file) => JSON.parse(readFileSync(`${out}/${file}`, "utf8"))), files = readdirSync(out);
writeFileSync(`${out}/index.md`, `# Clips of Jelly Gulp, ${basename(out)}

The game is stepped, one picture for each 1/60 s, and not filmed in real time: a jump or a repeated picture in here is in the game. No sound, and none of the words and numbers of the page. The same command gives the same pictures: \`node scripts/clips.mjs [numbers]\` in the game.

**Files of each clip:** \`.mp4\`; \`-overview-N.jpg\` every fifth picture, 24 a sheet; \`-detail-N.jpg\` twenty pictures in a row with one and the same cut; \`.csv\` and \`-curves.png\` for every picture. Under each picture: its number in the clip, its second, and seconds before (−) or after (+) the event (yellow).

**The numbers.** Places and speeds are in units of the game as large as they are at the beginning of the clip, also where the game itself makes its numbers small again; the page is ${"`camera_height`"} units high. Speeds and accelerations are plain differences from picture to picture, nothing is smoothed. ${"`you_*`"} is where the rules have you, ${"`drawn_*`"} and ${"`outline_*`"} are measured in the picture itself (drawn once with you and once without, fins included), ${"`along`, `across`"}: along the way you look and across it. ${"`side`"} goes from 1 (looks right) to −1 (left). ${"`time_runs`"} below 1: the rules slow down for a moment on purpose, after a bite. ${"`picture_differs`"}: mean difference from the picture before, of 255; 0 would be a repeated one. ${"`odd`"}: a value far off from its neighbours before and after; that is a place to look, not yet a fault. The outline is blank while you are stretched over somebody or inside somebody, and where you touch somebody: there it cannot be told from theirs.

| Clip | What happens | Event at | Length | Level | Size | Sheets | Twenty in a row | Odd in the numbers |
|---|---|---|---|---|---|---|---|---|
${have.map((one) => { const mine = (part, name) => files.filter((file) => file.startsWith(`${one.name}-${part}-`)).map((file, i) => `[${i + 1}](${file})`).join(" "); return `| [${one.name}](${one.name}.mp4) | ${one.says} | ${one.at.toFixed(2)} s | ${one.seconds.toFixed(1)} s, ${one.page} | ${one.level} | ${(one.bytes / 1e6).toFixed(1)} MB | ${mine("overview")}, [curves](${one.name}-curves.png), [csv](${one.name}.csv) | ${one.details.map((what, i) => `[${i + 1}](${one.name}-detail-${i + 1}.jpg) ${what}`).join("; ")} | ${one.odd.slice(0, 12).join(" ") || "nothing"}${one.odd.length > 12 ? ` and ${one.odd.length - 12} more` : ""} |`; }).join("\n")}
`);
await browser.close(), server.close(), taken.close();
if (failed.length) console.log(`\nMend: ${failed.join(", ")}`), (process.exitCode = 1);
