import { createBodies } from "./body/index.ts";
import type { GameEvent, Wish } from "./contract.ts";
import { createHand } from "./hand/index.ts";
import { createSigns, load } from "./page/signs.ts";
import { createPicture } from "./picture/index.ts";
import { createRules } from "./rules/index.ts";
import { createWater } from "./water/index.ts";

// ?seed=7 is the same run each time, ?width=3.9 begins larger. ?still lets a script move the time (window.gulp).
const query = new URLSearchParams(location.search), canvas = document.getElementById("scene") as HTMLCanvasElement;
/** The longest time that one picture may stand for, in seconds. */
const LONGEST = 0.05;
const kept = load();
const rules = createRules({ best: kept.best, seed: Number(query.get("seed") ?? (Math.random() * 1e9) | 0), aspect: innerWidth / innerHeight, width: Number(query.get("width") ?? 1) }), picture = createPicture(canvas), bodies = createBodies(), water = createWater(), hand = createHand(), signs = createSigns(document.getElementById("page")!, kept);

function resize(): void { rules.shape(innerWidth / innerHeight), picture.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio)); }
addEventListener("resize", resize), resize();

const calm = (event: Event): void => void (event.cancelable && event.preventDefault());
addEventListener("pointermove", (event) => (event.pointerType === "touch" ? hand.touch("move", event.clientX, event.clientY) : hand.mouse(event.clientX, event.clientY)));
addEventListener("pointerdown", (event) => {
  calm(event), rules.press();
  event.pointerType === "touch" ? hand.touch("down", event.clientX, event.clientY) : hand.mouse(event.clientX, event.clientY);
}, { passive: false });
for (const name of ["pointerup", "pointercancel"] as const) addEventListener(name, (event) => event.pointerType === "touch" && hand.touch("up", event.clientX, event.clientY));
addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const isPress = event.code === "Space" || event.code === "Enter";
  if (isPress && !event.repeat) rules.press();
  if (hand.key(event.code, true) || isPress) calm(event);
});
addEventListener("keyup", ({ code }) => hand.key(code, false)), addEventListener("blur", () => hand.drop());
for (const name of ["touchstart", "touchmove", "gesturestart", "contextmenu", "selectstart", "dragstart", "wheel"]) document.addEventListener(name, calm, { passive: false });

function step(dt: number, wish?: Wish | null): readonly GameEvent[] {
  const { truth } = rules, events = rules.step(dt, wish === undefined ? hand.wish(dt, truth, picture.toSea) : wish);
  water.step(dt, truth, events), bodies.step(dt, truth, events);
  signs.show(dt, truth, events);
  return events;
}
const draw = (dt: number, events: readonly GameEvent[] = []): void => picture.draw({ dt, truth: rules.truth, bodies, water, events });
let last = -1;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = last < 0 ? 1 / 60 : Math.min(LONGEST, (now - last) / 1000);
  last = now;
  if (dt > 0) draw(dt, step(dt));
}
if (!query.has("still")) requestAnimationFrame(frame);
declare global { interface Window { gulp: unknown } }
window.gulp = { rules, hand, picture, bodies, water, step, draw };
