import type { GameEvent, Truth } from "../contract.ts";
import { long, save, type Kept } from "./keep.ts";

/** The few words over the sea: the line at the start, how large you are, your pearls, what to do in a belly, and the end. */
export function createSigns(page: HTMLElement, kept: Kept) {
  const make = (name: string, inside = ""): HTMLElement => { const one = document.createElement("div"); one.className = name, one.innerHTML = inside, page.append(one); return one; };
  const size = make("size"), pearls = make("pearls", "<i></i><i></i><i></i>"), say = make("say"), dash = make("dash", "<i></i>"), press = make("press", "<b>Press! Press!</b><u><i></i></u>"), end = make("end", "<b></b><p></p><span>Press to go again</span>"), bar = press.querySelector("i")!;
  make("pause", "<b>Press to go on</b>");
  page.classList.add("title");
  let text = "", left = 0, saying = 0, quiet = 0, hasTitle = true, shown = "";
  const tell = (what: string, seconds: number): void => { say.textContent = what, say.classList.add("on"), (saying = seconds); };
  const knows = (what: string): boolean => kept.knows.includes(what), learnt = (what: string): void => { if (!knows(what)) kept.knows.push(what), save(kept); };
  let taught = 0;
  return {
    /** Somebody plays with fingers. The one that steers has come down so far to the right, 0 to 1: the button lies on the other side. */
    touched(at: number | null): void { page.classList.add("touch"), at !== null && (dash.dataset["side"] = at < 0.5 ? "right" : "left"); },
    show(dt: number, truth: Truth, events: readonly GameEvent[]): void {
      const { phase, you, inside, creatures } = truth, state = `${phase}${inside ? " belly" : ""}`;
      if (state !== shown) page.dataset["phase"] = shown = state;
      // The line stands until the first meal, or until one has swum for a while.
      if (hasTitle && ((phase !== "waiting" && (truth.since > 5 || !!kept.run)) || events.some(({ kind }) => kind === "gulp"))) hasTitle = false, page.classList.remove("title");
      // As large as one is: a dash makes one smaller. What counts at the end is the largest.
      const now = long(you.width * truth.unit);
      dash.classList.toggle("empty", you.breath < 0.08), dash.classList.toggle("on", you.dash > 0.1);
      if (you.pearls !== left) pearls.dataset["left"] = String(left = you.pearls);
      if (now !== text) size.textContent = text = now;
      if (saying > 0 && (saying -= dt) <= 0) say.classList.remove("on");
      for (const event of events) {
        if (event.kind === "press") bar.style.transform = `scaleX(${event.part})`;
        else if (event.kind === "swallowed") (bar.style.transform = "scaleX(0)"), press.style.setProperty("--long", `${inside?.left ?? 3}s`);
        else if (event.kind === "sock" && event.state === "done") learnt("sock"), say.classList.remove("on");
        else if (event.kind === "dash" && event.state === "begins") { if (taught > 0) say.classList.remove("on"); taught = 0, learnt("dash"); }
        // When it helps for the first time: somebody draws back to rush at you.
        else if (event.kind === "seen" && !knows("dash") && you.breath > 0.5 && !taught) taught = 1, tell(page.classList.contains("touch") ? "Second finger: dash" : "Hold to dash", 2);
        else if (event.kind === "ready") tell(`Now swallow the ${truth.sea.giant.name}. From behind.`, 6);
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
