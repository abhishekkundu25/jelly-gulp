import type { GameEvent, Truth } from "../contract.ts";
import { smooth } from "../core.ts";
import { nameOf } from "../looks/index.ts";
import { grovesIn } from "../seas/ground.ts";
import { solidsIn } from "../seas/stands.ts";
import { long, save, type Kept } from "./keep.ts";

/** What you have become stands so many seconds at most, and goes when you swim on. It fades for so long, so many of your widths above your middle, and is never higher on the page than this. */
const NAMED = 1.5, FOUND = 2.3, FADES = 0.3, ABOVE = 0.78, TOP = 112;

/** Whether a room of the wreck is so many of your widths away, or you are in it. */
const cabinAt = (truth: Truth, far: number): boolean => { const { you } = truth; return solidsIn(truth, you.x - 20, you.x + 20).some(({ kind, x, long, under }) => kind === "cabin" && long > 1 && you.y < under && Math.abs(x - you.x) < long + far * you.width); };
/** Whether one of a kind is that near in the picture, or one that hunts. */
const sees = ({ creatures, you, view }: Truth, kind: string, far: number, hunts = false): boolean => creatures.some((one) => one.kind === kind && (!hunts || one.fit !== "food") && Math.hypot(one.x - you.x, one.y - you.y) < far * you.width && Math.abs(one.x - view.x) < 0.45 * view.wide);
/** Whether a wall with caves is so many of your widths away, or you are in it. */
const wallAt = (truth: Truth, far: number): boolean => { const { you } = truth; return solidsIn(truth, you.x - 16, you.x + 16).some(({ kind, x, long }) => kind === "wall" && Math.abs(x - you.x) < long + far * you.width); };
/** At least one, and one of them is a minute. */
const minutes = (seconds: number): string => { const many = Math.max(1, Math.round(seconds / 60)); return `${many} ${many === 1 ? "minute" : "minutes"}`; };
/** How many of a great shoal are that near to you, in your widths. */
const among = ({ creatures, you, sea }: Truth, far: number): number => { const kinds = new Set(sea.places.flatMap(({ lives }) => lives.filter(({ habit }) => habit === "swarms").map(({ kind }) => kind))); return kinds.size ? creatures.filter(({ kind, x, y }) => kinds.has(kind) && Math.hypot(x - you.x, y - you.y) < far * you.width).length : 0; };
/** The few words over the sea: the line at the start, how large you are, your pearls, what to do in a belly, and the end. */
export function createSigns(page: HTMLElement, kept: Kept) {
  const make = (name: string, inside = ""): HTMLElement => { const one = document.createElement("div"); one.className = name, one.innerHTML = inside, page.append(one); return one; };
  const size = make("size"), pearls = make("pearls", "<i></i><i></i><i></i>"), say = make("say"), name = make("name"), dash = make("dash", "<i></i>"), press = make("press", "<b>Press! Press!</b><u><i></i></u>"), way = make("way", `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 9 26 20 15 31" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`), end = make("end", `<b></b><p></p><button class="on">Go on</button><button class="new">New</button>`), bar = press.querySelector("i")!;
  make("pause", "<b>Press to go on</b>");
  page.classList.add("title");
  let text = "", left = 0, quiet = 0, hasTitle = true, shown = "", points = false, named = -FADES, isHeld = false, /** A find that is over the water: its name stands below you then. */ isUnder = false;
  const knows = (what: string): boolean => kept.knows.includes(what), learnt = (what: string): void => { if (!knows(what)) kept.knows.push(what), save(kept); };
  /** One line at a time, and none while somebody draws back to rush at you: then it waits. `isNear`: beside your fish, and not at the bottom. */
  interface Line { readonly id: string; readonly text: string; readonly isNear?: boolean; left: number }
  let reach = 1, line: Line | null = null, isOn = false, hints = 0;
  const later: Line[] = [], heard = new Map<string, number>();
  const tell = (id: string, text: string, seconds: number, isNear = false): void => { if (line?.id !== id && !later.some((one) => one.id === id)) later.push({ id, text, left: seconds, isNear }), heard.set(id, (heard.get(id) ?? 0) + 1); };
  const over = (id: string): void => { if (line?.id === id) line = null; const at = later.findIndex((one) => one.id === id); if (at >= 0) later.splice(at, 1); };
  function lines(dt: number, { phase, inside, creatures, you, view }: Truth): void {
    const isFree = named <= -FADES && phase !== "over" && phase !== "rests" && phase !== "pulling" && !inside && !creatures.some(({ mood }) => mood === "winds" || mood === "rushes");
    if (isFree && !line) line = later.shift() ?? null;
    if (isFree && line && (line.left -= dt) <= 0) line = null;
    const shows = isFree && !!line;
    if (shows) {
      if (say.textContent !== line!.text) say.textContent = line!.text;
      say.classList.toggle("near", !!line!.isNear);
      // Under your fish, or over it when there is no room, and off its tail as well when it swims up or down.
      reach += (1.0 + 1.5 * Math.abs(Math.sin(you.pitch)) - reach) * Math.min(1, dt / 0.25);
      if (line!.isNear) { const y = (you.y - view.y) / view.tall, isLow = y < -0.22; say.style.transform = `translate(${(50 + 100 * Math.max(-0.22, Math.min(0.22, (you.x - view.x) / view.wide))).toFixed(2)}vw, ${(50 - 100 * (y + (isLow ? 0.2 + reach : -0.2 - reach) * (you.width / view.tall)) - (isLow ? 5 : -0.5)).toFixed(2)}vh) translateX(-50%)`; } else say.style.transform = "";
    }
    if (shows !== isOn) say.classList.toggle("on", (isOn = shows)), shows && hints++;
  }
  /** What only one level has: what to do with it is said the first time that it is near, until one has done it. */
  const ONLY: readonly { readonly id: string; readonly text: string; /** One may be there by chance: that counts only once it has been said. */ readonly isPlace?: boolean; isNear(truth: Truth): boolean; isDone(truth: Truth, events: readonly GameEvent[]): boolean }[] = [
    { id: "hide", isPlace: true, text: "Hide between the stems", isNear: (truth) => grovesIn(truth, truth.you.x - 7 * truth.you.width, truth.you.x + 7 * truth.you.width).length > 0, isDone: ({ shade, sea, place }) => shade > 0.7 && !!sea.places[place]!.ground.groves },
    { id: "lift", text: "Ride the bubbles up", isNear: ({ springs = [], you }) => springs.some(({ x }) => Math.abs(x - you.x) < 7 * you.width), isDone: (_, events) => events.some(({ kind }) => kind === "leap") },
    { id: "ice", text: "Rush up: the ice breaks", isNear: ({ creatures, you, view, cracks }) => !!cracks && creatures.some(({ kind, x, y }) => kind === "snowfin" && y > you.y + 0.6 * you.width && y > view.y + 0.3 * view.tall && Math.abs(x - you.x) < 5 * you.width), isDone: ({ cracks }) => !!cracks && [...cracks.values()].some((much) => much >= 1) },
    { id: "swarm", isPlace: true, text: "Hide in the shoal: swim calmly", isNear: (truth) => among(truth, 9) > 14 && among(truth, 4) < 8, isDone: (truth) => among(truth, 4) > 14 },
    { id: "room", isPlace: true, text: "Slip in through a window", isNear: (truth) => cabinAt(truth, 6) && !cabinAt(truth, 0), isDone: (truth) => cabinAt(truth, 0) },
    { id: "lure", text: "One light hangs on a rod: leave it", isNear: (truth) => sees(truth, "angler", 8, true), isDone: () => false },
    { id: "ride", text: "Let the current carry you", isNear: ({ currents = [], carried = 0 }) => currents.length > 0 && carried > 0.15, isDone: ({ carried = 0 }) => carried > 0.8 },
    { id: "ship", text: "Snap the ship from below", isNear: (truth) => sees(truth, "ship", 9), isDone: (_, events) => events.some((event) => event.kind === "gulp" && event.of === "ship") },
    { id: "cave", isPlace: true, text: "Caves are safe: slip in", isNear: (truth) => wallAt(truth, 5), isDone: (truth) => wallAt(truth, 0) },
  ];
  let calm = 0, isTested = false, bounced = 0;
  /** What somebody has not done yet is said once when it is calm and the thing itself is there. */
  function teaches(dt: number, truth: Truth, events: readonly GameEvent[]): void {
    const { phase, you, inside, creatures } = truth, near = (one: { readonly x: number; readonly y: number }): number => Math.hypot(one.x - you.x, one.y - you.y) / you.width, isHunted = creatures.some(({ mood }) => mood === "hunts" || mood === "winds" || mood === "rushes");
    quiet -= dt, calm = phase === "running" && !inside && !you.sockOf && !isHunted ? calm + dt : 0;
    for (const event of events) if (event.kind === "burst" || event.kind === "spat") isTested = true; else if (event.kind === "bump" && creatures.find(({ id }) => id === event.id)?.fit === "sock") bounced++;
    // Somebody has rushed past you.
    if (creatures.some(({ mood, id }) => mood === "sleepy" && id !== you.sockOf)) isTested = true;
    for (const { id, isDone, isPlace } of ONLY) if (!knows(id) && (!isPlace || heard.has(id)) && isDone(truth, events)) learnt(id), over(id);
    // The fight at the end has its own words, and nothing else is said there.
    if (calm < 0.8 || quiet > 0 || line || later.length || (truth.sea.isFight && truth.giant.state === "body")) return;
    if (truth.since > 4) for (const { id, text, isNear } of ONLY) if (!knows(id) && !heard.has(id) && isNear(truth)) return quiet = 8, tell(id, text, 5);
    // Once, and once more when one has only bounced off.
    const often = heard.get("tail") ?? 0;
    if (!knows("sock") && truth.time > 6 && (often < 1 || (often < 2 && bounced >= 3)) && creatures.some((one) => one.fit === "sock" && !one.bitten && one.id !== truth.giant.id && Math.abs(one.pitch) < 0.9 && near(one) < 6)) return bounced = 0, quiet = 5, tell("tail", "Golden tail: bite from behind", 6);
    const side = Math.sign(Math.cos(you.heading)) || 1;
    if (!knows("dash") && isTested && you.breath > 0.8 && (heard.get("dash") ?? 0) < 2 && !creatures.some((one) => one.fit !== "food" && near(one) < 5) && creatures.filter((one) => one.fit === "food" && !one.heldBy && near(one) < 9 && (one.x - you.x) * side > 0).length >= 3) quiet = 25, tell("dash", `${page.classList.contains("touch") ? "Second finger: dash" : "Hold to dash"}. It costs a little size.`, 6, true);
  }
  return {
    /** Whether a line has come up since one asked last. */
    get hasHint(): boolean { const has = hints > 0; hints = 0; return has; },
    /** Somebody plays with fingers. The one that steers has come down so far to the right, 0 to 1: the button lies on the other side. */
    touched(at: number | null): void { page.classList.add("touch"), at !== null && (dash.dataset["side"] = at < 0.5 ? "right" : "left"); },
    show(dt: number, truth: Truth, events: readonly GameEvent[]): void {
      const { phase, you, inside, creatures } = truth, state = `${phase}${inside ? " belly" : ""}`;
      if (state !== shown) page.dataset["phase"] = shown = state;
      // The line stands until the first meal, or until one has swum for a while.
      if (hasTitle && ((phase !== "waiting" && (truth.since > 5 || !!kept.run)) || events.some(({ kind }) => kind === "gulp"))) hasTitle = false, page.classList.remove("title");
      // The great fish waits for you, and a soft light at the edge shows where.
      const { giant, view } = truth, great = giant.state === "rests" && phase === "running" && !inside && !you.sockOf ? creatures.find(({ id }) => id === giant.id) : undefined, x = great ? (great.x - view.x) / (0.5 * view.wide) : 0, y = great ? (great.y - view.y) / (0.5 * view.tall) : 0, far = Math.max(Math.abs(x), Math.abs(y)), isAway = !!great && far > 1;
      if (isAway !== points) way.classList.toggle("on", (points = isAway));
      if (isAway) way.style.transform = `translate(${(50 + (44 * x) / far).toFixed(2)}vw, ${(50 - (42 * y) / far).toFixed(2)}vh) rotate(${Math.atan2(-y * view.tall, x * view.wide).toFixed(3)}rad)`;
      // As large as one really is: a dash makes one smaller, a stretch does not make one larger. What counts at the end is the largest.
      const now = long(truth.now);
      dash.classList.toggle("empty", you.breath < 0.08), dash.classList.toggle("on", you.dash > 0.1);
      if (you.pearls !== left) pearls.dataset["left"] = String(left = you.pearls);
      if (now !== text) size.textContent = text = now;
      if (named > -FADES) {
        if (named > 0 && !isHeld && phase === "running" && you.speed > you.width) named = 0;
        if ((named -= dt) <= 0) name.classList.remove("on");
        // Over your back, and never over your size and your pearls: at the very top it is beside you.
        const unit = innerHeight / view.tall, midX = innerWidth / 2 + (you.x - view.x) * unit, over = innerHeight / 2 - (you.y - view.y + (isHeld ? (isUnder ? -1.35 : 1.45) : ABOVE) * you.width) * unit - (isUnder ? -24 : 20), room = smooth(0, 0.6 * you.width * unit, TOP - over), aside = Math.sign(innerWidth / 2 - midX) || 1;
        name.style.transform = `translate(${(midX + room * aside * (1.6 * you.width * unit + 60)).toFixed(1)}px, ${Math.max(TOP, over).toFixed(1)}px) translate(-50%, -50%)`;
      }
      for (const event of events) {
        if (event.kind === "press") bar.style.transform = `scaleX(${event.part})`;
        else if (event.kind === "swallowed") (bar.style.transform = "scaleX(0)"), press.style.setProperty("--long", `${inside?.left ?? 3}s`);
        else if (event.kind === "sock" && event.state === "done") learnt("sock"), over("tail");
        else if (event.kind === "dash" && event.state === "begins") learnt("dash"), over("dash");
        // Gold is what one can bite. Said once, while it lies there for the first time.
        else if (event.kind === "arm" && event.state === "misses" && !knows("tip")) tell("tip", "Golden tip: bite it off", 2.4);
        else if (event.kind === "arm" && event.state === "bitten") learnt("tip"), over("tip");
        else if (event.kind === "ready") tell("great", `Now swallow the ${truth.sea.giant.name}. ${truth.sea.giant.way}.`, 6);
        // Its new name is the one line of that moment. The rest comes after it.
        else if (event.kind === "evolved") (name.textContent = nameOf(event.form)), name.classList.remove("find"), name.classList.add("on"), (named = NAMED), (isHeld = isUnder = false);
        // A find is named the same way, with how many there are by now, also while one swims.
        else if (event.kind === "find") { if (event.state === "found") (name.innerHTML = `${event.name}<small>${event.many} of 24</small>`), name.classList.add("on", "find"), (named = FOUND), (isHeld = true), (isUnder = event.y > truth.tall - 1.5); }
        else if (event.kind === "pull") line = null, later.length = 0;
        // The evolution speaks for itself. The very first time one line says what has happened.
        else if (event.kind === "evolve" && !knows("sea")) learnt("sea"), tell("sea", "You grow into a new sea", 5);
        else if (event.kind === "start") page.classList.remove("rests", "won"), end.querySelector(".on")!.textContent = "Go on", line = null, later.length = 0, isTested = false, kept.runs++, save(kept);
        else if (event.kind === "rests") {
          page.classList.add("rests"), page.classList.toggle("won", event.isWon);
          end.querySelector("b")!.textContent = event.isWon ? "King of the seas" : "To be continued", end.querySelector("p")!.textContent = event.isWon ? `${long(event.size)} in ${minutes(event.time)}` : `${long(event.size)} so far. Your run is kept.`, end.querySelector(".on")!.textContent = event.isWon ? "Swim on" : "Go on";
        }
        else if (event.kind === "over") {
          (end.querySelector("b")!.textContent = long(event.size)), (end.querySelector("p")!.textContent = event.isBest ? "Your largest so far" : `Best ${long(truth.best)}`);
          if (event.isBest) (kept.best = truth.best);
          save(kept);
        }
      }
      teaches(dt, truth, events), lines(dt, truth);
    },
  };
}
