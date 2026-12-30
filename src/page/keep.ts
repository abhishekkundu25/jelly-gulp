import type { Kept as Run } from "../contract.ts";

const KEPT = "jelly-gulp";
/** When the scale of the game changes, a size that was kept before means nothing any more: those runs begin anew. */
const SCALE = 2;
export interface Kept { best: number; /** How many runs were begun, and the one that was left. */ runs: number; run: Run | null; /** What somebody has done already, so nobody has to say it again. */ knows: string[]; /** How it looks where that run goes on, for the loading screen: the colours of its water, how much of the picture you are there, how high the water stands, and what you have become. */ wakes?: Wakes | null }
export interface Wakes { readonly water?: readonly string[] | undefined; readonly start: number; readonly tall: number; readonly form: number }
/** What the browser keeps. Without storage it is kept for as long as the page is open. */
export function load(): Kept {
  try { const kept = JSON.parse(localStorage.getItem(KEPT) ?? "{}") as Partial<Kept & { scale: number }>, isSame = kept.scale === SCALE; return { best: (isSame && Number(kept.best)) || 0, runs: Number(kept.runs) || 0, run: isSame && kept.run && Number(kept.run.width) > 0 ? kept.run : null, knows: Array.isArray(kept.knows) ? kept.knows : [], wakes: (isSame && kept.wakes) || null }; } catch { return { best: 0, runs: 0, run: null, knows: [] }; }
}
export function save(kept: Kept): void { try { localStorage.setItem(KEPT, JSON.stringify({ ...kept, scale: SCALE })); } catch { /* It stays in the page. */ } }

/** So long, as one says it: 4.2 mm, 31 cm, 1.8 km. The browser's own way to write numbers takes a whole picture on a phone when it is asked for the first time, in the middle of play. */
export function long(metres: number): string {
  const [by, unit] = metres < 0.01 ? [1000, "mm"] : metres < 1 ? [100, "cm"] : metres < 1000 ? [1, "m"] : [0.001, "km"], much = metres * by;
  return `${much < 9.95 ? much.toFixed(1) : String(Math.round(much)).replace(/\B(?=(\d{3})+$)/g, ",")} ${unit}`;
}
/** What stands over the sea before a run: the name and the line, or the run that was left. */
export const firstWords = (run: Run | null): string => (run ? `<h1>${long(run.size)}</h1><p>Press to go on</p><button class="new">New</button>` : "<h1>Jelly Gulp</h1><p>Eat small. Grow big. Swallow the whale.</p>");
