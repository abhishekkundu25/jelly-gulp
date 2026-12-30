import type { Kind } from "./shapes.ts";

/** One of those who come together right after the start. */
const pooled = (id: keyof typeof import("./pool.ts").POOL) => async (): Promise<{ readonly kind: Kind }> => ({ kind: (await import("./pool.ts")).POOL[id] });
/** Those who come later: of the later levels each has a file of its own, which comes while one still plays the level before. */
export const KINDS = {
  gummy: pooled("gummy"), shark: pooled("shark"), whale: pooled("whale"), corsair: pooled("corsair"), eel: pooled("eel"), pearl: pooled("pearl"), ring: pooled("ring"), bottle: pooled("bottle"), parasol: pooled("parasol"), star: pooled("star"), lochie: pooled("lochie"), carp: pooled("carp"), silver: pooled("silver"),
  lionfish: () => import("./deep/lionfish.ts"), barracuda: () => import("./deep/barracuda.ts"), seahorse: () => import("./deep/seahorse.ts"), turtle: () => import("./deep/turtle.ts"),
  narwhal: () => import("./deep/narwhal.ts"), manta: () => import("./deep/manta.ts"), sunfish: () => import("./deep/sunfish.ts"), cloak: () => import("./deep/cloak.ts"), leopard: () => import("./deep/leopard.ts"),
  croc: () => import("./deep/croc.ts"), newt: () => import("./deep/newt.ts"), pike: () => import("./deep/pike.ts"), snowfin: () => import("./deep/snowfin.ts"), seal: () => import("./deep/seal.ts"), frostback: () => import("./deep/frostback.ts"),
  coin: () => import("./deep/coin.ts"), octopus: () => import("./deep/octopus.ts"), moray: () => import("./deep/moray.ts"), sailfish: () => import("./deep/sailfish.ts"), hammerhead: () => import("./deep/hammerhead.ts"),
  flyer: () => import("./flyer.ts"), blue: () => import("./deep/blue.ts"), calf: () => import("./deep/calf.ts"), ship: () => import("./deep/ship.ts"), submarine: () => import("./deep/submarine.ts"),
  serpent: () => import("./deep/serpent.ts"), squid: () => import("./deep/squid.ts"), kraken: () => import("./deep/kraken.ts"),
  lantern: () => import("./deep/lantern.ts"), angler: () => import("./deep/angler.ts"), ribbon: () => import("./deep/ribbon.ts"), tuna: () => import("./deep/tuna.ts"), queen: () => import("./deep/queen.ts"), orca: () => import("./deep/orca.ts"),
  ancient: () => import("./deep/ancient.ts"), glowworm: () => import("./deep/glowworm.ts"), nautilus: () => import("./deep/nautilus.ts"), dragon: () => import("./deep/dragon.ts"), arm: () => import("./deep/arm.ts"), tip: () => import("./deep/tip.ts"),
  fan: () => import("./lands/fan.ts"), branch: () => import("./lands/branch.ts"), tubes: () => import("./lands/tubes.ts"), arch: () => import("./lands/arch.ts"), kelp: () => import("./lands/kelp.ts"),
  ice: () => import("./lands/ice.ts"), wreck: () => import("./lands/wreck.ts"), cliff: () => import("./lands/cliff.ts"),
  anemone: () => import("./lands/anemone.ts"), table: () => import("./lands/table.ts"), hollow: () => import("./lands/hollow.ts"), throne: () => import("./lands/throne.ts"),
  school: () => import("./lands/school.ts"), rowboat: () => import("./lands/rowboat.ts"), buoy: () => import("./lands/buoy.ts"), shellbed: () => import("./lands/shellbed.ts"), glowcap: () => import("./lands/glowcap.ts"), starfan: () => import("./lands/starfan.ts"), streetlamp: () => import("./lands/streetlamp.ts"), car: () => import("./lands/car.ts"), moonbed: () => import("./lands/moonbed.ts"),
  yacht: () => import("./lands/yacht.ts"), bus: () => import("./lands/bus.ts"), lotus: () => import("./lands/lotus.ts"), wall: () => import("./lands/wall.ts"), geode: () => import("./lands/geode.ts"), lighthouse: () => import("./lands/lighthouse.ts"), toybed: () => import("./lands/toybed.ts"), wheel: () => import("./lands/wheel.ts"), columns: () => import("./lands/columns.ts"), templebed: () => import("./lands/templebed.ts"),
  littledoor: () => import("./lands/littledoor.ts"), warmnest: () => import("./lands/warmnest.ts"),
  range: () => import("./lands/range.ts"), ribs: () => import("./lands/ribs.ts"), floe: () => import("./lands/floe.ts"), snowdrift: () => import("./lands/snowdrift.ts"), floecracked: () => import("./lands/floecracked.ts"), snowbed: () => import("./lands/snowbed.ts"), sled: () => import("./lands/sled.ts"), skate: () => import("./lands/skate.ts"),
  cabin: () => import("./lands/cabin.ts"), hull: () => import("./lands/hull.ts"), sailbed: () => import("./lands/sailbed.ts"), barrel: () => import("./lands/barrel.ts"), anchor: () => import("./lands/anchor.ts"),
  nest: () => import("./lands/nest.ts"), trunk: () => import("./lands/trunk.ts"), vent: () => import("./lands/vent.ts"), basin: () => import("./lands/basin.ts"),
  teacup: () => import("./lands/teacup.ts"), lostkey: () => import("./lands/lostkey.ts"), pail: () => import("./lands/pail.ts"), straw: () => import("./lands/straw.ts"),
  snail: () => import("./lands/snail.ts"), clam: () => import("./lands/clam.ts"), lostring: () => import("./lands/lostring.ts"), flask: () => import("./lands/flask.ts"),
} satisfies Record<string, () => Promise<{ readonly kind: Kind }>>;
