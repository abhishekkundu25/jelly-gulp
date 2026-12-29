import type { GameEvent, Kept as Run, Truth } from "../contract.ts";

const KEPT = "jelly-gulp";
interface Kept { best: number; /** How many runs were begun, and the one that was left. */ runs: number; run: Run | null; /** What somebody has done already, so nobody has to say it again. */ knows: string[] }
/** What the browser keeps. Without storage it is kept for as long as the page is open. */
export function load(): Kept {
  try { const kept = JSON.parse(localStorage.getItem(KEPT) ?? "{}") as Partial<Kept>; return { best: Number(kept.best) || 0, runs: Number(kept.runs) || 0, run: kept.run && Number(kept.run.width) > 0 ? kept.run : null, knows: Array.isArray(kept.knows) ? kept.knows : [] }; } catch { return { best: 0, runs: 0, run: null, knows: [] }; }
}
export function save(kept: Kept): void { try { localStorage.setItem(KEPT, JSON.stringify(kept)); } catch { /* It stays in the page. */ } }

/** So long, as one says it: 4.2 mm, 31 cm, 1.8 km. */
export function long(metres: number): string {
  const [by, unit] = metres < 0.01 ? [1000, "mm"] : metres < 1 ? [100, "cm"] : metres < 1000 ? [1, "m"] : [0.001, "km"], much = metres * by;
  return `${much < 9.95 ? much.toFixed(1) : Math.round(much).toLocaleString("en")} ${unit}`;
}

/** The few words over the sea: the line at the start, how large you are, your pearls, what to do in a belly, and the end. */
export function createSigns(page: HTMLElement, kept: Kept) {
  const make = (name: string, inside = ""): HTMLElement => { const one = document.createElement("div"); one.className = name, one.innerHTML = inside, page.append(one); return one; };
  const size = make("size"), pearls = make("pearls", "<i></i><i></i><i></i>"), say = make("say"), press = make("press", "<b>Press! Press!</b><u><i></i></u>"), end = make("end", "<b></b><p></p><span>Press to go again</span>"), bar = press.querySelector("i")!;
  make("first", kept.run ? `<h1>${long(kept.run.size)}</h1><p>Press to go on</p><button>New</button>` : "<h1>Jelly Gulp</h1><p>Eat what fits. Swallow the whale.</p>");
  make("pause", "<b>Press to go on</b>");
  page.classList.add("title");
  let text = "", left = 0, saying = 0, quiet = 0, hasTitle = true, shown = "";
  const tell = (what: string, seconds: number): void => { say.textContent = what, say.classList.add("on"), (saying = seconds); };
  const knows = (what: string): boolean => kept.knows.includes(what), learnt = (what: string): void => { if (!knows(what)) kept.knows.push(what), save(kept); };
  return {
    show(dt: number, truth: Truth, events: readonly GameEvent[]): void {
      const { phase, you, inside, creatures } = truth, state = `${phase}${inside ? " belly" : ""}`;
      if (state !== shown) page.dataset["phase"] = shown = state;
      // The line stands until the first meal, or until one has swum for a while.
      if (hasTitle && (truth.time > 5 || (phase !== "waiting" && !!kept.run) || events.some(({ kind }) => kind === "gulp"))) hasTitle = false, page.classList.remove("title");
      const now = long(truth.size);
      if (you.pearls !== left) pearls.dataset["left"] = String(left = you.pearls);
      if (now !== text) size.textContent = text = now;
      if (saying > 0 && (saying -= dt) <= 0) say.classList.remove("on");
      for (const event of events) {
        if (event.kind === "press") bar.style.transform = `scaleX(${event.part})`;
        else if (event.kind === "swallowed") (bar.style.transform = "scaleX(0)"), press.style.setProperty("--long", `${inside?.left ?? 3}s`);
        else if (event.kind === "sock" && event.state === "done") learnt("sock"), say.classList.remove("on");
        else if (event.kind === "ready") tell("Now swallow the whale. From behind.", 6);
        else if (event.kind === "pull") say.classList.remove("on");
        else if (event.kind === "start") say.classList.remove("on"), kept.runs++, save(kept);
        else if (event.kind === "over") {
          (end.querySelector("b")!.textContent = long(event.size)), (end.querySelector("p")!.textContent = event.isBest ? "Your largest so far" : `Best ${long(truth.best)}`);
          if (event.isBest) (kept.best = truth.best);
          (kept.run = null), save(kept);
        }
      }
      // Not in the first run, which shows it, and only until somebody has done it once.
      quiet -= dt;
      if (quiet <= 0 && kept.runs > 1 && phase === "running" && !inside && saying <= 0 && !knows("sock") && truth.time > 12 && creatures.some((one) => one.fit === "sock" && Math.hypot(one.x - you.x, one.y - you.y) < 6 * you.width)) tell("A golden tail? Swallow it from behind.", 4.5), (quiet = 25);
    },
  };
}
