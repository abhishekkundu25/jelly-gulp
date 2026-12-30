// A stranger from start to end in the built page: what is on the screen, what is said, what happens. DEPTH=3 begins in the fourth level, OPEN=4 ends after it, WHOLE=1 goes on to the very end.
import { mkdirSync, writeFileSync } from "node:fs";
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const [seed = "21", every = "3", shape = "1280x800"] = process.argv.slice(2), [width, height] = shape.split("x").map(Number), out = `.shots/stranger-${process.env.DEPTH ?? ""}${process.env.DEPTH ? "-" : ""}${seed}-${width}`;
mkdirSync(out, { recursive: true });
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const server = await serve(), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.log("ERROR", String(e).slice(0, 300)));
await page.goto(`${server.url}?still&new&seed=${seed}&runs=0${process.env.DEPTH ? `&depth=${process.env.DEPTH}` : ""}${process.env.OPEN ? `&open=${process.env.OPEN}` : ""}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code }), await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" });
// With an odd seed it does not know that the great fish has a tail to be bitten, and swims at the middle of it: hands that all knew that hid for long how hard it was to find out.
const knowsTail = Number(seed) % 2 === 0;
await page.evaluate(([seed, knowsTail]) => {
  const { rules, step, draw } = window.gulp, { truth } = rules, { player, learner } = window.hands;
  let run = 0, by = player(learner(0), seed, false, knowsTail), time = 0, texts = "", fits = new Map();
  window.go = (seconds) => {
    const log = [], say = (what) => log.push(`${time.toFixed(1)} [run ${run + 1}, level ${truth.depth + 1}.${truth.place + 1}, ${truth.you.width.toFixed(2)}] ${what}`);
    for (const end = time + seconds; time < end; time += 1 / 60) {
      const was = truth.phase, events = step(1 / 60, by(rules, 1 / 60)), kindOf = (id) => truth.creatures.find((o) => o.id === id)?.kind;
      if (time > end - 1.2) draw(1 / 60, events);
      if (was === "over" && truth.phase !== "over") run++, (by = player(learner(run), seed + run, false, knowsTail)), say("begins again");
      for (const e of events) if (!["gulp", "sip", "press", "takes", "start"].includes(e.kind) && !(e.kind === "dash" && e.state !== "begins")) say(`${e.kind} ${e.state ?? ""} ${e.of ?? kindOf(e.by ?? e.id ?? e.on) ?? ""}${e.kind === "over" ? ` size ${e.size.toFixed(3)}` : ""}`);
      const now = [...document.querySelectorAll("#page > div")].filter((d) => getComputedStyle(d).opacity > 0.5 && !["size", "pearls"].includes(d.className.split(" ")[0])).map((d) => d.className.split(" ")[0] + ": " + d.textContent.trim()).join(" | ");
      if (now !== texts) (texts = now), say(`WORDS ${now || "(none)"}`);
      for (const one of truth.creatures) { const key = one.kind + " " + one.fit; if (!fits.has(key + truth.depth) && Math.abs(one.x - truth.view.x) < truth.view.wide / 2 && Math.abs(one.y - truth.view.y) < truth.view.tall / 2) fits.set(key + truth.depth, 1), say(`first sight of ${one.kind} as ${one.fit}, ${(one.width / truth.you.width).toFixed(2)} times you`); }
    }
    return { log, time, depth: truth.depth, phase: truth.phase, label: `${time.toFixed(0)} s, run ${run + 1}, level ${truth.depth + 1}.${truth.place + 1}, ${(truth.size * 100).toFixed(1)} cm` };
  };
}, [Number(seed), knowsTail]);
const log = [], shots = [[`title`, (await page.screenshot({ type: "jpeg", quality: 82 })).toString("base64")]];
for (let i = 0; i < (process.env.WHOLE ? 640 : 420); i++) { const told = await page.evaluate((s) => window.go(s), Number(every)); log.push(...told.log), shots.push([told.label, (await page.screenshot({ type: "jpeg", quality: 82 })).toString("base64")]); if ((!process.env.WHOLE && told.depth >= Number(process.env.DEPTH ?? 0) + 2) || told.phase === "rests") break; }
writeFileSync(`${out}/log.txt`, log.join("\n"));
const each = 16, columns = width > height ? 4 : 8;
for (let n = 0; n * each < shots.length; n++) {
  const some = shots.slice(n * each, n * each + each), sheet = await browser.newPage({ viewport: { width: 2000, height: 100 } });
  await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${columns},1fr)}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;right:6px;bottom:4px;font:13px system-ui;color:#fff;text-shadow:0 0 4px #000}</style>${some.map(([l, d]) => `<figure><img src="data:image/jpeg;base64,${d}"><figcaption>${l}</figcaption></figure>`).join("")}`);
  await sheet.waitForFunction(() => [...document.images].every((i) => i.complete)), await sheet.screenshot({ path: `${out}/${String(n).padStart(2, "0")}.jpg`, type: "jpeg", quality: 85, fullPage: true }), await sheet.close();
}
await browser.close(), server.close(), console.log(shots.length, "pictures,", log.length, "lines,", knowsTail ? "knows the tail," : "does not know the tail,", out);
