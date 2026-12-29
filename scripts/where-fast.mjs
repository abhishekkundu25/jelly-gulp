// Where along the body the flesh is quick, in hundredths of the width a picture, on average: node scripts/where-fast.mjs <play> [from] [to]. First the middle of each station, then its skin beside that.
import { chromium } from "./silent.mjs";
const [play = "stop", from = "0", to = "4"] = process.argv.slice(2), b = await chromium.launch(), page = await b.newPage();
await page.routeWebSocket(/.*/, () => {}), await page.goto(`http://localhost:5292/bench/?still&play=${play}`), await page.waitForFunction(() => window.bench);
console.log(await page.evaluate(([from, to]) => {
  const { flesh, solved } = bench.bodies, { you } = bench.truth, middle = new Array(32).fill(0), skin = new Array(32).fill(0), most = new Array(32).fill(0); let was = null, n = 0;
  for (let t = 0; t < to; t += 1 / 60) {
    bench.step(1 / 60);
    const at = 4 * 32 * 13 * solved.get(you.id).row, now = flesh.out.slice(at, at + 4 * 32 * 13).map((v) => v / you.width);
    if (was && t >= from) { n++; for (let i = 0; i < 32; i++) { const d = (k, o) => now[4 * (32 * k + i) + o] - was[4 * (32 * k + i) + o]; middle[i] += Math.hypot(d(0, 0), d(0, 1)); most[i] = Math.max(most[i], Math.hypot(now[4 * i], now[4 * i + 1])); let m = 0; for (let k = 1; k < 13; k++) m = Math.max(m, Math.hypot(d(k, 0) - d(0, 0), d(k, 1) - d(0, 1))); skin[i] += m; } }
    was = now;
  }
  const f = (l, by) => l.map((v) => (100 * v / by).toFixed(1)).join(" ");
  return `middle ${f(middle, n)}\nskin   ${f(skin, n)}\nhow far the middle is off at most ${f(most, 1)}`;
}, [Number(from), Number(to)]));
await b.close();
