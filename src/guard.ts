/** What has failed once: that is told, and not again with each picture. */
const told = new Set<string>();
export function blames(what: string, error: unknown): void { if (!told.has(what)) told.add(what), console.error(`Failed: ${what}`, error); }
/** One part of the game, whose fault never stops all others: then it gives `instead`, and the game goes on. */
export function guarded<T>(what: string, call: () => T, instead: T): T { try { return call(); } catch (error) { return blames(what, error), instead; } }
