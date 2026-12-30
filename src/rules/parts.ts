import { loadSeas } from "../seas/index.ts";

/** What only later levels need: great shoals, roofs, ice, jets, currents, the dark and the last fight, and the seas themselves; and what one sees of hunters and shoals beside the rules. It is fetched while one plays the first place, and whoever uses it asks first whether there is any of that. */
export const parts: { later: typeof import("./later.ts") | null; hunted: typeof import("../body/hunted.ts") | null; shoals: typeof import("../looks/shoals.ts") | null } = { later: null, hunted: null, shoals: null };
export async function loadLater(): Promise<void> { const [later, hunted, shoals] = await Promise.all([import("./later.ts"), import("../body/hunted.ts"), import("../looks/shoals.ts"), loadSeas()]); Object.assign(parts, { later, hunted, shoals }); }
