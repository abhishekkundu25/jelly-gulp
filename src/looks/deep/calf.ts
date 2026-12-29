import type { Kind } from "../shapes.ts";
import { whaleOf } from "./blue.ts";

/** A young whale, which swims beside the large ones. */
export const kind: Kind = { make: () => whaleOf(1, 40, 48), tall: 0.55, shows: 0.34, heart: [0.42, 0, 0.24] };
