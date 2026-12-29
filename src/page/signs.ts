import type { GameEvent, Truth } from "../contract.ts";
import { nameOf } from "../looks/index.ts";
import { long, save, type Kept } from "./keep.ts";

/** The few words over the sea: the line at the start, how large you are, your pearls, what to do in a belly, and the end. */
export function createSigns(page: HTMLElement, kept: Kept) {
  const make = (name: string, inside = ""): HTMLElement => { const one = document.createElement("div"); one.className = name, one.innerHTML = inside, page.append(one); return one; };
  const size = make("size"), pearls = make("pearls", "<i></i><i></i><i></i>"), say = make("say"), press = make("press", "<b>Press! Press!</b><u><i></i></u>"), end = make("end", "<b></b><p></p><span>Press to go again</span>"), bar = press.querySelector("i")!;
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
      if (hasTitle && ((phase !== "waiting" && (truth.since > 5 || !!kept.run)) || events.some(({ kind }) => kind === "gulp"))) hasTitle = false, page.classList.remove("title");
      const now = long(truth.size);
      if (you.pearls !== left) pearls.dataset["left"] = String(left = you.pearls);
      if (now !== text) size.textContent = text = now;
      if (saying > 0 && (saying -= dt) <= 0) say.classList.remove("on");
      for (const event of events) {
        if (event.kind === "press") bar.style.transform = `scaleX(${event.part})`;
        else if (event.kind === "swallowed") (bar.style.transform = "scaleX(0)"), press.style.setProperty("--long", `${inside?.left ?? 3}s`);
        else if (event.kind === "sock" && event.state === "done") learnt("sock"), say.classList.remove("on");
        else if (event.kind === "ready") tell("Now swallow the whale. From behind.", 6);
        else if (event.kind === "evolved") tell(nameOf(event.form), 3.2);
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
