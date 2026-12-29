import type { Scene, Sea, SeaLook, Truth } from "../contract.ts";
import { ease, mix, smooth } from "../core.ts";
import { SIGNS, type Drawn, type Patch, type Shown } from "../looks/draw.ts";
import { lookOf } from "../looks/shapes.ts";
import { LANDS } from "../seas/lands.ts";
import { drawn, lit } from "./draw.ts";
import type { Find } from "./find.ts";
import type { Finds } from "./keep.ts";
import { LIST, type Entry } from "./list.ts";
import css from "./shelf.css?inline";
import { BOARD } from "./sweets.ts";

/** Quiet water in the morning, the same in every level, so that what stands here is always seen as well as the last time. */
const LOOK: SeaLook = { ...LANDS.coral, water: [[0.26, 0.62, 0.74], [0.12, 0.48, 0.66], [0.05, 0.31, 0.52]], light: [0.92, 0.92, 0.86], beams: 1.1, rise: 0, stands: [] };
/** The picture is so many units high here, far from the ground and from the surface. */
const TALL = 10, HIGH = 60;
/** Points of the page above and below the shelf, for the words, and how much of its cell a thing has. */
const ABOVE = 92, BELOW = 112, MOST = 210;
/** Seconds between two new ones that come onto the shelf. */
const EACH = 0.55, FALLS = 0.9;
interface Cell { readonly x: number; readonly y: number; readonly size: number }

/** So many columns that the cells are as large as can be, two for each level side by side. */
export function layOut(width: number, height: number): { readonly columns: number; readonly cells: readonly Cell[]; readonly wide: number; readonly high: number; readonly bottom: number } {
  const isFlat = height < 520, above = isFlat ? 62 : ABOVE, below = isFlat ? 70 : BELOW, side = width < 600 ? 10 : 28, of = (columns: number) => { const rows = 24 / columns, wide = Math.min(MOST * 1.12, (width - 2 * side) / columns), high = Math.min(MOST, (height - above - below) / rows); return { columns, rows, wide: Math.min(wide, 1.35 * high), high: Math.min(high, 1.25 * wide) }; };
  const best = [4, 6, 8, 12].map(of).reduce((a, b) => (Math.min(b.wide / 1.12, b.high) > Math.min(a.wide / 1.12, a.high) * 1.02 ? b : a)), { columns, rows, wide, high } = best, top = above + 0.5 * (height - above - below - rows * high), left = 0.5 * (width - columns * wide);
  return { columns, wide, high, bottom: top + rows * high, cells: LIST.map((_, i) => ({ x: left + ((i % columns) + 0.5) * wide, y: top + (Math.floor(i / columns) + 0.5) * high, size: Math.min(0.66 * high, 0.66 * wide) })) };
}

/** A shelf of clear jelly in the sea, with what one has found on it, small and alive, and the shadows of the others. */
export function createShelf({ page, kept, get, opens, changed }: { readonly page: HTMLElement; readonly kept: Finds; readonly get: (id: string) => Find | undefined; readonly opens: () => void; readonly changed: () => void }) {
  const style = document.createElement("style"), sign = document.createElement("button"), root = document.createElement("div"), scene = document.getElementById("scene") as HTMLCanvasElement;
  style.textContent = css, document.head.append(style), sign.type = "button", sign.className = "finds", page.append(sign);
  root.id = "shelf", root.hidden = true, root.setAttribute("role", "dialog"), root.setAttribute("aria-label", "Finds");
  root.innerHTML = `<header><h2>Finds</h2><p></p></header><div class="says" aria-live="polite"><b></b><span></span></div>`;
  const back = document.createElement("button");
  back.type = "button", back.className = "back", back.setAttribute("aria-label", "Back"), back.innerHTML = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>`;
  const ones = LIST.map((_, i) => { const one = document.createElement("button"); one.type = "button", one.className = "one", one.addEventListener("click", () => choose(i, true)), one.addEventListener("pointerenter", ({ pointerType }) => pointerType === "mouse" && choose(i)), one.addEventListener("focus", () => choose(i)); return one; });
  root.append(...ones, back), document.body.append(root);
  let isOpen = false, wants = false, time = 0, chosen = 0, lay = layOut(innerWidth, innerHeight), fresh: string[] = [], hops = 9;
  /** How far each cell is lifted as the chosen one, and the first second in which its thing could be drawn. */
  const lifts = LIST.map(() => 0), since = LIST.map(() => -1);
  const isFound = ({ id }: Entry): boolean => kept.found.includes(id), isKnown = ({ level }: Entry): boolean => level <= kept.deep;
  function tells(): void {
    const many = kept.fresh.length;
    sign.innerHTML = `<i></i><i></i>${many ? `<em>${many} new</em>` : ""}<span>Finds ${kept.found.length} of ${LIST.length}</span>`;
    // The very first time one does not know yet what that would be.
    sign.hidden = kept.deep < 0;
  }
  function words(): void {
    const entry = LIST[chosen]!, [name, hint] = isFound(entry) ? [entry.name, `Level ${entry.level + 1}`] : isKnown(entry) ? ["Not found yet", entry.hint] : [`Level ${entry.level + 1}`, "You have not been there yet."];
    root.querySelector(".says b")!.textContent = name, root.querySelector(".says span")!.textContent = hint;
  }
  function choose(i: number, isTouched = false): void { if (isTouched || i !== chosen) hops = 0; if (i !== chosen) chosen = i, words(); }
  function size(): void {
    lay = layOut(innerWidth, innerHeight);
    for (const [i, one] of ones.entries()) { const { x, y } = lay.cells[i]!, entry = LIST[i]!; Object.assign(one.style, { left: `${x - 0.5 * lay.wide}px`, top: `${y - 0.5 * lay.high}px`, width: `${lay.wide}px`, height: `${lay.high}px` }), one.setAttribute("aria-label", isFound(entry) ? entry.name : isKnown(entry) ? `Not found yet. ${entry.hint}` : `Level ${entry.level + 1}. You have not been there yet.`); }
    (root.querySelector(".says") as HTMLElement).style.top = `${Math.min(innerHeight - 78, lay.bottom + 12)}px`;
  }
  /** What was in the picture until now stays over it for a moment and goes. */
  function fades(): void {
    const was = document.createElement("canvas");
    was.className = "was", was.width = Math.ceil(scene.width / 2), was.height = Math.ceil(scene.height / 2), was.getContext("2d")!.drawImage(scene, 0, 0, was.width, was.height), scene.after(was), setTimeout(() => was.remove(), 400);
  }
  function open(isOn: boolean): void {
    if (isOn === wants) return;
    wants = isOn;
    if (!isOn) return;
    opens(), time = 0, since.fill(-1), lifts.fill(0), fresh = [...kept.fresh], hops = 9;
    const newest = LIST.findIndex(({ id }) => id === fresh[0]), missing = LIST.findIndex((entry) => isKnown(entry) && !isFound(entry));
    chosen = newest >= 0 ? newest : missing >= 0 ? missing : 0;
    root.querySelector("header p")!.textContent = `${kept.found.length} of ${LIST.length}`, size(), words(), (root.hidden = false), (page.style.visibility = "hidden"), sign.blur();
    if (kept.fresh.length) kept.fresh.length = 0, changed(), tells();
  }
  // All that is touched here means nothing to the game behind it.
  const stop = (event: Event): void => event.stopPropagation();
  for (const one of [root, sign]) for (const name of ["pointerdown", "pointerup", "click"]) one.addEventListener(name, stop);
  sign.addEventListener("click", () => open(true)), back.addEventListener("click", () => open(false)), root.addEventListener("click", ({ target }) => target === root && open(false)), addEventListener("resize", () => wants && size());
  sign.addEventListener("keydown", (event) => { if (event.code === "Space" || event.code === "Enter") stop(event); });
  const canOpen = (): boolean => !sign.hidden && (page.classList.contains("paused") || ["waiting", "over", "rests"].includes(page.dataset["phase"] ?? ""));
  addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (!wants) return void (event.code === "KeyF" && !event.repeat && canOpen() && open(true));
    event.stopImmediatePropagation();
    const { columns } = lay, step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns, KeyD: 1, KeyA: -1, KeyS: columns, KeyW: -columns }[event.code];
    if (step) event.preventDefault(), chosen + step >= 0 && chosen + step < LIST.length && choose(chosen + step);
    else if (event.code === "Escape" || event.code === "KeyF" || event.code === "KeyP") event.repeat || open(false);
    else if ((event.code === "Enter" || event.code === "Space") && document.activeElement !== back) event.preventDefault(), choose(chosen, true);
  }, { capture: true });

  /** What is drawn: boards, and on them each thing in its cell. */
  function shown(dt: number): Shown {
    const unit = TALL / innerHeight, at = ({ x, y }: Cell): readonly [number, number] => [(x - 0.5 * innerWidth) * unit, (0.5 * innerHeight - y) * unit], stones: Drawn[] = [], far: Drawn[] = [], all: Drawn[] = [], patches: Patch[] = [], board = lookOf("board"), bubble = lookOf("bubble"), none = { x: 0, y: 0 };
    for (let i = 0; i < LIST.length; i += 2) {
      const [x, y] = at(lay.cells[i]!), high = (1.88 * lay.wide * unit) / BOARD;
      if (board !== "gummy") stones.push({ ...drawn({ kind: "board", x: x + 0.5 * lay.wide * unit, y: y - 0.36 * lay.high * unit, width: high, isFirm: true, dye: [0.80, 0.94, 1] }, none) });
    }
    for (const [i, entry] of LIST.entries()) {
      const cell = lay.cells[i]!, [x, y] = at(cell), find = get(entry.id), large = cell.size * unit, own = time + 1.7 * i;
      lifts[i] = lifts[i]! + (Number(i === chosen) - lifts[i]!) * ease(dt, 0.09);
      const lift = lifts[i]!;
      if (!isKnown(entry) || !find) { if (bubble !== "gummy") all.push(drawn({ kind: "bubble", x: x + 0.05 * large * Math.sin(0.7 * own), y: y - 0.02 * large + 0.06 * large * Math.sin(1.1 * own), width: large * (0.46 + 0.05 * lift), isFirm: true }, none)); continue; }
      if (since[i]! < 0) since[i] = time;
      const n = fresh.indexOf(entry.id), here = isFound(entry), after = time - (n >= 0 ? 0.7 + n * EACH : since[i]!), comes = smooth(0, n >= 0 ? FALLS : 0.35, after), hop = i === chosen && here ? 0.16 * Math.abs(Math.sin(Math.min(1, hops / 0.8) * 2 * Math.PI)) * (1 - Math.min(1, hops / 0.8)) : 0;
      if (after <= 0) continue;
      const by = large * (1 + 0.14 * lift) * (n >= 0 ? 1 : 0.6 + 0.4 * comes), up = y + (n >= 0 ? (1 - comes) * 1.4 * large + 0.10 * large * Math.sin(Math.PI * comes) : 0) + hop * large;
      for (const one of find.sits(here ? own : 0.6)) {
        const is = drawn({ ...one, x: x + by * one.x, y: up + by * one.y, width: by * one.width * (n >= 0 ? smooth(0, 0.3, comes) : 1) }, none);
        if (here) all.push(is);
        // Its shadow in the water: one sees what it is like, and no more.
        else far.push({ ...is, ...SIGNS.none, heart: [0, 0, 0], far: mix(0.34, 0.12, lift), seed: -1, ...(one.isFirm ? {} : { seed: 0.37 }) });
      }
      const glad = n >= 0 ? Math.exp(-((after - FALLS) ** 2) * 2.5) : 0;
      if (here) patches.push(lit({ x, y, size: 1.7 * large, much: 0.10 + 0.22 * lift + 0.9 * glad }, none));
    }
    return { far, stones, all, flashes: { patches, still: 0 } };
  }
  tells();
  return {
    tells, open, layOut,
    get isOpen() { return isOpen; },
    /** What has been asked for: the picture that stands now is kept for a moment, so it is asked with each one. */
    turns(): boolean { if (wants !== isOpen) { fades(), (isOpen = wants); if (!isOpen) (root.hidden = true), (page.style.visibility = ""); } return isOpen; },
    scene(dt: number, truth: Truth): Pick<Scene, "truth" | "instead" | "dt" | "events"> {
      time += dt, hops += dt;
      const view = { x: truth.view.x, y: HIGH, wide: (TALL * innerWidth) / innerHeight, tall: TALL }, sea: Sea = (is ??= { ...truth.sea, id: "shelf", look: LOOK, places: [{ ...truth.sea.places[0]!, look: LOOK }] });
      return { dt, events: [], instead: shown(dt), truth: { ...truth, view, sea, next: null, pull: 1, place: 0, borders: [], tall: 2 * HIGH, inside: null, creatures: [], trail: [], springs: [], juice: null, shade: 0 } };
    },
  };
}
let is: Sea | undefined;
export type Shelf = ReturnType<typeof createShelf>;
