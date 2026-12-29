// When what happens in the run of a hand, for scripts/sheet.mjs: node tests/when.ts <hand> <seed> [seconds] [width] [kinds,...]
import { createRules } from "../src/rules/index.ts";
import { HANDS, PAGE } from "./hands.ts";
const [name = "middle", seed = "7", seconds = "150", width = "1", kinds = "rush,sock,seen,swallowed,burst,spat,giant,ready,pull,arrived,over"] = process.argv.slice(2);
const rules = createRules({ seed: Number(seed), aspect: PAGE.width / PAGE.height, width: Number(width) }), by = HANDS[name]!(Number(seed));
for (let time = 0; time < Number(seconds); time += 1 / 60) for (const event of rules.step(1 / 60, by(rules, 1 / 60))) if (kinds.split(",").includes(event.kind)) console.log(time.toFixed(2), rules.truth.you.width.toFixed(2), JSON.stringify(event).slice(0, 90));
