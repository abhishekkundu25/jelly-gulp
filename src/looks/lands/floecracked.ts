import type { Kind } from "../shapes.ts";
import { floeOf } from "./floe.ts";

export const kind: Kind = { make: () => floeOf(true), tall: 1, shows: 0 };
