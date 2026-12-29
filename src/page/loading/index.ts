// What one sees until the game is there. It is part of the page itself (see vite.config.ts), so it is in the first picture: you, as you look in the
// first picture of the game (scripts/first.mjs), at the same place and as large. You swim, look after the pointer, and swallow a bean for each part
// that has arrived. Then the game stands behind it with the same picture, and it fades away.
import { clamp, ease } from "../../core.ts";
import { createView } from "../../rules/view.ts";
import { within } from "../../rules/numbers.ts";
import { firstWords, load } from "../keep.ts";
import { BEAN, FIRST, FORMS, SEAS, WATER, YOU, type Cut } from "./first.ts";

/** What the game tells it, and what it tells the game. */
export interface Loading {
  /** So much is there, 0 to 1. */
  at(part: number): void;
  /** The game stands behind it. Gives where the pointer was last, if it was anywhere, and whether somebody has pressed. */
  done(): { readonly at: readonly [number, number] | null; readonly isPressed: boolean };
  /** The game cannot go on. */
  fails(text: string): void;
}
declare global { interface Window { loading?: Loading } }

/** Files that are waited for, how much of the whole they are, and how many beans that all is. */
const FILES = 3, SHARE = 0.5, BEANS = 6;
/** Milliseconds: for the way over, and without anything new until it says so. */
const FADE = 260, LONG = 25000;
/** Strips that the picture of you is cut into. */
const STRIPS = 44;

const wake = document.getElementById("wake")!, canvas = wake.querySelector("canvas")!, pen = canvas.getContext("2d")!, words = document.querySelector<HTMLElement>("#page .first")!, trouble = document.getElementById("trouble")!, isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const query = new URLSearchParams(location.search), { run, wakes } = ["still", "seed", "width", "new"].some((key) => query.has(key)) ? { run: null, wakes: null } : load(), depth = Number(query.get("depth") ?? run?.depth ?? 0);
/** A run goes on where it was left: in the water of that place, and as what you are by then. */
const sea = (run && wakes?.sea) || SEAS[depth % SEAS.length]!, form = Math.min(FORMS.length, run && wakes ? wakes.form : depth), waters = WATER[sea] ?? WATER[SEAS[0]!]!, water = waters[(run && wakes?.place) || 0] ?? waters[0]!, looks: Cut = form ? { url: `./you/${form}.webp`, wide: FORMS[form - 1]![0], tall: FORMS[form - 1]![1] } : YOU;
const pictureOf = ({ url }: Cut): HTMLImageElement => Object.assign(new Image(), { src: url }), me = pictureOf(looks), food = pictureOf(BEAN);
const whole = document.createElement("canvas"), strips = whole.getContext("2d")!;
/** Points of the page for one width of you, and where your middle is. */
let unit = 100, x = 0, y = 0, isDone = false, isGone = false, last = 0, time = 0, news = performance.now(), files = 0, share = 0, given = 0, turn = 0, swell = 0, speed = 0;
let at: readonly [number, number] | null = null, isPressed = false;
/** Beans on their way into your mouth, seconds each. */
const beans: { age: number; readonly from: number }[] = [];

if (run) words.innerHTML = firstWords(run);
wake.style.background = `linear-gradient(${water.join()})`;

function resize(): void {
  const lens = (run && wakes && within({ scale: { start: wakes.start, end: 1, grows: 1 } }), createView()), width = run?.width ?? 1, ratio = Math.min(2, devicePixelRatio);
  lens.shape(innerWidth / innerHeight), lens.put(0, run?.y ?? 9, (run && wakes?.tall) || 115);
  unit = (innerHeight / lens.view.tall) * width, x = innerWidth / 2, y = innerHeight / 2 - (((run?.y ?? 9) - lens.view.y) / lens.view.tall) * innerHeight;
  canvas.width = Math.round(innerWidth * ratio), canvas.height = Math.round(innerHeight * ratio), pen.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function draw(): void {
  pen.clearRect(0, 0, innerWidth, innerHeight);
  const bean = (dx: number, dy: number, size: number): void => { const wide = BEAN.wide * unit * size, tall = BEAN.tall * unit * size; pen.drawImage(food, x + dx * unit - wide, y + dy * unit - tall, 2 * wide, 2 * tall); };
  // The first one lies where it will lie.
  if (!run && !depth && food.complete) bean(FIRST[0], -FIRST[1], 1);
  for (const { age, from } of beans) { const t = age / 0.5, near = 1 - t ** 1.6; bean(0.75 + 5.5 * near, from * near, 0.85 * clamp(1.6 - 1.2 * t)); }
  if (!me.complete || !me.naturalWidth) return;
  // The strips are put together on whole points first, where none lies over another, and then all of it is turned.
  const ratio = Math.min(2, devicePixelRatio), wide = Math.round(2 * looks.wide * unit * ratio), tall = Math.round(2.6 * looks.tall * unit * ratio), much = isCalm ? 0.2 : 1, edge = (i: number): number => Math.round((i * wide) / STRIPS);
  if (whole.width !== wide || whole.height !== tall) (whole.width = wide), (whole.height = tall);
  else strips.clearRect(0, 0, wide, tall);
  for (let i = 0; i < STRIPS; i++) {
    // From the nose to the tail it swings more and more, and the belly is wider after a meal.
    const s = clamp(0.86 - (i + 0.5) / STRIPS, 0, 1), off = much * 0.13 * unit * ratio * s * s * 1.6 * Math.sin(5.2 * time - 3.4 * s), high = (tall / 1.3) * (1 + swell * Math.max(0, 1 - Math.abs(s - 0.22) / 0.3)), from = (i * me.naturalWidth) / STRIPS;
    strips.drawImage(me, from, 0, me.naturalWidth / STRIPS, me.naturalHeight, edge(i), (tall - high) / 2 + off, edge(i + 1) - edge(i), high);
  }
  pen.save(), pen.translate(x, y), pen.rotate(turn), pen.drawImage(whole, -wide / ratio / 2, -tall / ratio / 2, wide / ratio, tall / ratio);
  pen.restore();
}

function say(text: string): void { trouble.querySelector("span")!.textContent = text, (trouble.hidden = !text), document.body.classList.toggle("stuck", !!text); }
function shows(part: number): void {
  if (part <= share) return;
  share = part, news = performance.now(), say(""), wake.setAttribute("aria-valuenow", String(Math.round(100 * share)));
  for (; given < Math.floor(BEANS * share + 1e-6); given++) beans.push({ age: -0.13 * beans.length, from: given % 2 ? 0.5 : -0.4 });
}
const seen = new PerformanceObserver((list) => { for (const { name } of list.getEntries()) if (/\/assets\/[^/]+\.js$/.test(name) && files < FILES) shows((SHARE * ++files) / FILES); });
seen.observe({ type: "resource", buffered: true });

function frame(now: number): void {
  if (isGone) return;
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now, time += dt;
  for (let i = beans.length - 1; i >= 0; i--) if ((beans[i]!.age += dt) > 0.5) beans.splice(i, 1), (speed += 2.6);
  // It swells and springs back.
  speed += (-420 * swell - 13 * speed) * dt, swell += speed * dt;
  const look = at && !isDone ? clamp(Math.atan2(at[1] - y, Math.max(unit, Math.abs(at[0] - x))), -0.22, 0.22) : 0;
  turn += (look - turn) * ease(dt, 0.12);
  draw();
  if (!isDone && now - news > LONG && trouble.hidden) say("Nothing has come for a while.");
}
const heard: readonly (readonly [string, (event: Event) => void])[] = [
  ["pointermove", (event) => { const { clientX, clientY, pointerType } = event as PointerEvent; if (pointerType !== "touch") at = [clientX, clientY]; }],
  ["pointerdown", (event) => { if (!(event.target instanceof Element && event.target.closest("a, button"))) isPressed = true; }],
  ["keydown", (event) => { if (["Space", "Enter"].includes((event as KeyboardEvent).code)) isPressed = true; }],
  ["resize", resize],
];
for (const [name, call] of heard) addEventListener(name, call);
/** A file that is missing says so at its script, and everything else as an error of the page. */
addEventListener("error", (event) => {
  if (isDone) return;
  if (event.target instanceof HTMLScriptElement) say(navigator.onLine ? "A part of the game did not arrive." : "There is no connection.");
  else if (event instanceof ErrorEvent) say(/WebGL|cannot draw/i.test(event.message) ? "This browser cannot draw the jelly: it needs WebGL 2." : "The game could not start.");
}, true);

window.loading = {
  at: (part) => shows(SHARE + (1 - SHARE) * part),
  done() {
    isDone = true, say(""), seen.disconnect(), (wake.style.transition = `opacity ${FADE}ms`), (wake.style.opacity = "0");
    for (const [name, call] of heard) if (name !== "resize") removeEventListener(name, call);
    setTimeout(() => ((isGone = true), wake.remove(), removeEventListener("resize", resize)), FADE + 40);
    return { at, isPressed };
  },
  fails: say,
};
resize(), requestAnimationFrame(frame);
