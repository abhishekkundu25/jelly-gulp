import type { Colour, GameEvent, Glow, Rules, Scene, Truth } from "../contract.ts";
import type { Shown } from "../looks/draw.ts";
import type { Form } from "../looks/form.ts";
import { shapeOf, take } from "../looks/shapes.ts";
import { shownOf } from "./draw.ts";
import { FEAST, type Find } from "./find.ts";
import { load, save } from "./keep.ts";
import { LEVELS, LIST } from "./list.ts";
import { createShelf } from "./shelf.ts";
import { SWEETS } from "./sweets.ts";
import { createWatch } from "./watch.ts";

/**
 * The 24 finds (docs/finds.md): who is about in the level where one is, and the shelf with all of them. All of it is fetched after the first picture.
 * `meets` gives a shape to the chip.
 */
export function createFinds({ page, rules, isFirst, meets }: { readonly page: HTMLElement; readonly rules: Rules; readonly isFirst: boolean; readonly meets: (kind: string) => void }) {
  const kept = load(), here = new Map<string, Find>(), asked = new Set<string>(), ready = new Set<string>();
  /** What is still to be made, a shape at a time: one every few pictures, and more of them while one looks at the shelf. */
  const jobs: (() => void)[] = [], SELDOM = 5, MUCH = 5;
  let rests = 0;
  function give(kinds: Find["kinds"], done?: () => void): void {
    for (const [id, kind] of Object.entries(kinds)) {
      // Its form, its skin, and then the chip gets it: each is a job of its own, for slow processors.
      let form: Form | undefined;
      const goes = kind.pieces?.();
      take(id, { ...kind, make: () => form ?? kind.make() }), jobs.push(() => { if (!goes) return void (form = kind.make()); const next = () => { const { done, value } = goes.next(); if (done) form = value; else jobs.unshift(next); }; next(); }, () => (shapeOf(id), void (form = undefined)), () => meets(id));
    }
    if (done) jobs.push(done);
  }
  /** Fetches those of some levels. Without a net they are asked for again the next time. */
  const bring = (ids: readonly string[]): Promise<unknown> => Promise.all(LIST.filter(({ id, load }) => load && ids.includes(id) && !asked.has(id)).map(async ({ id, load }) => {
    asked.add(id);
    try { const { find } = await load!(); here.set(id, find), give(find.kinds, () => ready.add(id)); } catch { asked.delete(id); }
  }));
  const near = (depth: number): Promise<unknown> => bring(LIST.filter(({ level }) => level === depth % LEVELS || level === (depth + 1) % LEVELS).map(({ id }) => id));
  give(SWEETS);
  const watch = createWatch({ kept, rules, isFirst, get: (id) => (ready.has(id) ? here.get(id) : undefined), changed: () => save(kept) }), shelf = createShelf({ page, kept, get: (id) => (ready.has(id) ? here.get(id) : undefined), opens: () => void bring(LIST.map(({ id }) => id)), changed: () => save(kept) });
  let time = 0;
  void near(rules.truth.depth);
  return {
    kept, watch, shelf, near,
    step(dt: number, truth: Truth, events: readonly GameEvent[]): readonly GameEvent[] {
      time += dt;
      if (truth.phase !== "pulling" && jobs.length && --rests < 0) rests = SELDOM, jobs.shift()!();
      if (events.some(({ kind }) => kind === "start" || kind === "arrived")) void near(truth.depth);
      const told = watch.step(dt, truth, events), { dark } = truth;
      // In a dark sea a find is seen by its own light. The rules make that list anew in each step.
      if (dark && watch.now) for (const { x, y, size, much, light = SOFT } of watch.now.play.shines?.(time, watch.now.since) ?? []) (dark.glows as Glow[]).push({ of: "light", x, y, reach: 1.1 * size, much: Math.min(1, 1.9 * much), light });
      // The sprinkles of its moment have none of their own.
      if (dark && watch.now && watch.now.since >= 0) (dark.glows as Glow[]).push({ of: "light", x: truth.you.x, y: truth.you.y, reach: 4 * truth.you.width, much: 0.5 * Math.sin(Math.PI * Math.min(1, watch.now.since / FEAST)), light: SOFT });
      if (told.length) shelf.tells();
      return told;
    },
    /** What is drawn of them among all others. */
    get shown(): Partial<Shown> | undefined { return watch.now ? shownOf(watch.now, rules.truth, time) : undefined; },
    /** The shelf as one picture, instead of the sea. */
    scene(dt: number): Pick<Scene, "truth" | "instead" | "dt" | "events"> {
      for (const start = performance.now(); jobs.length && performance.now() - start < MUCH; ) jobs.shift()!();
      return shelf.scene(dt, rules.truth);
    },
  };
}
/** The light of a find that has no colour of its own. */
const SOFT: Colour = [1, 0.9, 0.75];
export type Finds = ReturnType<typeof createFinds>;
