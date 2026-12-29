// The same hunter beside you as a hunter and as food, and those of the first sea in the second one: node scripts/later.mjs [url] [--seed 7]. In .shots/later.jpg.
import { mkdirSync } from "node:fs";
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), url = args.find((one) => one.startsWith("http")), first = args.includes("--seed") ? Number(args[args.indexOf("--seed") + 1]) : 7, server = url ? null : await serve(), browser = await chromium.launch();
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
/** What is to be seen: its kind, whether it hunts just then, how wide you begin, and in which place and sea. */
const SCENES = [["puffer, a hunter", "puffer", true, 1.1, 0, 0], ["the same puffer, food", "puffer", false, 1.62, 1, 0], ["shark, a hunter", "shark", true, 1.8, 1, 0], ["the same shark, food", "shark", false, 2.42, 2, 0], ["the shark in the next sea", "shark", false, 1, 0, 1], ["corsair, a hunter", "corsair", true, 2.5, 2, 0], ["the same corsair in the next sea, food", "corsair", false, 1.4, 0, 1], ["the giant of the first sea in the next one, food", "whale", false, 2, 0, 1]];
mkdirSync(".shots", { recursive: true });
try {
  const shots = await Promise.all(SCENES.map(async ([name, kind, hunts, width, place, depth]) => {
    for (let seed = first; seed < first + 8; seed++) {
      const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
      await page.goto(`${url ?? server.url}?still&seed=${seed}&width=${width}&runs=9${depth ? `&depth=${depth}` : ""}`), await page.waitForFunction(() => window.gulp), await page.addScriptTag({ content: code });
      const told = await page.evaluate(([kind, hunts, place, depth, seed]) => {
        const { rules, step, draw } = window.gulp, { truth } = rules, by = window.hands.HANDS.middle(seed);
        for (let time = 0; time < 70; time += 1 / 60) {
          const events = step(1 / 60, by(rules, 1 / 60)), { you, view } = truth;
          if (truth.depth > depth) return null;
          if (truth.depth < depth || truth.place !== place || truth.inside) continue;
          draw(1 / 60, events);
          const one = truth.creatures.find((one) => one.kind === kind && one.id !== truth.giant.id && !one.heldBy && Math.abs(one.x - view.x) < 0.38 * view.wide && Math.abs(one.y - view.y) < 0.36 * view.tall && Math.hypot(one.x - you.x, one.y - you.y) < 5.5 && Math.abs(one.roll) > 0.9 && (hunts ? one.mood === "winds" && one.part > 0.8 : one.fit === "food"));
          if (one) return { you: you.width, one: one.width, rests: one.rests, time };
        }
        return null;
      }, [kind, hunts, place, depth, seed]);
      const shot = told && (await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64");
      await page.close();
      if (shot) return [`${name}: ${told.one.toFixed(2)} wide (at rest ${told.rests.toFixed(2)}), you ${told.you.toFixed(2)}`, shot];
    }
    return [`${name}: not met`, ""];
  }));
  const sheet = await browser.newPage({ viewport: { width: 2000, height: 2500 } });
  await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:1fr 1fr}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;left:12px;bottom:10px;font:20px system-ui;color:#fff;text-shadow:0 0 5px #000}</style>${shots.map(([label, data]) => `<figure><img src="data:image/jpeg;base64,${data}"><figcaption>${label}</figcaption></figure>`).join("")}`);
  await sheet.waitForTimeout(300), await sheet.screenshot({ path: ".shots/later.jpg", type: "jpeg", quality: 88 });
  for (const [label] of shots) console.log(label);
} finally { await browser.close(), server?.close(); }
