import { createBodies } from "./body/index.ts";
import { bring, loadForms, LOOKS } from "./looks/index.ts";
import type { GameEvent, Wish } from "./contract.ts";
import type { Finds } from "./finds/index.ts";
import { createHand } from "./hand/index.ts";
import { firstWords, load, save } from "./page/keep.ts";
import type {} from "./page/loading/index.ts";
import { createSigns } from "./page/signs.ts";
import { createPicture } from "./picture/index.ts";
import { ALL, OPEN, seaOf } from "./seas/index.ts";
import { createReady, startsWith } from "./ready.ts";
import { createRules, SMALL } from "./rules/index.ts";
import { guarded } from "./guard.ts";
import { until } from "./late.ts";
import { loadLater } from "./rules/parts.ts";
import { createSound } from "./sound/index.ts";
import { createWater } from "./water/index.ts";

// ?seed=7 is the same run each time, ?width=2.5 begins larger, ?depth=1 in the second sea. ?new is the first run of a life. ?still lets a script move the time (window.gulp).
const query = new URLSearchParams(location.search), canvas = document.getElementById("scene") as HTMLCanvasElement;
/** The longest time that one picture may stand for, in seconds. */
const LONGEST = 0.05;
const kept = load(), page = document.getElementById("page")!, random = (): number => (Math.random() * 1e9) | 0;
if (query.has("new")) (kept.runs = 0), (kept.run = null), (kept.knows = []);
if (query.has("still") || query.has("seed") || query.has("width")) kept.run = null;
/** A script finds everybody there at once, and with ?first no more than somebody waits for who comes for the first time. */
const isWhole = query.has("still") && !query.has("first");
const deep = Number(query.get("depth") ?? 0);
// A run that goes on far out begins with what only the later levels have.
if (isWhole || Math.max(deep, kept.run?.depth ?? 0) > 0) await until(loadLater);
const first = Number(query.get("width") ?? 1), unit = Array.from({ length: deep }, (_, i) => seaOf(i, 1).scale.grows).reduce((a, b) => a * b, SMALL);
if (deep) kept.run = { seed: Number(query.get("seed") ?? random()), depth: deep, unit, time: 0, size: first * unit, width: first, y: 9, pearls: 3, colour: 2, row: 0, hand: 0 };
let isOpen = false;
const rules = createRules({ best: kept.best, runs: Number(query.get("runs") ?? (query.has("still") ? 9 : kept.runs)), kept: kept.run, seed: Number(query.get("seed") ?? random()), aspect: innerWidth / innerHeight, width: first, open: Number(query.get("open") ?? (deep ? ALL : OPEN)), knows: (kind) => isWhole || !isOpen || ready.known.has(kind), leads: (to, truth) => isWhole || ready.leads(to, truth, seedOf()) }), start = isWhole ? LOOKS.filter((kind) => kind !== "candy") : startsWith(rules.truth), picture = createPicture(canvas, [...start, "candy"]), bodies = createBodies(), ready = createReady(bodies, picture), water = createWater(), hand = createHand(), signs = createSigns(page, kept);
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
  const { truth } = rules, isOver = truth.phase === "pulling", sea = (isOver && truth.next) || truth.sea;
  if (truth.phase !== "waiting") (kept.run = rules.keep()), (kept.wakes = { water: waters?.[sea.id]?.[isOver ? 0 : truth.place], start: sea.scale.start, tall: isOver ? sea.places[0]!.tall : truth.tall, form: truth.form }), save(kept);
  hand.drop(), pause(true), (isStale = true);
}
for (const name of ["pagehide", "visibilitychange"]) document.addEventListener(name, () => document.hidden && leave()), addEventListener(name, () => name === "pagehide" && leave());

function step(dt: number, wish?: Wish | null): readonly GameEvent[] {
  const { truth } = rules, events = rules.step(dt, wish === undefined ? hand.wish(dt, truth, picture.toSea) : wish);
  // What the bodies told the last time goes to the water.
  guarded("the water", () => water.step(dt, truth, [...events, ...bodies.beats]), undefined), guarded("the bodies", () => bodies.step(dt, truth, events), undefined);
  isFed ||= events.some(({ kind }) => kind === "gulp");
  if (events.some(({ kind }) => kind === "arrived" || kind === "start")) void ready.ahead(truth, seedOf());
  // The loading screen shows what you are the next time, also without a net.
  if (truth.form && events.some(({ kind }) => kind === "arrived")) new Image().src = `./you/${truth.form}.webp`;
  if (isWhole) ready.goes(PLAYS);
  const all: GameEvent[] = [...events, ...bodies.beats, ...guarded("the finds", () => finds?.step(dt, truth, events) ?? [], []), ...(signs.hasHint ? [{ kind: "hint" } as const] : [])];
  guarded("the sound", () => sound.hear(truth, all), undefined), guarded("the words", () => signs.show(dt, truth, all), undefined);
  // Whoever closes the page now goes on at the beginning of this sea, too.
  if (events.some(({ kind }) => kind === "over" || kind === "rests")) (kept.run = rules.keep()), save(kept);
  return all;
}
const draw = (dt: number, events: readonly GameEvent[] = []): void => picture.draw({ dt, truth: rules.truth, bodies, water, events, finds: finds?.shown });
/** Milliseconds between two pictures while the fish only waits for somebody, and how long nobody may have touched anything before that begins: a fast screen would show it. */
const RESTS = 30, AWAKE = 10000;
const seedOf = (): number => rules.keep()?.seed ?? 1;
/** The colours of all waters, which the loading screen wears when a run goes on. */
let waters: typeof import("./page/loading/waters.ts").WATERS | null = null;
const fetchWaters = (): Promise<void> => until(() => import("./page/loading/waters.ts")).then(({ WATERS }) => void (waters = WATERS));
/** Currents and jets, which only later levels draw, and the hints for what only they have. */
let more: (() => boolean) | null = null;
const fetchMore = (): Promise<void> => Promise.all([until(picture.more), until(signs.learns)]).then(([goes]) => void (more = goes));
let finds: Finds | null = null;
/** The rare surprises, and the shelf that shows them (src/finds). */
const fetchFinds = (): Promise<void> => until(() => import("./finds/index.ts")).then(({ createFinds }) => void (finds = createFinds({ page, rules, isFirst: !kept.runs, meets: picture.meets })));
/** Milliseconds of each picture for making ready: behind the loading screen, and while one plays. That begins with the first meal, or after so many seconds without one. */
const LOADS = 12, PLAYS = 1, HUNGRY = 8;
/** Makes a little more of all that is needed once: shaders, shapes, and what the solver has to know of them. Tells how much of that is there, up to 1. */
function prepare(): number {
  const from = performance.now();
  if (made < 1) made = picture.prepare();
  // While the chip still compiles, the processor has nothing else to do.
  while (!isMeasured && performance.now() - from < LOADS) isMeasured = bodies.prepare(start);
  if (!isMeasured || made < 1 || !(more?.() ?? true)) return Math.min(made, 0.99);
  ready.has(start);
  return isWhole && ready.goes(LOADS) ? 0.99 : 1;
}
/** The juice that flies about when somebody bursts, and nobody does in the first seconds. Until it is there whoever bursts leaves only drops. */
const fetchWater = (): Promise<void> => until(water.load).then(() => ready.also(water.prepare));
let opened = 0, last = -1, isStale = true, made = 0, isMeasured = false, isFed = false;
/** All of that behind the loading screen, and then the first picture. */
function open(): void {
  const part = prepare();
  window.loading?.at(part);
  if (part < 1) return;
  draw(0, step(1 / 60, null)), (isOpen = true), (touched = performance.now()), (opened = touched), void ready.ahead(rules.truth, seedOf()), void fetchWater(), void fetchFinds(), void fetchWaters(), more || void fetchMore().then(() => more && ready.also(more));
  sound.load(page);
  const told = window.loading?.done();
  if (told?.at) hand.mouse(...told.at);
  if (told?.isPressed) rules.press();
  document.querySelector<HTMLLinkElement>("link[rel=icon]")!.href = "./icon-48.png";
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
  if (finds?.shelf.turns()) return (isStale = true), guarded("the shelf", () => picture.draw({ bodies, water, ...finds!.scene(dt) }), undefined);
  // A picture that stands is drawn once.
  if (isPaused) return isStale ? ((isStale = false), draw(0)) : undefined;
  if (dt <= 0) return;
  // What fails in one of them is over with that, and the next picture comes all the same.
  const events = guarded("the rules", () => step(dt), []);
  guarded("the picture", () => draw(dt, events), undefined);
  // After the picture, so that nothing of it can be on it.
  if (phase !== "pulling" && !rules.truth.inside) ready.goes(PLAYS, isFed || now - opened > 1000 * HUNGRY);
}
// A run that goes on begins with those who live there, and in a later sea as what one is by then.
await Promise.all([until(() => bring(start)), ...(rules.truth.depth ? [until(loadForms), fetchMore()] : [])]);
if (query.has("still")) { if (isWhole) await Promise.all([loadForms(), fetchWater(), fetchFinds(), fetchWaters(), rules.truth.depth || fetchMore(), sound.load(page), ready.ahead(rules.truth, seedOf())]); (isOpen = true), window.loading?.done(); }
else requestAnimationFrame(frame);
declare global { interface Window { gulp: unknown } }
window.gulp = { get isPaused() { return isPaused; }, get finds() { return finds; }, rules, hand, picture, bodies, water, ready, prepare, step, draw };
