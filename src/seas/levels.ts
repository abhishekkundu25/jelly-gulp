import type { Sea } from "../contract.ts";
import { LANDS } from "./lands.ts";
import { food, pair, sea, first, second } from "./place.ts";

// The levels from the fourth on. What else swims in them walks on from the ones before (hands-on.ts). Who is new and what only this level has: docs/levels.md.

/** Grape soda in the last light: columns of bubbles lift one, jets throw one out of the water, and there hang sweets in the air. */
const sodaSprings = sea("soda-springs", "Soda Springs", pair(
  { id: "terraces", tall: 16, fears: "newt", lives: [food("pearl", 0.52, [5, 8], { habit: "drifts", flees: 0.15 }), food("ring", 0.62, [3, 5]), food("pearl", 0.52, [3, 3], { habit: "hangs" }), first("newt", ["pearl"], { half: 1.3 })] },
  { id: "springs", tall: 20, fears: "pike", lives: [food("bottle", 0.80, [3, 5], { flees: 0.55 }), food("ring", 0.62, [3, 3], { habit: "hangs" }), second("pike", ["ring", "bottle"], { half: 1.7, thick: 0.28 })], look: LANDS.well }, "croc"),
  { kind: "croc", name: "crocodile", half: 2.3 }, LANDS.soda, { springs: { apart: 17, jets: 0.45 }, isOpen: true });

/** Under a roof of clear ice. */
const sugarIce = sea("sugar-ice", "Sugar Ice", pair(
  { id: "floe", tall: 13, fears: "seal", lives: [food("snowfin", 0.52, [6, 9], { half: 0.92 }), food("snowfin", 0.52, [4, 6], { habit: "hangs", half: 0.92 }), first("seal", ["snowfin"], { half: 1.35 })] },
  { id: "ice cave", tall: 15, calm: 2, fears: "frostback", lives: [food("snowfin", 0.60, [6, 9], { half: 0.92 }), food("snowfin", 0.60, [4, 6], { habit: "hangs", half: 0.92 }), second("frostback", ["seal", "snowfin"], { half: 1.4 })], look: LANDS.icecave }, "narwhal"),
  { kind: "narwhal", name: "narwhal", half: 1.65 }, LANDS.ice);

/** A ship of gingerbread, with rooms for the small. */
const theWreck = sea("the-wreck", "The Wreck", pair(
  { id: "deck", tall: 18, fears: "octopus", lives: [food("coin", 0.52, [4, 7], { half: 0.53 }), first("octopus", ["coin"], { half: 0.5 })] },
  { id: "hold", tall: 12.5, calm: 2, fears: "moray", lives: [food("coin", 0.60, [4, 7], { half: 0.53 }), second("moray", ["octopus", "coin"], { half: 2.2, thick: 0.24 })], look: LANDS.hold }, "manta"),
  { kind: "manta", name: "manta", half: 0.95 }, LANDS.wreck);

/** No ground anywhere: blue on all sides, and shoals so great that one can hide in them. */
const openBlue = sea("open-blue", "The Open Blue", pair(
  { id: "sunlit", feeds: 0.29, tall: 24, fears: "sailfish", lives: [food("flyer", 0.45, [5, 7]), food("flyer", 0.45, [30, 30], { habit: "swarms" }), first("sailfish", ["flyer"], { half: 1.2 })] },
  { id: "wide", calm: 2, feeds: 0.35, tall: 20, fears: "hammerhead", lives: [food("flyer", 0.62, [5, 7]), food("flyer", 0.55, [30, 30], { habit: "swarms" }), second("hammerhead", ["sailfish", "flyer"], { half: 1.7, thick: 0.30 })], look: LANDS.bluedeep }, "lochie"),
  { kind: "lochie", name: "lake monster", half: 1.9 }, LANDS.blue, { isOpen: true });

/** Night. Only what glows is seen. */
const midnight = sea("midnight", "Midnight", pair(
  { id: "dusk", feeds: 0.37, tall: 20, fears: "angler", lives: [food("lantern", 0.50, [7, 10], { habit: "drifts", flees: 0.1, half: 0.6 }), first("angler", ["lantern"], { half: 0.6, habit: "lures", blows: 1.36 })] },
  { id: "night", calm: 2, feeds: 0.44, tall: 18, fears: "ribbon", lives: [food("lantern", 0.70, [6, 9], { habit: "drifts", flees: 0.15, half: 0.6 }), second("ribbon", ["angler"], { half: 2.5, thick: 0.3 })], look: LANDS.moonwell }, "sunfish"),
  { kind: "sunfish", name: "sunfish", half: 0.85 }, LANDS.midnight, { dark: 0.9 });

/** Currents that carry one, and a song from far away. */
const whaleRoad = sea("whale-road", "The Whale Road", pair(
  { id: "coast", feeds: 0.34, tall: 22, fears: "queen", lives: [food("tuna", 0.55, [6, 9], { half: 1.4 }), first("queen", ["tuna"], { half: 1.1, blows: 1.36 })] },
  { id: "road", calm: 2, feeds: 0.39, tall: 26, fears: "orca", lives: [food("tuna", 0.72, [6, 9], { half: 1.4 }), second("orca", ["queen", "tuna"], { half: 1.15 })], look: LANDS.strait }, "blue"),
  { kind: "blue", name: "whale", half: 2.1 }, LANDS.road, { currents: true });

/** The high sea in the evening: ships above, whales all about. */
const greatDeep = sea("great-deep", "The Great Deep", pair(
  { id: "swell", feeds: 0.38, tall: 22, fears: "squid", lives: [food("ship", 0.62, [1, 2], { habit: "floats", flees: 0 }), food("calf", 0.70, [2, 3]), first("squid", ["calf"], { half: 2.0, blows: 1.36 })] },
  { id: "deep", calm: 2, feeds: 0.40, tall: 26, fears: "ancient", lives: [food("submarine", 0.85, [1, 2], { habit: "patrols", flees: 0.2 }), second("ancient", ["calf", "squid"], { half: 1.1 })], look: LANDS.abyss }, "serpent"),
  { kind: "serpent", name: "sea serpent", half: 1.7 }, LANDS.deep, { isOpen: true });

/** Between two walls, with caves in them and lamps in the black. */
const darkTrench = sea("dark-trench", "The Dark Trench", pair(
  { id: "ledge", feeds: 0.42, tall: 18, fears: "nautilus", lives: [food("glowworm", 0.52, [5, 6], { habit: "hangs", half: 0.9 }), food("glowworm", 0.52, [4, 6], { habit: "drifts", flees: 0.1, half: 0.9 }), first("nautilus", ["glowworm"], { half: 0.7, blows: 1.36 })] },
  { id: "abyss", calm: 2, feeds: 0.50, tall: 18, fears: "dragon", lives: [food("glowworm", 0.66, [5, 6], { habit: "hangs", half: 0.9 }), food("glowworm", 0.72, [4, 6], { habit: "drifts", flees: 0.1, half: 0.9 }), second("dragon", ["nautilus"], { half: 1.8, thick: 0.3 })], look: LANDS.cave }, "giantsquid"),
  { kind: "giantsquid", name: "great squid", half: 2.0 }, LANDS.trench, { dark: 0.6 });

/** Storm over the last sea. First one eats, whales and serpents, and it is only a shadow far away. In its eye it fights (src/rules/kraken.ts): there nobody else hunts you. */
const theKraken = sea("the-kraken", "The Kraken", pair(
  { id: "storm", feeds: 0.42, tall: 22, lives: [food("calf", 0.54, [3, 5]), food("calf", 0.68, [2, 3], { habit: "glides" })] },
  { id: "eye", feeds: 0.50, tall: 24, lives: [food("calf", 0.72, [3, 5]), food("calf", 0.95, [2, 3], { habit: "glides" })], look: LANDS.eye }, "kraken"),
  { kind: "kraken", name: "kraken", half: 0.9 }, LANDS.storm, { isFight: true });

export const LEVELS: readonly ((seed: number) => Sea)[] = [sodaSprings, sugarIce, theWreck, openBlue, midnight, whaleRoad, greatDeep, darkTrench, theKraken];
