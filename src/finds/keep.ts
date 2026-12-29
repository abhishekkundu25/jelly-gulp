import type { Entry } from "./list.ts";

const KEPT = "jelly-gulp.finds";
/** What the browser keeps of the finds, beyond all runs. */
export interface Finds {
  /** In the order in which they were found, and those of them that have not been seen on the shelf yet. */
  readonly found: string[]; readonly fresh: string[];
  /** In how many levels since it was last seen each one that has never been found did not show itself. */
  readonly waits: Record<string, number>;
  /** The deepest level one has been to, from 0 on, -1 before the first run. */
  deep: number;
  /** Who comes in the level where one is just now: the same ones however often it is begun again. */
  visit: { readonly of: number; readonly ids: readonly string[] };
}
const words = (all: unknown): string[] => (Array.isArray(all) ? all.filter((one) => typeof one === "string") : []);
export function read(text: string | null): Finds {
  let kept: Partial<Finds> = {};
  try { kept = (JSON.parse(text ?? "{}") as Partial<Finds> | null) ?? {}; } catch { /* Then as if there were none. */ }
  return { found: [...new Set(words(kept.found))], fresh: words(kept.fresh), waits: { ...kept.waits }, deep: Number(kept.deep ?? -1), visit: { of: Number(kept.visit?.of ?? -1), ids: words(kept.visit?.ids) } };
}
export const load = (): Finds => { try { return read(localStorage.getItem(KEPT)); } catch { return read(null); } };
export const save = (finds: Finds): void => { try { localStorage.setItem(KEPT, JSON.stringify(finds)); } catch { /* It stays in the page. */ } };

/**
 * How likely one is to come in a level: about 1 in 3. Rather one that has never been found, and more so each time that it did not come, so that nobody waits
 * for ever for the last ones. Whoever has found only a few meets more of them (`easeOf`).
 */
export const CHANCE = { again: 0.22, first: 0.30, more: 0.12, most: 0.8, eased: 0.18 } as const;
/** The first finds of a life teach that there are any, without a word: so far, 1 to 0, it is made easy for somebody. Whole for the first three, and from the seventh on no more. */
export const easeOf = ({ found }: Pick<Finds, "found">): number => Math.max(0, Math.min(1, (6 - found.length) / 4));
export const chanceOf = ({ found, waits }: Finds, id: string): number =>
  found.includes(id) ? CHANCE.again : Math.min(CHANCE.most, CHANCE.first + CHANCE.eased * easeOf({ found }) + CHANCE.more * (waits[id] ?? 0));
/** Who of these comes in this visit of a level, `of` its seed. Writes it down, so that going on or beginning the level again changes nothing. */
export function meets(finds: Finds, of: number, all: readonly Entry[], random: () => number): readonly string[] {
  if (finds.visit.of === of) return finds.visit.ids;
  const ids = all.filter(({ id }) => random() < chanceOf(finds, id)).map(({ id }) => id);
  for (const { id } of all) if (!finds.found.includes(id)) finds.waits[id] = (finds.waits[id] ?? 0) + 1;
  finds.visit = { of, ids };
  return ids;
}
/** One visit of a level in one run. */
export const visitOf = (seed: number, depth: number): number => seed + 131 * depth;
