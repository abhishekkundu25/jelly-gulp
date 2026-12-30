// What the finds cost on a built page: node scripts/finds-cost.mjs [ids,...]. The first load, their own files, the longest job between two pictures, the shelf, and the moment of each find
// beside the same picture without it. Each picture is waited for, and the quickest fifth counts, since whoever else uses this machine only makes it longer.
import { rolldown } from "rolldown";
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const { LIST } = await import("../src/finds/list.ts"), asked = LIST.filter(({ id, load }) => load && (!process.argv[2] || process.argv[2].split(",").includes(id)));
const MOST = { /* As in budget.mjs. */ kB: 147, desk: 5, phone: 4 }, { output: [{ code }] } = await (await rolldown({ input: "tests/finders.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "finders" }), server = await serve(), browser = await chromium.launch();
let isOver = false;
const tell = (what, much, most, unit = "ms") => { const bad = most && much > most; isOver ||= bad; console.log(`${bad ? "OVER " : "ok   "}${what.padEnd(52)}${much.toFixed(2).padStart(8)}${most ? ` of ${most}` : ""} ${unit}`); };
try {
  const one = await browser.newPage();
  server.sent = 0, await one.goto(`${server.url}?still&first&seed=5`), await one.waitForFunction(() => window.gulp), tell("first load, packed", server.sent / 1000, MOST.kB, "kB"), await one.close();
  for (const [name, width, height, ratio] of [["desk", 1440, 900, 2], ["phone", 390, 844, 3]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
    page.on("pageerror", (error) => (console.log(String(error).slice(0, 300)), (isOver = true)));
    await page.addInitScript((ids) => localStorage.setItem("jelly-gulp.finds", JSON.stringify({ found: ids, fresh: [], waits: {}, deep: 11 })), LIST.map(({ id }) => id));
    server.files.length = 0;
    for (const { id, level: depth } of asked) {
      const weighs = async (id) => {
        const { gulp, finders } = window, { rules, draw, picture, bodies, water, finds } = gulp, gl = document.querySelector("canvas").getContext("webgl2"), dot = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
        const weigh = (draws) => { const times = []; for (let i = 0; i < 40; i++) { const from = performance.now(); draws(), wait(), times.push(performance.now() - from); } return times.sort((a, b) => a - b)[8]; };
        await finders.begin(gulp, id);
        if (!(finders.until(gulp, "seen", 0).shown > 0.9) || !(finders.until(gulp, "found", 30).since >= 0)) return null;
        const is = finders.until(gulp, "since", 0.9), plain = () => picture.draw({ dt: 1e-6, truth: rules.truth, bodies, water, events: [] });
        plain(), draw(1e-6), wait();
        const without = weigh(plain), withIt = weigh(() => draw(1e-6)), shelf = () => picture.draw({ bodies, water, ...finds.scene(1 / 60) });
        for (let i = 0; i < 90; i++) shelf(), wait();
        return { is, without, withIt, shelf: weigh(shelf) };
      };
      // A run in which it is found soon. The bear lies in the second place of its level only.
      let told = null;
      for (let seed = 3; !told && seed < 10; seed++) await page.goto(`${server.url}?still&seed=${seed}&depth=${depth}${id === "krakens-bear" ? "&width=1.4" : ""}`), await page.waitForFunction(() => window.gulp?.finds), await page.addScriptTag({ content: code }), (told = await page.evaluate(weighs, id));
      if (!told) { console.log(`     ${id} was not found in any of these runs`); continue; }
      tell(`${name}: ${id}, 0.9 s into its moment`, told.withIt - told.without, 0), console.log(`     the whole picture ${told.withIt.toFixed(2)}, without it ${told.without.toFixed(2)} ms`);
      // Weighed beside a usual picture of the game, since a busy machine makes both dearer.
      if (id === asked.at(-1).id) tell(`${name}: the shelf`, told.shelf, Math.max(MOST[name], told.without));
    }
    if (name === "desk") console.log(`     files of the finds: ${server.files.filter(([file], i, all) => (/finds|shelf/.test(file) || asked.some(({ id }) => file.includes(id))) && all.findIndex(([other]) => other === file) === i).map(([file, size]) => `${file.replace(/.*assets\//, "")} ${(size / 1000).toFixed(1)}`).join(", ")} kB`);
    await page.close();
  }
} finally { await browser.close(), server.close(); }
process.exitCode = isOver ? 1 : 0;
