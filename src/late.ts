/** Seconds until a file that has not come is asked for again. */
const AGAIN = [1, 2, 4, 8, 15] as const;
/** Fetches what is needed later, and asks again until it is there: a line may break for a moment, and a net that comes back is noticed at once. */
export async function until<T>(load: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await load(); } catch {
      await new Promise<void>((done) => { setTimeout(done, 1000 * AGAIN[Math.min(i, AGAIN.length - 1)]!), globalThis.addEventListener?.("online", () => done(), { once: true }); });
    }
  }
}
