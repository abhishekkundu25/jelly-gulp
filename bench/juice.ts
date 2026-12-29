// The juice without a page: node bench/juice.ts. How much a step costs, whether it stays in, how level it lies, and how long it sloshes after a stop.
import { Body } from "../src/body/body.ts";
import { Flesh } from "../src/body/flesh.ts";
import { Juice } from "../src/body/juice.ts";
import { skinOf } from "../src/body/skin.ts";
import { bring, coming, shapeOf } from "../src/looks/shapes.ts";
await bring(await coming());
const lead = { x: 0, y: 0, vx: 0, vy: 0, pitch: 0, roll: 1, bend: 0, width: 1, mouth: 0, gape: 0.2, aims: 0, isLed: true }, body = new Body(skinOf(shapeOf("you")), lead, [1, 0, 0]), juice = new Juice(new Flesh().code);
juice.fill(body);
const picture = (): void => { juice.show(); for (let j = 55; j >= 0; j -= 2) console.log(Array.from({ length: 64 }, (_, i) => " .:-=+*#%@"[Math.floor(juice.map[4 * (i + 64 * j) + 3]! / 25.6)]).reverse().join("")); };
const h = 1 / 120; let x = 0, v = 0, spent = 0, count = 0;
const go = (seconds: number, to: number, a: number): void => { for (let n = 0; n < seconds * 120; n++) { v += Math.max(-a * h, Math.min(a * h, to - v)), (x += v * h), body.step({ ...lead, x, vx: v }, h); const from = performance.now(); juice.feels(body, h, [1, 0.6, 0.3]), (n & 1) && juice.show(), (spent += performance.now() - from), count++; } };
go(2, 0, 1), console.log("rest"), picture(), go(0.8, 4, 14), go(0.12, 0, 40), console.log("stops"), picture(), juice.pop(0.4, -0.1, 0.3, [0, 1, 0]), go(0.15, 0, 40), console.log("popped"), picture(), go(1.5, 0, 9), picture(), console.log((2 * spent / count).toFixed(3), "ms a picture");
