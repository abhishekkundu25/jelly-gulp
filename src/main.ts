import { createBodies } from "./body/index.ts";
import { bring, loadForms, LOOKS, youOf } from "./looks/index.ts";
import type { GameEvent, Wish } from "./contract.ts";
import type { Finds } from "./finds/index.ts";
import { createHand } from "./hand/index.ts";
import { firstWords, load, save } from "./page/keep.ts";
import type {} from "./page/loading/index.ts";
import { createSigns } from "./page/signs.ts";
import { createPicture } from "./picture/index.ts";
import { OPEN, seaOf, SEAS } from "./seas/index.ts";
import { createRules, SMALL } from "./rules/index.ts";
import { kindsIn } from "./seas/stands.ts";
import { createSound } from "./sound/index.ts";
import { createWater } from "./water/index.ts";

// ?seed=7 is the same run each time, ?width=2.5 begins larger, ?depth=1 in the second sea. ?new is the first run of a life. ?still lets a script move the time (window.gulp).
const query = new URLSearchParams(location.search), canvas = document.getElementById("scene") as HTMLCanvasElement;
/** The longest time that one picture may stand for, in seconds. */
const LONGEST = 0.05;
const kept = load(), page = document.getElementById("page")!, random = (): number => (Math.random() * 1e9) | 0;
if (query.has("new")) (kept.runs = 0), (kept.run = null), (kept.knows = []);
if (query.has("still") || query.has("seed") || query.has("width")) kept.run = null;
const deep = Number(query.get("depth") ?? 0), first = Number(query.get("width") ?? 1), unit = Array.from({ length: deep }, (_, i) => seaOf(i, 1).scale.grows).reduce((a, b) => a * b, SMALL);
if (deep) kept.run = { seed: Number(query.get("seed") ?? random()), depth: deep, unit, time: 0, size: first * unit, width: first, y: 9, pearls: 3, colour: 2, row: 0, hand: 0 };
const rules = createRules({ best: kept.best, runs: Number(query.get("runs") ?? (query.has("still") ? 9 : kept.runs)), kept: kept.run, seed: Number(query.get("seed") ?? random()), aspect: innerWidth / innerHeight, width: first, open: Number(query.get("open") ?? (deep ? SEAS.length : OPEN)) }), picture = createPicture(canvas), bodies = createBodies(), water = createWater(), hand = createHand(), signs = createSigns(page, kept);
const sound = createSound("beats" in bodies);
page.querySelector(".first")!.innerHTML = firstWords(kept.run);

function resize(): void { rules.shape(innerWidth / innerHeight), picture.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio)); }
addEventListener("resize", resize), resize();

// ---- Hands
const calm = (event: Event): void => void (event.cancelable && event.preventDefault());
let touched = 0, isPaused = false;
/** Whatever a press means now: go on, begin, or push from inside. */
function press(): void { if (isOpen) isPaused ? pause(false) : rules.press(); }
for (const name of ["pointerdown", "pointermove", "keydown"]) addEventListener(name, ({ timeStamp }) => (touched = timeStamp), { capture: true });
addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return void hand.touch("move", event.clientX, event.clientY, event.pointerId);
  // A button that was let go beyond the window is let go.
  hand.mouse(event.clientX, event.clientY), event.buttons || hand.hold("mouse", false);
});
addEventListener("pointerdown", (event) => {
  if (event.target instanceof HTMLButtonElement) return event.target.className === "on" ? press() : undefined;
  calm(event), press();
  if (event.pointerType !== "touch") return hand.mouse(event.clientX, event.clientY), hand.hold("mouse", true);
  const isButton = event.target instanceof Element && !!event.target.closest(".dash");
  signs.touched(hand.touch("down", event.clientX, event.clientY, event.pointerId, isButton) ? event.clientX / innerWidth : null);
}, { passive: false });
for (const name of ["pointerup", "pointercancel"] as const) addEventListener(name, (event) => (event.pointerType === "touch" ? hand.touch("up", event.clientX, event.clientY, event.pointerId) : hand.hold("mouse", false)));
addEventListener("click", ({ target }) => {
  if (!(target instanceof HTMLButtonElement)) return;
  // From the very beginning only by one's own wish.
  if (target.className === "new") (kept.run = null), rules.restart(random()), rules.press();
  else press();
});
addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === "Escape" || event.code === "KeyP") return event.repeat ? undefined : pause(!isPaused);
  const isPress = event.code === "Space" || event.code === "Enter";
  if (isPress && !event.repeat) press();
  if (hand.key(event.code, true) || isPress) calm(event);
});
addEventListener("keyup", ({ code }) => hand.key(code, false)), addEventListener("blur", () => hand.drop());
for (const name of ["touchstart", "touchmove", "gesturestart", "contextmenu", "selectstart", "dragstart", "wheel"]) document.addEventListener(name, (event) => event.target instanceof HTMLButtonElement || calm(event), { passive: false });

// ---- Leaving and coming back
function pause(isOn: boolean): void { (isPaused = isOn && (rules.truth.phase === "running" || rules.truth.phase === "pulling")), page.classList.toggle("paused", isPaused), sound.pause(isPaused); }
/** Whoever goes away finds the run as it was, now or tomorrow. */
function leave(): void {
  if (rules.truth.phase !== "waiting") (kept.run = rules.keep()), save(kept);
  hand.drop(), pause(true), (isStale = true);
}
for (const name of ["pagehide", "visibilitychange"]) document.addEventListener(name, () => document.hidden && leave()), addEventListener(name, () => name === "pagehide" && leave());

function step(dt: number, wish?: Wish | null): readonly GameEvent[] {
  const { truth } = rules, events = rules.step(dt, wish === undefined ? hand.wish(dt, truth, picture.toSea) : wish);
  // What the bodies told the last time goes to the water.
  water.step(dt, truth, [...events, ...bodies.beats]), bodies.step(dt, truth, events);
  if (events.some(({ kind }) => kind === "arrived" || kind === "start")) void ahead();
  const all: GameEvent[] = [...events, ...bodies.beats, ...(finds?.step(dt, truth, events) ?? []), ...(signs.hasHint ? [{ kind: "hint" } as const] : [])];
  sound.hear(truth, all), signs.show(dt, truth, all);
  // Whoever closes the page now goes on at the beginning of this sea, too.
  if (events.some(({ kind }) => kind === "over" || kind === "rests")) (kept.run = rules.keep()), save(kept);
  return all;
}
const draw = (dt: number, events: readonly GameEvent[] = []): void => picture.draw({ dt, truth: rules.truth, bodies, water, events, finds: finds?.shown });
/** Milliseconds between two pictures while the fish only waits for somebody, and how long nobody may have touched anything before that begins: a fast screen would show it. */
const RESTS = 30, AWAKE = 10000;
/** What is still to be done for those who come later, in small pieces: so many milliseconds of that with each picture. */
const coming: (() => void)[] = [], MUCH = 1;
function makes(much: number): void { for (const start = performance.now(); coming.length && performance.now() - start < much; ) coming.shift()!(); }
const measures = (kind: string) => function goes(): void { if (!bodies.prepare([kind])) coming.unshift(goes); };
/** Fetches who lives in the next level and makes them ready while one plays: their shape, how their body moves, and then the chip gets them. */
async function expect(kinds: readonly string[]): Promise<void> {
  for (const kind of await bring(kinds)) coming.push(measures(kind), () => picture.meets(kind));
}
/** What you become, this sea, and then the next one. Whoever cannot be fetched is asked for again in the next sea, and looks like a gummy fish until then. */
const ahead = (): Promise<void> => { const { sea, depth } = rules.truth; return Promise.all([loadForms().then(() => coming.push(measures(youOf(depth)), measures(youOf(depth + 1)))), expect(kindsIn(sea))]).then(() => expect(kindsIn(seaOf(sea.id === "evening" ? depth : depth + 1, rules.keep()?.seed ?? 1)))).catch(() => { /* Without a net. */ }); };
/** The juice that flies about when somebody bursts, and nobody does in the first seconds. */
async function fetchWater(): Promise<void> {
  const rehearses = (): void => { if (!water.prepare()) coming.unshift(rehearses); };
  await water.load().then(() => coming.unshift(rehearses), () => { /* Then whoever bursts leaves only drops. */ });
}
let finds: Finds | null = null;
/** The rare surprises, and the shelf that shows them (src/finds). */
const fetchFinds = (): Promise<void> => import("./finds/index.ts").then(({ createFinds }) => void (finds = createFinds({ page, rules, isFirst: !kept.runs, meets: picture.meets })), () => { /* Then without them. */ });
/** Makes a little more of all that is needed once: shaders, shapes, and what the solver has to know of them. Tells how much of that is there, up to 1. */
function prepare(): number {
  const start = performance.now();
  if (ready < 1) ready = picture.prepare();
  // While the chip still compiles, the processor has nothing else to do.
  while (!isMeasured && performance.now() - start < 5) isMeasured = bodies.prepare(LOOKS);
  if (!isMeasured || ready < 1) return Math.min(ready, 0.99);
  makes(5);
  return coming.length ? 0.99 : 1;
}
let last = -1, isStale = true, isOpen = false, ready = 0, isMeasured = false;
/** All of that behind the loading screen, and then the first picture. */
function open(): void {
  const part = prepare();
  window.loading?.at(part);
  if (part < 1) return;
  draw(0, step(1 / 60, null)), (isOpen = true), (touched = performance.now()), void ahead(), void fetchWater(), void fetchFinds();
  sound.load(page);
  const told = window.loading?.done();
  if (told?.at) hand.mouse(...told.at);
  if (told?.isPressed) rules.press();
  if (import.meta.env.PROD) void navigator.serviceWorker?.register("./sw.js").catch(() => { /* Then it can only be played with a net. */ });
}
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (!isOpen) return open();
  const { phase } = rules.truth, rests = !isPaused && phase !== "running" && phase !== "pulling" && now - touched > AWAKE;
  if (rests && last >= 0 && now - last < RESTS) return;
  picture.setPace(!rests && !isPaused);
  const dt = last < 0 ? 1 / 60 : Math.min(LONGEST, (now - last) / 1000);
  last = now;
  if (finds?.shelf.turns()) return (isStale = true), picture.draw({ bodies, water, ...finds.scene(dt) });
  // A picture that stands is drawn once.
  if (isPaused) return isStale ? ((isStale = false), draw(0)) : undefined;
  if (dt <= 0) return;
  draw(dt, step(dt));
  // After the picture, so that nothing of it can be on it.
  if (phase !== "pulling" && !rules.truth.inside) makes(MUCH);
}
// A run that goes on in a later sea begins as what one is there, with those who live there.
if (rules.truth.depth) await Promise.all([loadForms(), expect(kindsIn(rules.truth.sea))]).catch(() => { /* Without a net. */ });
// A script finds all of it there at once, and with ?first no more than somebody waits for who comes for the first time.
if (query.has("still")) { if (!query.has("first")) await Promise.all([loadForms(), fetchWater(), fetchFinds(), sound.load(page)]), void ahead(); (isOpen = true), window.loading?.done(); }
else requestAnimationFrame(frame);
declare global { interface Window { gulp: unknown } }
window.gulp = { get isPaused() { return isPaused; }, get finds() { return finds; }, rules, hand, picture, bodies, water, prepare, expect, step, draw };
