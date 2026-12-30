import { loadSeas } from "../seas/index.ts";

/** What only later levels need: great shoals, roofs, leaps, ice, jets, currents, the dark and the last fight, and the seas themselves. It is fetched while one plays the first place, and whoever uses it asks first whether there is any of that. */
export const parts: { later: typeof import("./later.ts") | null } = { later: null };
export async function loadLater(): Promise<void> { const [later] = await Promise.all([import("./later.ts"), loadSeas()]); parts.later = later; }
