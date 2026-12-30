import { loadSeas } from "../seas/index.ts";

/** What only later levels need: great shoals, roofs, leaps, ice, jets, currents, the dark and the last fight, and the seas themselves; and what one sees of hunters, shoals and whoever is swallowed whole beside the rules. It is fetched while one plays the first place, and whoever uses it asks first whether there is any of that. */
export const parts: { later: typeof import("./later.ts") | null; hunted: typeof import("../body/hunted.ts") | null; whole: typeof import("../body/whole.ts") | null; shoals: typeof import("../looks/shoals.ts") | null } = { later: null, hunted: null, whole: null, shoals: null };
export async function loadLater(): Promise<void> { const [later, hunted, whole, shoals] = await Promise.all([import("./later.ts"), import("../body/hunted.ts"), import("../body/whole.ts"), import("../looks/shoals.ts"), loadSeas()]); Object.assign(parts, { later, hunted, whole, shoals }); }
