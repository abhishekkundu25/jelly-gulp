/** Seconds until a file that has not come is asked for again. */
const AGAIN = [1, 2, 4, 8, 15] as const;
/** Whether another version of the game is online by now: then what this page still needs is gone, and only loading it again helps. */
export const online = { isNewer: false };
let looking: Promise<void> | null = null;
/** The first file of a page has another name in each version. */
async function look(): Promise<void> {
  const own = document.querySelector<HTMLScriptElement>("script[src]")!.src.split("/").pop()!, answer = await fetch("./index.html", { cache: "no-cache" });
  if (answer.ok && !(await answer.text()).includes(own)) online.isNewer = true;
}
/** Fetches what is needed later, and asks again until it is there: a line may break for a moment, and a net that comes back is noticed at once. */
export async function until<T>(load: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await load(); } catch {
      await (looking ??= look().catch(() => { /* No net, or no page. */ }).finally(() => (looking = null)));
      await new Promise<void>((done) => { setTimeout(done, 1000 * AGAIN[Math.min(i, AGAIN.length - 1)]!), globalThis.addEventListener?.("online", () => done(), { once: true }); });
    }
  }
}
