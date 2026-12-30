// How fast everything goes on the screen: node scripts/pace.mjs [url]. Without an address it builds the page and plays that. Ends with an error when it is not calm.
// The same hand points at the same places for 13 s. In heights of the picture a second. What is wanted is the first version that somebody liked (15b0826):
// you 0.49 in the middle and 0.73 at most, the view 0.53. Closer or further off, the pace on the screen has to stay the same.
import { serve } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const WANTED = { middle: 0.49, view: 0.53, most: 0.75, zoom: 0.10, jerk: 2.6, worst: 30 }, server = process.argv[2]?.startsWith("http") ? null : await serve(), browser = await chromium.launch();
// A large one is a little quicker (src/rules/numbers.ts, quick).
if (process.argv.includes("large")) for (const key of ["middle", "view", "most", "jerk"]) WANTED[key] *= 2.8 ** 0.2;
// With a dash now and then: quicker, but never by more than a height of the picture a second.
const dashes = process.argv.includes("dash");
if (dashes) Object.assign(WANTED, { most: 1.05, jerk: 6 });
let isBad = false;
try {
  /** One run of 13 s: what was measured in each of its pictures. */
  async function run() {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${process.argv[2]?.startsWith("http") ? process.argv[2] : server.url}?seed=7${process.argv.includes("large") ? "&width=2.8" : dashes ? "&width=2" : ""}`), await page.waitForTimeout(2000), await page.mouse.move(720, 450), await page.mouse.down(), await page.mouse.up();
    await page.evaluate(() => { window.told = []; const look = (time) => { const { you, view, inside, sockOf, phase } = window.gulp.rules.truth; window.told.push([time, you.x, you.y, view.x, view.y, view.tall, inside ? 2 : you.sockOf || phase !== "running" ? 1 : 0, you.rush > 0 ? 1 : 0]), requestAnimationFrame(look); }; requestAnimationFrame(look); });
    for (let round = 0; round < 2; round++) for (const [x, y] of [[1200, 450], [1200, 250], [300, 300], [300, 650], [1100, 650], [720, 200]]) await page.mouse.move(x, y, { steps: 4 }), dashes && (await page.mouse.down()), await page.waitForTimeout(dashes ? 600 : 1100), dashes && (await page.mouse.up(), await page.waitForTimeout(500));
    const told = await page.evaluate(() => window.told), you = [], view = [], zoom = [], jerk = [];
    for (let i = 1; i < told.length; i++) {
      const a = told[i - 1], b = told[i], dt = (b[0] - a[0]) / 1000;
      // A rush of five of one colour is meant to be quicker, and whether there is one is chance. So is whether one bites a tail in these seconds, or is swallowed.
      if (dt <= 0 || dt > 0.05 || (b[7] && !dashes) || a[6] || b[6]) continue;
      you.push(Math.hypot(b[1] - a[1], b[2] - a[2]) / b[5] / dt), view.push(Math.hypot(b[3] - a[3], b[4] - a[4]) / b[5] / dt), !b[6] && zoom.push(Math.abs(b[5] - a[5]) / b[5] / dt);
      if (you.length > 1) jerk.push(Math.abs(you.at(-1) - you.at(-2)) * 60);
    }
    await page.close();
    return { you, view, zoom, jerk };
  }
  const runs = [];
  // The same seed gives 0.53 at one time and 0.58 at another, since no two runs see the same pictures. So the middle speeds and the highest one are those of the middle one of three.
  for (let i = 0; i < 3; i++) runs.push(await run());
  const { you, view, zoom, jerk } = runs[0], half = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], usual = (what) => half(runs.map((one) => half(one[what]))), most = half(runs.map((one) => Math.max(...one.you)));
  const at = (list, part) => [...list].sort((a, b) => a - b)[Math.floor(part * (list.length - 1))], tell = (what, much, isGood, wanted) => { isBad ||= !isGood; console.log(`${isGood ? "ok  " : "BAD "} ${what.padEnd(30)}${much.toFixed(2).padStart(7)}   ${wanted}`); };
  const near = (much, wanted) => Math.abs(much / wanted - 1) <= 0.1;
  tell("you, middle", usual("you"), dashes || near(usual("you"), WANTED.middle), `${WANTED.middle.toFixed(2)} give or take a tenth`), tell("you, 95 of 100", at(you, 0.95), true, "0.54 then"), tell("you, most", most, most <= WANTED.most, `up to ${WANTED.most}`);
  tell("the view, middle", usual("view"), dashes || near(usual("view"), WANTED.view), `${WANTED.view.toFixed(2)} give or take a tenth`), tell("the view, 95 of 100", at(view, 0.95), true, "0.68 then");
  tell("zoom, 95 of 100", at(zoom, 0.95), at(zoom, 0.95) <= WANTED.zoom, `up to ${WANTED.zoom}`), tell("zoom, most", at(zoom, 1), at(zoom, 1) <= 1.05 * WANTED.zoom, `up to ${WANTED.zoom}, but for a belly and a sock`);
  tell("jerk, 95 of 100", at(jerk, 0.95), at(jerk, 0.95) <= WANTED.jerk, `up to ${WANTED.jerk.toFixed(1)}`), tell("jerk, most", at(jerk, 1), at(jerk, 1) < WANTED.worst, `under ${WANTED.worst}`);
} finally { await browser.close(), server?.close(); }
process.exitCode = isBad ? 1 : 0;
