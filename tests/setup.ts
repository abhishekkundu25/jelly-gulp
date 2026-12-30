import { loadLater } from "../src/rules/parts.ts";

// All levels are there in the tests. On the page the later ones come after the start.
await loadLater();
