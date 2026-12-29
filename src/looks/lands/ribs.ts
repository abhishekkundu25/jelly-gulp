import type { Kind } from "../shapes.ts";
import { wreck } from "./wreck.ts";

/** The ship as one sees it from inside, far away: only its boards, its ribs and its windows. */
export const kind: Kind = { make: () => wreck(false), tall: 1, shows: 0 };
