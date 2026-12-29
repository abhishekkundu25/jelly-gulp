import { createBodies } from "./body/index.ts";
import { bring, LOOKS, shapeOf } from "./looks/shapes.ts";
import type { GameEvent, Wish } from "./contract.ts";
import { createHand } from "./hand/index.ts";
import { firstWords, load, save } from "./page/keep.ts";
import type {} from "./page/loading/index.ts";
import { createSigns } from "./page/signs.ts";
import { createPicture } from "./picture/index.ts";
import { seaOf } from "./seas/index.ts";
import { createRules, SMALL } from "./rules/index.ts";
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
const rules = createRules({ best: kept.best, runs: Number(query.get("runs") ?? (query.has("still") ? 9 : kept.runs)), kept: kept.run, seed: Number(query.get("seed") ?? random()), aspect: innerWidth / innerHeight, width: first }), picture = createPicture(canvas), bodies = createBodies(), water = createWater(), hand = createHand(), signs = createSigns(page, kept);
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
  if (event.target instanceof HTMLButtonElement) return;
  calm(event), press();
  if (event.pointerType !== "touch") return hand.mouse(event.clientX, event.clientY), hand.hold("mouse", true);
  const isButton = event.target instanceof Element && !!event.target.closest(".dash");
  signs.touched(hand.touch("down", event.clientX, event.clientY, event.pointerId, isButton) ? event.clientX / innerWidth : null);
}, { passive: false });
for (const name of ["pointerup", "pointercancel"] as const) addEventListener(name, (event) => (event.pointerType === "touch" ? hand.touch("up", event.clientX, event.clientY, event.pointerId) : hand.hold("mouse", false)));
addEventListener("click", (event) => { if (event.target instanceof HTMLButtonElement) (kept.run = null), rules.restart(random()), rules.press(); });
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
  const all = [...events, ...bodies.beats];
  sound.hear(truth, all), signs.show(dt, truth, all);
  // Whoever lives in the sea after this one comes while one plays here.
  if (events.some(({ kind }) => kind === "arrived")) void expects(truth.depth, truth.depth + 1);
  return all;
}
const draw = (dt: number, events: readonly GameEvent[] = []): void => picture.draw({ dt, truth: rules.truth, bodies, water, events });
/** Milliseconds between two pictures while the fish only waits for somebody, and how long nobody may have touched anything before that begins: a fast screen would show it. */
const RESTS = 30, AWAKE = 10000;
/** Makes a little more of all that is needed once: shaders, shapes, and what the solver has to know of them. Tells how much of that is there, up to 1. */
function prepare(): number {
  const start = performance.now();
  if (ready < 1) ready = picture.prepare();
  // While the chip still compiles, the processor has nothing else to do.
  while (!isRehearsed && performance.now() - start < 5) if (!isMeasured) isMeasured = bodies.prepare(LOOKS); else isRehearsed = water.prepare();
  return isRehearsed ? ready : Math.min(ready, 0.99);
}
/** What is still to be done for those who come later, one piece for each picture. */
const coming: (() => void)[] = [];
/** Fetches who lives in the next level and makes them ready while one plays: their shape, how their body moves, and then the chip gets them. */
async function expect(kinds: readonly string[]): Promise<void> { for (const kind of await bring(kinds)) coming.push(() => shapeOf(kind), () => bodies.prepare([kind]), () => picture.meets(kind)); }
/** Everybody who lives in the so many-th sea and in the one after it. Whoever cannot be fetched is asked for again in the next sea, and looks like a gummy fish until then. */
const livingIn = (...depths: number[]): string[] => depths.flatMap((depth) => { const { places, giant } = seaOf(depth, 1); return [giant.kind, ...places.flatMap(({ lives }) => lives.map(({ kind }) => kind))]; });
const expects = (...depths: number[]): Promise<void> => expect(livingIn(...depths)).catch(() => { /* Without a net. */ });
let last = -1, isStale = true, isOpen = false, ready = 0, isMeasured = false, isRehearsed = false;
/** All of that behind the loading screen, and then the first picture. */
function open(): void {
  const part = prepare();
  window.loading?.at(part);
  if (part < 1) return;
  if (coming.length) return coming.shift()!();
  draw(0, step(1 / 60, null)), (isOpen = true), (touched = performance.now());
  sound.load(page), void expects(rules.truth.depth + 1);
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
  // A picture that stands is drawn once.
  if (isPaused) return isStale ? ((isStale = false), draw(0)) : undefined;
  coming.shift()?.();
  if (dt > 0) draw(dt, step(dt));
}
// A run that goes on in a later sea begins with those who live there.
await expects(rules.truth.depth);
if (query.has("still")) isOpen = true, sound.load(page), void expects(rules.truth.depth + 1), window.loading?.done();
else requestAnimationFrame(frame);
declare global { interface Window { gulp: unknown } }
window.gulp = { get isPaused() { return isPaused; }, rules, hand, picture, bodies, water, prepare, expect, step, draw };
