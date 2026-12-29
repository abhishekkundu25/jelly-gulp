// The way from each sea into the next one, played by a hand of code with several seeds: node scripts/crossing.mjs [seeds] [depths, from 0 on] [--lump]. Part of `npm run check`.
// With --lump a black lump is put into the new sea on purpose (juices whose colour is no number), and then it is an error when none is found.
// No place of the picture is ever nearly black on the way there nor for some seconds after: these seas are light. Whatever has lost its colour, its light or a number that it needs is black.
// It is the game as it runs, with all that is fetched and rehearsed while one plays, and not `?still`, where none of that happens: only its clock is ours, so it goes as fast as it can.
// In the new sea one swims past the place 0,0 at last: whatever has no place of its own lies there. What is found lies in .shots/crossing-<depth>-<seed>.jpg.
import { mkdirSync, writeFileSync } from "node:fs";
import { serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const [seeds = "3,5,7", depths = "0,1,6,9"] = process.argv.slice(2).filter((one) => !one.startsWith("--")), isTrial = process.argv.includes("--lump"), server = process.env.URL ? null : await serveSource(), url = process.env.URL ?? server.url, browser = await chromium.launch();
/** A square of the small picture is black when none of its three colours reaches this, of 255, and so many of them that hang together are too many: no eye is as large, a dark hunter close by has up to 25, and a stone of juice without a colour had 400. */
const DARK = 14, MANY = 120;
/** A sea that is dark by itself (`Sea.dark`, 8 and 11) has whole valleys below that. But it has a tint even there, never less than 3, and whatever has lost a number is quite black. */
const DEEP = 2.5;
/** Goes into the page before anything else: its pictures come one after the other without a pause, each a sixtieth of a second after the last. */
const clock = () => {
  const waiting = [], turns = new MessageChannel();
  let now = 0, id = 0;
  window.requestAnimationFrame = (call) => (waiting.push(call), ++id), window.cancelAnimationFrame = () => {};
  turns.port1.onmessage = () => { now += 1000 / 60; for (const call of waiting.splice(0)) call(now); window.after?.(); setTimeout(() => turns.port2.postMessage(0)); };
  turns.port2.postMessage(0);
};
async function cross(depth, seed) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 300))), await page.addInitScript(clock);
  await page.goto(`${url}?runs=9&seed=${seed}&depth=${depth}&width=${depth ? 1.8 : 3.1}`), await page.waitForFunction(() => window.gulp && !document.querySelector("#wake"), null, { timeout: 60000 });
  const told = await page.evaluate(async ([seed, DARK, MANY, DEEP, isTrial]) => {
    const { rules, hand } = window.gulp, { truth } = rules, { HANDS } = await import("/tests/hands.ts"), by = HANDS.good(seed), canvas = document.querySelector("canvas"), W = 120, H = 75, small = new OffscreenCanvas(W, H), pen = small.getContext("2d", { willReadFrequently: true }), from = truth.depth;
    let since = -1, looked = 0, n = 0, worst = 0, when = 0, shot = "", note = "";
    const near = (goal) => Math.max(-1, Math.min(1, goal / 3));
    hand.wish = (dt) => {
      const { you } = truth, seconds = since < 0 ? 0 : (n - since) / 60;
      // The first steps as it likes, then to 0,0.
      return seconds > 2.5 && !truth.inside ? { x: near(-you.x), y: near(3.2 - you.y) } : by(rules, dt);
    };
    rules.press();
    return new Promise((done) => {
      window.after = () => {
        n++;
        if (truth.depth > from && since < 0) { since = n; if (isTrial) truth.sea.look.juices.fill([NaN, NaN, NaN]); }
        const isOver = truth.phase === "over", isPast = since >= 0 && (n - since > 14 * 60 || (n - since > 5 * 60 && Math.abs(truth.you.x) < 1.5));
        if (isOver && since < 0 || isPast || n > 130 * 60) return (window.after = null), done({ worst, when, shot, note, looked, isThere: since >= 0 });
        if ((since < 0 && truth.phase !== "pulling") || n % 5) return;
        pen.drawImage(canvas, 0, 0, W, H), looked++;
        const { data } = pen.getImageData(0, 0, W, H), dark = new Uint8Array(W * H), least = truth.sea.dark || truth.next?.dark ? DEEP : DARK;
        for (let i = 0; i < W * H; i++) dark[i] = Number(Math.max(data[4 * i], data[4 * i + 1], data[4 * i + 2]) < least);
        for (let i = 0; i < W * H; i++) {
          if (dark[i] !== 1) continue;
          const open = [i]; let many = 0, sx = 0, sy = 0; dark[i] = 2;
          while (open.length) { const at = open.pop(), x = at % W, y = (at - x) / W; many++, (sx += x), (sy += y); for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (nx >= 0 && ny >= 0 && nx < W && ny < H && dark[ny * W + nx] === 1) (dark[ny * W + nx] = 2), open.push(ny * W + nx); }
          if (many <= worst) continue;
          worst = many, when = since < 0 ? 0 : (n - since) / 60;
          if (many > MANY) { const { view } = truth; shot = canvas.toDataURL("image/jpeg", 0.9), note = `in the sea at ${(view.x + (sx / many / W - 0.5) * view.wide).toFixed(1)}, ${(view.y + (0.5 - sy / many / H) * view.tall).toFixed(1)}`; }
        }
      };
    });
  }, [seed, DARK, MANY, DEEP, isTrial]);
  await page.close();
  if (told.shot) writeFileSync(`.shots/crossing-${depth}-${seed}.jpg`, Buffer.from(told.shot.split(",")[1], "base64"));
  return { depth, seed, errors, ...told };
}
mkdirSync(".shots", { recursive: true });
const jobs = depths.split(",").flatMap((depth) => seeds.split(",").map((seed) => [Number(depth), Number(seed)])), all = [];
await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = jobs.shift()); ) all.push(await cross(...job)); }));
await browser.close(), await server?.close();
let bad = false;
for (const { depth, seed, worst, when, note, errors, looked, isThere } of all.sort((a, b) => a.depth - b.depth || a.seed - b.seed)) {
  const isBad = isTrial ? isThere && worst <= MANY : worst > MANY || errors.length > 0;
  bad ||= isBad;
  console.log(`${isBad ? "BAD " : "ok  "}from sea ${depth + 1} to ${depth + 2}, seed ${String(seed).padEnd(3)} ${isThere ? `${looked} pictures, the largest black patch ${worst} squares of at most ${MANY}` : "lost before it got there"}${isTrial ? (isBad ? ", and the lump was NOT found" : ", the lump was found") : isBad ? `, ${when.toFixed(1)} s after, ${note}` : ""} ${errors.join(" ")}`);
}
for (const depth of new Set(all.map((one) => one.depth))) if (!all.some((one) => one.depth === depth && one.isThere)) (bad = true), console.log(`BAD  nobody came from sea ${depth + 1} into the next one`);
process.exit(bad ? 1 : 0);
